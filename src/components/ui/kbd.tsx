export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[3px] border border-b-2 border-line-strong bg-surface px-1 font-mono text-[11px] leading-none text-muted">
      {children}
    </kbd>
  );
}
