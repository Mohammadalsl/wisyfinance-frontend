import { cn } from "@/app/_components/ui/cn";
import type { Channel } from "../_lib/communicationsApi";

const labels: Record<Channel, string> = {
  in_app: "داخل التطبيق",
  email: "بريد",
  sms: "رسالة نصية",
};

export default function ChannelBadge({ channel }: { channel: Channel }) {
  const styles: Record<Channel, string> = {
    in_app: "bg-violet-50 text-violet-800 border-violet-200",
    email: "bg-sky-50 text-sky-800 border-sky-200",
    sms: "bg-amber-50 text-amber-900 border-amber-200",
  };
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium",
        styles[channel]
      )}
    >
      {labels[channel]}
    </span>
  );
}
