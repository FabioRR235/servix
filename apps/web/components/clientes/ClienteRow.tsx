"use client";

import { useState } from "react";
import type { Client } from "@/types/cliente";
import { Avatar } from "../shared/avatar";
import { BanknoteX, Star, ChevronDown } from "lucide-react";
import Link from "next/link";
import { formatPhone } from "@/lib/formatters/phone";

interface ClienteRowProps {
  cliente: Client;
  onToggleFavorito: (id: string) => void;
}

export function ClienteRow({ cliente, onToggleFavorito }: ClienteRowProps) {
  const [aberto, setAberto] = useState(false);

  return (
    <div className="rounded-xl border bg-white shadow-sm hover:shadow-md transition-all">
      <div
        onClick={() => setAberto((prev) => !prev)}
        className="p-4 cursor-pointer"
      >
        <div className="flex items-center justify-between">
          {/* ESQUERDA */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar
                nome={cliente.name.charAt(0) || "?"}
                src={cliente.avatarUrl}
                size="md"
              />

              {cliente.hasPendingPayment && (
                <span className="absolute -top-1 -left-1 bg-red-500 text-white p-1 rounded-full shadow">
                  <BanknoteX className="w-4 h-4" />
                </span>
              )}
            </div>

            <div>
              <h3 className="font-semibold leading-none">{cliente.name}</h3>

              <p className="text-xs text-muted-foreground mt-1">
                {formatPhone(cliente.phone)}
              </p>

              <p className="text-xs text-muted-foreground">{cliente.email}</p>
            </div>
          </div>

          {/* DIREITA */}
          <div className="flex items-center gap-3">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorito(cliente.id);
              }}
              className="cursor-pointer transition-transform hover:scale-110"
            >
              <Star
                className={`w-5 h-5 transition-all ${
                  cliente.isFavorite
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-gray-300"
                }`}
              />
            </button>

            <ChevronDown
              className={`w-4 h-4 text-muted-foreground transition-transform ${
                aberto ? "rotate-180" : ""
              }`}
            />
          </div>
        </div>
      </div>

      {/* EXPANSÃO */}
      <div
        className={`overflow-hidden transition-all ${
          aberto ? "max-h-40 p-4 pt-0" : "max-h-0"
        }`}
      >
        <Link
          href={`/admin/clientes/${cliente.id}`}
          className="block text-center bg-primary text-white py-2 rounded-lg text-sm hover:opacity-90 transition"
        >
          Ver detalhes
        </Link>
      </div>
    </div>
  );
}
