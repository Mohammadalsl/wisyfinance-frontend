import BackofficeAppShell from "./_components/BackofficeAppShell";

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return <BackofficeAppShell>{children}</BackofficeAppShell>;
}
