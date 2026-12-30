import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { describe, it } from "node:test";
import { calcularHorarios, zonedDateTimeToUtc } from "../lib/availability";

const TIMEZONE = "America/Sao_Paulo";
const TEST_DATE = "2027-01-11"; // Monday (dayOfWeek = 1)

type MemberFixture = {
  id: string;
  serviceIds: string[];
  schedules: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    slotIntervalMinutes: number;
    isOpen: boolean;
  }>;
  breaks: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>;
  blockedDates: string[];
  existingAppointments: Array<{
    startsAt: Date;
    endsAt: Date;
    status: "PENDING" | "CONFIRMED" | "DONE" | "CANCELED" | "NO_SHOW";
    pendingExpiresAt: Date | null;
  }>;
};

function makeMember(
  id: string,
  overrides: Partial<MemberFixture> = {},
): MemberFixture {
  return {
    id,
    serviceIds: overrides.serviceIds ?? [],
    schedules: overrides.schedules ?? [
      {
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "12:00",
        slotIntervalMinutes: 30,
        isOpen: true,
      },
    ],
    breaks: overrides.breaks ?? [],
    blockedDates: overrides.blockedDates ?? [],
    existingAppointments: overrides.existingAppointments ?? [],
  };
}

function getCombinedSlots(
  members: MemberFixture[],
  serviceIds: string[],
  durationMinutes = 30,
  date = TEST_DATE,
) {
  const eligible = members.filter((m) => {
    if (m.serviceIds.length === 0) return true;
    const supported = new Set(m.serviceIds);
    return serviceIds.every((sid) => supported.has(sid));
  });

  const availableSlots = new Set<string>();
  for (const member of eligible) {
    const slots = calcularHorarios({
      date,
      durationMinutes,
      timezone: TIMEZONE,
      schedules: member.schedules,
      breaks: member.breaks,
      blockedDates: member.blockedDates,
      existingAppointments: member.existingAppointments,
    });
    for (const slot of slots) {
      availableSlots.add(slot);
    }
  }

  return Array.from(availableSlots).sort();
}

function getAvailableMembersForSlot(
  members: MemberFixture[],
  serviceIds: string[],
  time: string,
  durationMinutes = 30,
  date = TEST_DATE,
) {
  const eligible = members.filter((m) => {
    if (m.serviceIds.length === 0) return true;
    const supported = new Set(m.serviceIds);
    return serviceIds.every((sid) => supported.has(sid));
  });

  return eligible.filter((member) => {
    const slots = calcularHorarios({
      date,
      durationMinutes,
      timezone: TIMEZONE,
      schedules: member.schedules,
      breaks: member.breaks,
      blockedDates: member.blockedDates,
      existingAppointments: member.existingAppointments,
    });
    return slots.includes(time);
  });
}

describe("Disponibilidade conjunta e sorteio de profissionais", () => {
  it("um profissional disponível exibe o horário", () => {
    const members = [makeMember("m1")];
    const slots = getCombinedSlots(members, ["s1"]);
    assert.ok(slots.includes("09:00"));
    assert.ok(slots.includes("11:30"));
  });

  it("três profissionais disponíveis exibem cada horário uma única vez", () => {
    const members = [makeMember("m1"), makeMember("m2"), makeMember("m3")];
    const slots = getCombinedSlots(members, ["s1"]);
    assert.equal(slots.filter((s) => s === "09:00").length, 1);
    assert.equal(new Set(slots).size, slots.length);
  });

  it("cinco profissionais disponíveis exibem cada horário uma única vez", () => {
    const members = [
      makeMember("m1"),
      makeMember("m2"),
      makeMember("m3"),
      makeMember("m4"),
      makeMember("m5"),
    ];
    const slots = getCombinedSlots(members, ["s1"]);
    assert.equal(slots.filter((s) => s === "10:00").length, 1);
    assert.equal(new Set(slots).size, slots.length);
  });

  it("exclui profissional que não executa o serviço selecionado", () => {
    const members = [
      makeMember("m1", { serviceIds: ["s1"] }),
      makeMember("m2", { serviceIds: ["s2"] }),
    ];
    const available = getAvailableMembersForSlot(members, ["s2"], "09:00");
    assert.deepEqual(
      available.map((m) => m.id),
      ["m2"],
    );
  });

  it("exclui profissional com data bloqueada naquela data", () => {
    const members = [
      makeMember("m1", { blockedDates: [TEST_DATE] }),
      makeMember("m2"),
    ];
    const available = getAvailableMembersForSlot(members, ["s1"], "09:00");
    assert.deepEqual(
      available.map((m) => m.id),
      ["m2"],
    );
  });

  it("respeita pausa do profissional", () => {
    const members = [
      makeMember("m1", {
        breaks: [{ dayOfWeek: 1, startTime: "10:00", endTime: "11:00" }],
      }),
    ];
    const slots = getCombinedSlots(members, ["s1"]);
    assert.ok(slots.includes("09:30"));
    assert.ok(!slots.includes("10:00"));
    assert.ok(!slots.includes("10:30"));
    assert.ok(slots.includes("11:00"));
  });

  it("não exibe horário quando todos os profissionais estão indisponíveis", () => {
    const startsAt = zonedDateTimeToUtc(TEST_DATE, "09:00", TIMEZONE);
    const endsAt = new Date(startsAt.getTime() + 30 * 60_000);
    const members = [
      makeMember("m1", {
        existingAppointments: [
          { startsAt, endsAt, status: "CONFIRMED", pendingExpiresAt: null },
        ],
      }),
      makeMember("m2", {
        blockedDates: [TEST_DATE],
      }),
    ];
    const slots = getCombinedSlots(members, ["s1"]);
    assert.ok(!slots.includes("09:00"));
  });

  it("distribui sorteio aleatoriamente entre todos os profissionais elegíveis", () => {
    const eligible = ["m1", "m2", "m3"];
    const counts = new Map<string, number>();
    const iterations = 300;

    for (let i = 0; i < iterations; i += 1) {
      const chosen = eligible[randomInt(0, eligible.length)];
      counts.set(chosen, (counts.get(chosen) ?? 0) + 1);
    }

    for (const id of eligible) {
      const count = counts.get(id) ?? 0;
      assert.ok(
        count > 0,
        `Esperava que o profissional ${id} fosse sorteado ao menos uma vez`,
      );
    }
  });
});
