import * as React from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "primary",
  default: "",
  neutral: "neutral",
  soft: "primary soft",
  ghost: "ghost",
  danger: "danger",
  "ghost-danger": "ghost hover:text-danger-text",
};

export interface ButtonStyle {
  variant?: keyof typeof VARIANTS;
  size?: "xs" | "sm" | "md" | "lg";
  /** A square button for one icon. Needs an aria-label. */
  icon?: boolean;
  className?: string;
}

/** The button look for links: <Link className={buttonClass({ size: "sm" })}>. */
export function buttonClass({
  variant = "default",
  size = "md",
  icon,
  className,
}: ButtonStyle = {}) {
  return cn("btn", VARIANTS[variant], size, icon && "icon", className);
}

export interface ButtonProps
  extends ButtonStyle,
    Omit<React.ComponentProps<"button">, "className"> {
  /** Shows a spinner and ignores clicks. */
  loading?: boolean;
}

export function Button({
  variant,
  size,
  icon,
  className,
  loading,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, icon, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && icon ? null : children}
    </button>
  );
}
