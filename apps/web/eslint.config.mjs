import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    files: ["**/*.ts", "**/*.tsx"],
    ignores: ["lib/db.ts", "prisma/seed.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/prisma",
              message: "Use scopedDb(businessId) from @/lib/db instead of raw prisma.",
            },
            {
              name: "@prisma/client",
              importNames: ["PrismaClient"],
              message: "Import PrismaClient only in lib/db.ts. Use scopedDb(businessId).",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
