/** Top of every page: mono kicker, serif title, one optional action. */
export function PageHeader({
  kicker,
  title,
  lede,
  action,
}: {
  kicker: string;
  title: React.ReactNode;
  lede?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-5">
      <p className="meta text-muted">{kicker}</p>
      <div className="mt-1 flex items-end justify-between gap-4">
        <h1 className="font-serif text-[40px] font-semibold leading-[1.05] tracking-[-0.015em] sm:text-[46px]">
          {title}
        </h1>
        {action ? <div className="shrink-0 pb-1.5">{action}</div> : null}
      </div>
      {lede ? <p className="mt-2 max-w-[56ch] text-sm leading-[22px] text-muted">{lede}</p> : null}
    </header>
  );
}
