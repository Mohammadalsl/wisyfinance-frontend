import React from "react";
import { cn } from "./cn";

type Variant = "primary" | "secondary" | "ghost";

export function buttonClasses(variant: Variant = "primary", className?: string) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-[#1677ff]/40 disabled:opacity-60 disabled:cursor-not-allowed";
  const primary =
    "bg-[#1677ff] !text-white hover:brightness-95 disabled:!text-white disabled:opacity-50";
  const secondary =
    "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50";
  const ghost =
    "text-slate-700 hover:bg-slate-100";
  const variantClasses =
    variant === "secondary" ? secondary : variant === "ghost" ? ghost : primary;
  return cn(base, className, variantClasses);
}

export default function Button({
  children,
  className,
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button className={buttonClasses(variant, className)} {...props}>
      {children}
    </button>
  );
}
