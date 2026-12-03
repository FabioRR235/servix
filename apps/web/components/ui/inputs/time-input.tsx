"use client";

import { Clock3 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../select";

interface TimeInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function TimeInput({ value, onChange, disabled }: TimeInputProps) {
  const [hour = "09", minute = "00"] = value.split(":");

  const handleHourChange = (newHour: string) => {
    onChange(`${newHour}:${minute}`);
  };

  const handleMinuteChange = (newMinute: string) => {
    onChange(`${hour}:${newMinute}`);
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 h-11">
      <Clock3 size={16} className="text-muted-foreground shrink-0" />

      <Select value={hour} onValueChange={handleHourChange} disabled={disabled}>
        <SelectTrigger className="w-[72px] h-8 border-0 shadow-none px-1">
          <SelectValue />
        </SelectTrigger>

        <SelectContent>
          {Array.from({ length: 24 }, (_, i) => {
            const value = String(i).padStart(2, "0");

            return (
              <SelectItem key={value} value={value}>
                {value}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>

      <span className="text-muted-foreground font-semibold">:</span>

      <Select
        value={minute}
        onValueChange={handleMinuteChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-[72px] h-8 border-0 shadow-none px-1">
          <SelectValue />
        </SelectTrigger>

        <SelectContent className="max-h-72">
          {Array.from({ length: 60 }, (_, i) => {
            const value = String(i).padStart(2, "0");

            return (
              <SelectItem key={value} value={value}>
                {value}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}