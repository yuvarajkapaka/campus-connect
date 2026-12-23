import Link from "next/link";
import { ChevronRight, LogOut } from "lucide-react";
import { navFor } from "@/components/app/nav";
import { ResetDemo } from "@/components/app/reset-demo";
import { PageHeader } from "@/components/app/page-header";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { signOut } from "@/lib/actions";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "More" };

/** Everything that does not fit on the phone tab bar. */
export default async function MorePage() {
  const user = await requireUser();

  return (
    <>
      <PageHeader kicker="Everything else" title={<>More</>} />

      <Link
        href="/account"
        className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 transition-colors duration-150 hover:border-line-strong"
      >
        <Avatar name={user.name} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{user.name}</p>
          <p className="meta truncate text-muted">
            {[user.dept, user.role === "student" ? user.year : user.role, user.section, user.rollNo]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span className="meta text-muted">Account</span>
        <ChevronRight size={16} aria-hidden className="text-muted" />
      </Link>

      {navFor(user.role).map((group) => (
        <section key={group.label} className="mt-6">
          <h2 className="meta mb-2 text-muted">{group.label}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {group.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex h-12 items-center gap-3 px-3 text-sm transition-colors duration-150 hover:bg-sunken"
                >
                  <item.icon size={18} aria-hidden className="text-muted" />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight size={16} aria-hidden className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="mt-6 flex items-center justify-between gap-3">
        <div className="flex flex-col items-start gap-3">
          <ThemeToggle />
          {user.role === "admin" ? <ResetDemo /> : null}
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex h-8 items-center gap-2 rounded-btn px-2.5 text-sm text-ink transition-colors duration-150 hover:bg-sunken"
          >
            <LogOut size={16} aria-hidden />
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}
