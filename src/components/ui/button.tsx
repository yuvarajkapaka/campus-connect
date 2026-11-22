import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-ink/85",
  // Ink on marigold, not white: white on #F2A33A is barely 2:1.
  accent: "bg-accent text-on-accent hover:bg-accent/88",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-sunken",
  ghost: "text-ink hover:bg-sunken",
};

const sizes: Record<Size, string> = {
  sm: "h-7 px-2.5 text-xs gap-1",
  md: "h-8 px-3 text-[13px] gap-1.5",
  lg: "h-10 px-4 text-sm gap-2",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-btn font-medium",
        "transition-[background-color,color,border-color,scale] duration-150 ease-out-quiet active:scale-[0.97]",
        "disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

/** Square icon-only button. `label` is required — it becomes the aria-label. */
export function IconButton({
  label,
  className,
  children,
  ...props
}: Omit<ButtonProps, "size" | "aria-label"> & { label: string }) {
  return (
    <Button
      aria-label={label}
      title={label}
      variant={props.variant ?? "ghost"}
      className={cn("!h-8 !w-8 !px-0", className)}
      {...props}
    >
      {children}
    </Button>
  );
}
