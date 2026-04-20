import EmailStudioSubnav from "./_components/EmailStudioSubnav";

export default function BackofficeEmailsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Email Studio</h1>
        <p className="text-sm text-slate-600">قوالب البريد، المراسلة اليدوية، وسجلات التسليم.</p>
      </div>
      <EmailStudioSubnav />
      {children}
    </div>
  );
}
