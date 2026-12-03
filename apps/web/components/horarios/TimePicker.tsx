"use client";

import { useState } from "react";

interface TimePickerProps {
  value: string; // "HH:mm"
  onChange: (value: string) => void;
  interval?: number; // minutos (ex: 5, 10, 15)
}

export function TimePicker({ value, onChange, interval = 5 }: TimePickerProps) {
  const [open, setOpen] = useState(false);

  const [hour, minute] = value.split(":");

  const hours = Array.from({ length: 24 }, (_, i) =>
    String(i).padStart(2, "0"),
  );

  const minutes = Array.from({ length: 60 / interval }, (_, i) =>
    String(i * interval).padStart(2, "0"),
  );

  function handleSelect(newHour: string, newMinute: string) {
    onChange(`${newHour}:${newMinute}`);
  }

  return (
    <div className="relative">
      {/* Input fake */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="w-full text-left rounded-xl border border-border bg-secondary/40 px-3 py-2.5 text-sm font-medium"
      >
        {value}
      </button>

      {open && (
        <div className="absolute z-50 mt-2 flex gap-2 p-3 bg-card border rounded-xl shadow-lg">
          {/* Horas */}
          <div className="max-h-40 overflow-y-auto">
            {hours.map((h) => (
              <button
                key={h}
                onClick={() => handleSelect(h, minute)}
                className={`block px-3 py-1 rounded-md text-sm ${
                  h === hour ? "bg-primary text-white" : "hover:bg-muted"
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          {/* Minutos */}
          <div className="max-h-40 overflow-y-auto">
            {minutes.map((m) => (
              <button
                key={m}
                onClick={() => handleSelect(hour, m)}
                className={`block px-3 py-1 rounded-md text-sm ${
                  m === minute ? "bg-primary text-white" : "hover:bg-muted"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}