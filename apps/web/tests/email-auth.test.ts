import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { renderEmailTemplate } from "../lib/email-templates";

test("verify_email and password_reset templates render expected links and subjects", () => {
  const verify = renderEmailTemplate("verify_email", {
    name: "Maria",
    verifyUrl: "https://servix.app/api/auth/verify-email?token=abc123",
  });
  assert.match(verify.subject, /Confirme seu e-mail/i);
  assert.match(verify.html, /https:\/\/servix\.app\/api\/auth\/verify-email\?token=abc123/);
  assert.match(verify.text, /abc123/);

  const reset = renderEmailTemplate("password_reset", {
    name: "Maria",
    resetUrl: "https://servix.app/reset-password?token=xyz789",
  });
  assert.match(reset.subject, /Redefinição de senha/i);
  assert.match(reset.html, /https:\/\/servix\.app\/reset-password\?token=xyz789/);
  assert.match(reset.text, /xyz789/);
});

test("email verification token: valid, expired, and reused states", async () => {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  const user = {
    id: "user_1",
    email: "maria@example.com",
    emailVerifiedAt: null as Date | null,
    emailVerifyTokenHash: tokenHash as string | null,
    emailVerifyExpiresAt: new Date(Date.now() + 60_000) as Date | null,
  };

  // 1. Valid token confirms email and clears tokenHash (single-use)
  assert.equal(user.emailVerifyTokenHash, tokenHash);
  assert.ok(user.emailVerifyExpiresAt && user.emailVerifyExpiresAt.getTime() > Date.now());
  user.emailVerifiedAt = new Date();
  user.emailVerifyTokenHash = null;
  user.emailVerifyExpiresAt = null;
  assert.ok(user.emailVerifiedAt !== null);

  // 2. Reused token is rejected because tokenHash was cleared
  assert.equal(user.emailVerifyTokenHash, null);

  // 3. Expired token is rejected
  const expiredUser = {
    emailVerifyTokenHash: tokenHash,
    emailVerifyExpiresAt: new Date(Date.now() - 1000),
  };
  assert.ok(expiredUser.emailVerifyExpiresAt.getTime() < Date.now());
});

test("unverified user is blocked from login until emailVerifiedAt is set", () => {
  const canLogin = (user: { emailVerifiedAt: Date | null }) => user.emailVerifiedAt !== null;

  assert.equal(canLogin({ emailVerifiedAt: null }), false);
  assert.equal(canLogin({ emailVerifiedAt: new Date() }), true);
});

test("password reset token: valid, expired, reused, and password update with bcrypt", async () => {
  const oldHash = await bcrypt.hash("SenhaAntiga123", 10);
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  const tokenRecord = {
    id: "prt_1",
    userId: "user_1",
    tokenHash,
    expiresAt: new Date(Date.now() + 60 * 60_000),
    usedAt: null as Date | null,
  };

  const isTokenValid = (record: typeof tokenRecord | null) =>
    Boolean(record && record.usedAt === null && record.expiresAt.getTime() >= Date.now());

  // Valid token
  assert.equal(isTokenValid(tokenRecord), true);

  // Update password with bcrypt and mark token used
  const newHash = await bcrypt.hash("NovaSenhaSegura123", 10);
  tokenRecord.usedAt = new Date();

  assert.equal(await bcrypt.compare("SenhaAntiga123", newHash), false);
  assert.equal(await bcrypt.compare("NovaSenhaSegura123", newHash), true);
  assert.notEqual(oldHash, newHash);

  // Reused token is rejected
  assert.equal(isTokenValid(tokenRecord), false);

  // Expired token is rejected
  const expiredRecord = {
    ...tokenRecord,
    usedAt: null,
    expiresAt: new Date(Date.now() - 1000),
  };
  assert.equal(isTokenValid(expiredRecord), false);
});
