"use client";


interface InfoRapidasProps {
  activeDaysCount: number;
  intervalMins: number;
  blockedDatesCount: number;
}

export function InfoRapidas({
  activeDaysCount,
  blockedDatesCount,
}: InfoRapidasProps) {
  const items = [
    { value: activeDaysCount, label: "dias ativos" },
    { value: blockedDatesCount, label: "datas bloqueadas" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map(({ value, label }) => (
        <div
          key={label}
          className="rounded-xl border border-border bg-card p-3 text-center"
        >
          <p className="text-4xl font-bold text-primary">{value}</p>
          <p className="text-md text-muted-foreground mt-0.5 leading-tight">
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}