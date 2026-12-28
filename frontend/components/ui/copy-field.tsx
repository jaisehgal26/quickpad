"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** An address to read, with a button that copies it. Children are more buttons for the same address. */
export function CopyField({
  value,
  label,
  copyLabel,
  children,
}: {
  value: string;
  label: string;
  copyLabel: string;
  children?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  };

  return (
    <div className="flex min-w-0 gap-2" data-copied={copied || undefined}>
      <Input readOnly value={value} aria-label={label} className="min-w-0 flex-1 truncate" />
      <Button icon onClick={copy} aria-label={copyLabel}>
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      </Button>
      {children}
    </div>
  );
}
