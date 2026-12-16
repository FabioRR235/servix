import test from "node:test";
import assert from "node:assert/strict";
import {
  PASSWORD_REQUIREMENTS_MESSAGE,
  passwordSchema,
  validatePassword,
} from "../lib/validations/password";
import { registerBusinessSchema } from "../lib/validations/auth";

test("accepts valid password with 8+ chars, uppercase, lowercase and special char without numbers", () => {
  const result = validatePassword("SenhaForte!");
  assert.equal(result.valid, true);
  assert.equal(result.error, undefined);
});

test("accepts valid password that also includes numbers", () => {
  const result = passwordSchema.safeParse("Senha123!");
  assert.equal(result.success, true);
});

test("rejects password shorter than 8 characters with specific message", () => {
  const result = validatePassword("Abc!12");
  assert.equal(result.valid, false);
  assert.equal(result.error, PASSWORD_REQUIREMENTS_MESSAGE);
});

test("rejects password without uppercase letter with specific message", () => {
  const result = validatePassword("senhaforte!");
  assert.equal(result.valid, false);
  assert.equal(result.error, PASSWORD_REQUIREMENTS_MESSAGE);
});

test("rejects password without lowercase letter with specific message", () => {
  const result = validatePassword("SENHAFORTE!");
  assert.equal(result.valid, false);
  assert.equal(result.error, PASSWORD_REQUIREMENTS_MESSAGE);
});

test("rejects password without special character with specific message", () => {
  const result = validatePassword("SenhaForte1");
  assert.equal(result.valid, false);
  assert.equal(result.error, PASSWORD_REQUIREMENTS_MESSAGE);
});

test("registerBusinessSchema enforces passwordSchema", () => {
  const invalid = registerBusinessSchema.safeParse({
    name: "Maria Silva",
    email: "maria@example.com",
    password: "senhasimples",
    businessName: "Studio Maria",
  });
  assert.equal(invalid.success, false);
  if (!invalid.success) {
    assert.equal(
      invalid.error.flatten().fieldErrors.password?.[0],
      PASSWORD_REQUIREMENTS_MESSAGE,
    );
  }

  const valid = registerBusinessSchema.safeParse({
    name: "Maria Silva",
    email: "maria@example.com",
    password: "SenhaForte!",
    businessName: "Studio Maria",
  });
  assert.equal(valid.success, true);
});
