import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none cursor-pointer";

    const variantStyles = {
      primary:
        "bg-[#0F766E] text-white shadow-xs hover:bg-[#0D9488] hover:shadow-[0_6px_18px_rgba(15,118,110,0.24)]",
      secondary:
        "bg-[#0B1220] text-white hover:bg-[#0F766E]",
      outline:
        "border border-[#CBD5E1] bg-white text-[#0B1220] hover:border-[#0F766E]/50 hover:bg-[#F4F7F6]",
      danger:
        "bg-[var(--color-danger)] text-white hover:brightness-110",
      ghost:
        "bg-transparent text-[#0B1220] hover:bg-[#F4F7F6]",
    };

    const sizeStyles = {
      sm: "h-9 px-3.5 text-xs rounded-full",
      md: "h-11 px-5 text-sm rounded-full",
      lg: "h-12 px-6 text-base rounded-full",
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
