import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizePhone,
  isValidBrazilianPhone,
  validateBrazilianPhone,
  phoneSchema,
  optionalPhoneSchema,
} from "../lib/validations/phone";
import { formatPhone, maskPhoneInput } from "../lib/formatters/phone";
import { registerBusinessSchema } from "../lib/validations/auth";
import { createPublicBookingSchema } from "../lib/validations/booking";

test("validates and normalizes mobile and landline phones with and without mask", () => {
  assert.equal(isValidBrazilianPhone("(11) 99999-9999"), true);
  assert.equal(isValidBrazilianPhone("11999999999"), true);
  assert.equal(isValidBrazilianPhone("(11) 3333-4444"), true);
  assert.equal(isValidBrazilianPhone("1133334444"), true);

  assert.equal(normalizePhone("(11) 99999-9999"), "11999999999");
  assert.equal(normalizePhone("11 3333-4444"), "1133334444");
});

test("rejects missing or invalid DDD", () => {
  const noDdd = validateBrazilianPhone("999999999");
  assert.equal(noDdd.valid, false);

  const zeroDdd = validateBrazilianPhone("00999999999");
  assert.equal(zeroDdd.valid, false);

  const tenDdd = validateBrazilianPhone("10999999999");
  assert.equal(tenDdd.valid, false);

  const twentyDdd = validateBrazilianPhone("2033334444");
  assert.equal(twentyDdd.valid, false);
});

test("rejects incorrect digit counts and invalid 11-digit mobile prefix", () => {
  assert.equal(isValidBrazilianPhone("119999999"), false);
  assert.equal(isValidBrazilianPhone("119999999999"), false);
  assert.equal(isValidBrazilianPhone("11899999999"), false);
});

test("supports +55 / 55 international prefix and normalizes to same value (deduplication)", () => {
  const masked = phoneSchema.parse("(11) 99999-9999");
  const unmasked = phoneSchema.parse("11999999999");
  const withPlus55 = phoneSchema.parse("+55 (11) 99999-9999");
  const with55 = phoneSchema.parse("5511999999999");

  assert.equal(masked, "11999999999");
  assert.equal(unmasked, "11999999999");
  assert.equal(withPlus55, "11999999999");
  assert.equal(with55, "11999999999");
});

test("optionalPhoneSchema handles empty/undefined and rejects invalid", () => {
  assert.equal(optionalPhoneSchema.parse(undefined), undefined);
  assert.equal(optionalPhoneSchema.parse(""), undefined);
  assert.equal(optionalPhoneSchema.parse("(21) 98888-7777"), "21988887777");
  assert.throws(() => optionalPhoneSchema.parse("123"));
});

test("backend Zod schemas enforce phone validation independent of UI", () => {
  const validBooking = createPublicBookingSchema.safeParse({
    clientName: "Maria Silva",
    clientPhone: "(11) 98765-4321",
    serviceIds: ["srv_1"],
    date: "2026-12-10",
    time: "14:00",
  });
  assert.equal(validBooking.success, true);
  if (validBooking.success) {
    assert.equal(validBooking.data.clientPhone, "11987654321");
  }

  const invalidBooking = createPublicBookingSchema.safeParse({
    clientName: "Maria Silva",
    clientPhone: "98765-4321",
    serviceIds: ["srv_1"],
    date: "2026-12-10",
    time: "14:00",
  });
  assert.equal(invalidBooking.success, false);

  const invalidRegister = registerBusinessSchema.safeParse({
    name: "João",
    email: "joao@example.com",
    phone: "12345",
    password: "password123",
    businessName: "Barbearia",
  });
  assert.equal(invalidRegister.success, false);
});

test("formatPhone and maskPhoneInput format landline and mobile numbers", () => {
  assert.equal(formatPhone("11999999999"), "(11) 99999-9999");
  assert.equal(formatPhone("1133334444"), "(11) 3333-4444");
  assert.equal(formatPhone("+5511999999999"), "(11) 99999-9999");
  assert.equal(formatPhone(null), "");

  assert.equal(maskPhoneInput("11999999999"), "(11) 99999-9999");
  assert.equal(maskPhoneInput("1133334444"), "(11) 3333-4444");
});
