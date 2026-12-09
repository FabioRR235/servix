import { z } from "zod";

const nonEmptyOptional = z
  .string()
  .trim()
  .transform((val) => (val === "" ? undefined : val))
  .optional();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL é obrigatória"),
  DIRECT_URL: nonEmptyOptional,
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET deve ter ao menos 16 caracteres").optional(),
  AUTH_URL: nonEmptyOptional,
  APP_URL: nonEmptyOptional,

  RESEND_API_KEY: nonEmptyOptional,
  MAIL_FROM: nonEmptyOptional,

  MP_ACCESS_TOKEN: nonEmptyOptional,
  MP_WEBHOOK_SECRET: nonEmptyOptional,

  STORAGE_PROVIDER: z.enum(["r2", "local"]).default("r2"),
  STORAGE_BUCKET: nonEmptyOptional,
  STORAGE_ENDPOINT: nonEmptyOptional,
  STORAGE_ACCESS_KEY: nonEmptyOptional,
  STORAGE_SECRET_KEY: nonEmptyOptional,
  STORAGE_PUBLIC_BASE_URL: nonEmptyOptional,

  RATE_LIMIT_REDIS_URL: nonEmptyOptional,
  RATE_LIMIT_REDIS_TOKEN: nonEmptyOptional,

  CAPTCHA_SITE_KEY: nonEmptyOptional,
  CAPTCHA_SECRET: nonEmptyOptional,

  CRON_SECRET: nonEmptyOptional,

  SEED_SUPERADMIN_EMAIL: nonEmptyOptional,
  SEED_SUPERADMIN_PASSWORD: nonEmptyOptional,
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `- ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Variáveis de ambiente inválidas:\n${issues}`);
  }

  if (parsed.data.NODE_ENV === "production" && !parsed.data.AUTH_SECRET) {
    throw new Error("AUTH_SECRET é obrigatório em produção.");
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
