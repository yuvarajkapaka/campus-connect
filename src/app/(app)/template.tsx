import { PageEnter } from "@/components/ui/motion-bits";

/** A template remounts on every navigation, so each page gets its entrance; the shell does not. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <PageEnter>{children}</PageEnter>;
}
