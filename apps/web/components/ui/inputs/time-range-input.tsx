"use client";

function timeToMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);

  return h * 60 + m;
}


import { TimeInput } from "./time-input";

interface TimeRangeInputProps {
  start: string;
  end: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
}

export function TimeRangeInput({
  start,
  end,
  onStartChange,
  onEndChange,
}: TimeRangeInputProps) {
  const invalid =
    start &&
    end &&
    timeToMinutes(start) >= timeToMinutes(end);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <TimeInput value={start} onChange={onStartChange} />

        <span className="text-muted-foreground">→</span>

        <TimeInput value={end} onChange={onEndChange} />
      </div>

      {invalid && (
        <p className="text-xs text-destructive">
          Horário final deve ser maior que o inicial.
        </p>
      )}
    </div>
  );
}