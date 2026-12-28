import { Button, type ButtonProps } from "@/components/ui/button";

/** A button that is only an icon. Its label is read aloud and shown as a tooltip. */
export function IconButton({ label, variant = "ghost", ...props }: ButtonProps & { label: string }) {
  return (
    <span className="tooltip bottom" data-tip={label}>
      <Button variant={variant} size="sm" icon aria-label={label} {...props} />
    </span>
  );
}
