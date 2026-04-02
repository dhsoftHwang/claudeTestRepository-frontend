"use client";

import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
  isLoading?: boolean;
}

export default function Button({
  variant = "primary",
  isLoading,
  disabled,
  children,
  className = "",
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  const base =
    "px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed";

  const variants = {
    primary:
      "bg-text-primary text-white hover:opacity-90 disabled:bg-bg-muted disabled:text-text-muted",
    secondary:
      "bg-bg-card border border-border text-text-description hover:border-border-strong disabled:bg-bg-muted disabled:text-text-muted",
  };

  return (
    <button
      disabled={isDisabled}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {isLoading ? "처리 중..." : children}
    </button>
  );
}
