import { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function Button({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:translate-y-[-1px] hover:opacity-95 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-50", className)}
      {...props}
    />
  );
}
