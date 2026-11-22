import { DEMO_ADMIN_EMAIL, DEMO_FACULTY_EMAIL } from "@/lib/seed-academics";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/seed";
import { SignInForm } from "../auth-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const { reset } = await searchParams;
  return (
    <>
      {reset ? (
        <p role="status" className="mx-auto mb-6 w-full max-w-[360px] rounded-btn border border-green-text/30 bg-green-wash px-3 py-2 text-sm text-green-text">
          Demo reset. Fresh campus, same canteen chai.
        </p>
      ) : null}
      <SignInForm
      demos={[
        { email: DEMO_EMAIL, password: DEMO_PASSWORD, role: "Student", who: "Ananya Reddy · CSE-3A" },
        { email: DEMO_FACULTY_EMAIL, password: DEMO_PASSWORD, role: "Faculty", who: "Dr. Lakshmi Narayanan · DBMS" },
        { email: DEMO_ADMIN_EMAIL, password: DEMO_PASSWORD, role: "Academic office", who: "Results and fees" },
      ]}
      />
    </>
  );
}
