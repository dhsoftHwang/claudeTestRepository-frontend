"use client";

import type { InputHTMLAttributes } from "react";

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  error?: string;
  onChange: (value: string) => void;
}

export default function Input({
  label,
  error,
  onChange,
  className = "",
  ...props
}: InputProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-text-secondary mb-1">
        {label}
      </label>
      <input
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-3 py-2 bg-bg-card border border-border rounded-lg text-text-primary placeholder:text-text-description focus:outline-none focus:border-border-strong transition-colors ${className}`}
        {...props}
      />
      {error && <p className="text-sm text-red-600 mt-1">{error}</p>}
    </div>
  );
}
