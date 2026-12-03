"use client";

import { CalendarIcon } from "lucide-react";

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import { Button } from "@/components/ui/button";

import { Calendar } from "@/components/ui/calendar";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerInputProps {
  value?: Date;
  onChange: (date?: Date) => void;
}

export function DatePickerInput({
  value,
  onChange,
}: DatePickerInputProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start h-11"
        >
          <CalendarIcon className="mr-2 h-4 w-4" />

          {value
            ? format(value, "dd/MM/yyyy", {
                locale: ptBR,
              })
            : "Selecione uma data"}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-auto p-0"
      >
        <Calendar
          mode="single"
          selected={value}
          onSelect={onChange}
          locale={ptBR}
        />
      </PopoverContent>
    </Popover>
  );
}