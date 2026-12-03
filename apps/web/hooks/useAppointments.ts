"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAppointments,
  getAppointmentSummaries,
  getAppointmentsByClientId,
} from "@/services/appointments.service";

export function useAppointments() {
  return useQuery({
    queryKey: ["appointments"],
    queryFn: getAppointments,
  });
}

export function useAppointmentSummaries() {
  return useQuery({
    queryKey: ["appointment-summaries"],
    queryFn: getAppointmentSummaries,
  });
}

export function useAppointmentsByClientId(clientId: string) {
  return useQuery({
    queryKey: ["appointments", "client", clientId],
    queryFn: () => getAppointmentsByClientId(clientId),
    enabled: Boolean(clientId),
  });
}
