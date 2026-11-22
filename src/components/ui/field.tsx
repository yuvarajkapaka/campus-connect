import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-btn border border-line-strong bg-surface px-2.5 text-sm text-ink placeholder:text-muted/80 " +
  "transition-colors duration-150 hover:border-muted focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-focus/40 " +
  "disabled:cursor-not-allowed disabled:bg-sunken disabled:text-muted " +
  "aria-[invalid=true]:border-red-text";

type FieldShell = {
  label: string;
  hint?: string;
  error?: string;
  /** Small mono note on the right of the label, e.g. "OPTIONAL" or "0/280" */
  aside?: string;
};

function Shell({
  id,
  label,
  hint,
  error,
  aside,
  children,
}: FieldShell & { id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        {aside ? <span className="meta text-muted">{aside}</span> : null}
      </div>
      {children}
      {error ? (
        <p id={`${id}-note`} role="alert" className="text-xs text-red-text">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-note`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input({
  label,
  hint,
  error,
  aside,
  className,
  ...props
}: FieldShell & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} aside={aside}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-note` : undefined}
        className={cn(control, "h-9", className)}
        {...props}
      />
    </Shell>
  );
}

export function Textarea({
  label,
  hint,
  error,
  aside,
  className,
  rows = 3,
  ...props
}: FieldShell & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} aside={aside}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-note` : undefined}
        className={cn(control, "resize-y py-2 leading-relaxed", className)}
        {...props}
      />
    </Shell>
  );
}

export function Select({
  label,
  hint,
  error,
  aside,
  className,
  children,
  ...props
}: FieldShell & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} aside={aside}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? `${id}-note` : undefined}
          className={cn(control, "h-9 appearance-none pr-8", className)}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={14}
          aria-hidden
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted"
        />
      </div>
    </Shell>
  );
}
