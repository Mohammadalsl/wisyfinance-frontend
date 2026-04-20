import React from "react";
import { cn } from "./cn";

export default function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const isSolidBlue =
    className?.includes("bg-[#1677ff]") || className?.includes("bg-blue-");

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-[#1677ff] px-3 py-1 text-xs font-medium text-white",
        className,
        isSolidBlue ? "text-white" : ""
      )}
    >
      {children}
    </span>
  );
}
