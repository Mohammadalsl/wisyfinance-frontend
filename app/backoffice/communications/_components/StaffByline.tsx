export default function StaffByline({
  name,
  prefix = "بواسطة",
  className = "",
}: {
  name: string;
  prefix?: string;
  className?: string;
}) {
  return (
    <span className={`text-sm text-slate-600 ${className}`}>
      {prefix ? <span className="text-slate-400">{prefix} </span> : null}
      <span className="font-medium text-slate-800">{name || "—"}</span>
    </span>
  );
}
