"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { maskPhoneInput } from "@/lib/formatters/phone";

export interface PhoneInputProps
  extends Omit<React.ComponentProps<typeof Input>, "type" | "onChange" | "value"> {
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onValueChange?: (maskedValue: string) => void;
}

export const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value, onChange, onValueChange, placeholder = "(11) 99999-9999", ...props }, ref) => {
    const formattedValue = value !== undefined ? maskPhoneInput(value) : undefined;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const masked = maskPhoneInput(e.target.value);
      e.target.value = masked;
      onValueChange?.(masked);
      onChange?.(e);
    };

    return (
      <Input
        ref={ref}
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        placeholder={placeholder}
        value={formattedValue}
        onChange={handleChange}
        {...props}
      />
    );
  },
);

PhoneInput.displayName = "PhoneInput";
