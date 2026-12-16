"use client";

import { useState } from "react";
import { Calendar, ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { BlockedDate } from "@/types";
import { uid, formatDateBR } from "./utils";
import { DatePickerInput } from "../ui/inputs/date-picker-input";

interface BlockedDatesProps {
  dates: BlockedDate[];
  onChange: (dates: BlockedDate[]) => void;
  onToast: (message: string, type?: "success" | "error") => void;
}

export function BlockedDates({ dates, onChange, onToast }: BlockedDatesProps) {
  const [open, setOpen] = useState(false);
  const [newReason, setNewReason] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>();

  const handleAdd = () => {
    if (!selectedDate) {
      onToast("Selecione uma data", "error");
      return;
    }

    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const day = String(selectedDate.getDate()).padStart(2, "0");
    const formattedDate = `${year}-${month}-${day}`;

    if (dates.some((d) => d.date === formattedDate)) {
      onToast("Esta data já está bloqueada", "error");
      return;
    }

    onChange([
      ...dates,
      {
        id: uid(),
        date: formattedDate,
        reason: newReason.trim() || "Bloqueado",
      },
    ]);

    setSelectedDate(undefined);
    setNewReason("");

    onToast("Data bloqueada!");
  };

  const handleRemove = (id: string) =>
    onChange(dates.filter((d) => d.id !== id));

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Header toggle */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3.5"
      >
        <div className="flex items-center gap-3">
          <Calendar size={16} className="text-destructive" />
          <div className="text-left">
            <p className="text-sm font-semibold">Bloquear datas específicas</p>
            <p className="text-[11px] text-muted-foreground">
              Feriados, férias ou folgas pontuais
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {dates.length > 0 && (
            <Badge variant="destructive" className="text-[10px]">
              {dates.length}
            </Badge>
          )}
          {open ? (
            <ChevronUp size={15} className="text-muted-foreground" />
          ) : (
            <ChevronDown size={15} className="text-muted-foreground" />
          )}
        </div>
      </button>

      {open && (
        <div className="border-t border-border/30 px-4 pb-4 pt-4 space-y-3">
          {/* Add form */}
          <div className="space-y-2">
            <DatePickerInput value={selectedDate} onChange={setSelectedDate} />
            {selectedDate && (
              <p className="text-sm text-muted-foreground">
                Data selecionada: {selectedDate.toLocaleDateString("pt-BR")}
              </p>
            )}
            <div className="flex gap-2">
              <Input
                placeholder="Motivo (ex: Feriado, Férias...)"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                className="flex-1 h-9 text-sm"
              />
              <Button onClick={handleAdd} size="sm" className="shrink-0 gap-1">
                <Plus size={13} />
                Bloquear
              </Button>
            </div>
          </div>

          {/* List */}
          {dates.length > 0 ? (
            <div className="space-y-2">
              {[...dates]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((bd) => (
                  <div
                    key={bd.id}
                    className="flex items-center justify-between rounded-xl bg-destructive/5 border border-destructive/20 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {formatDateBR(bd.date)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {bd.reason}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleRemove(bd.id)}
                      className="text-destructive/50 hover:text-destructive"
                      aria-label="Remover data"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-2">
              Nenhuma data bloqueada
            </p>
          )}
        </div>
      )}
    </div>
  );
}
