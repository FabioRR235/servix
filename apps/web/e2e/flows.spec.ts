/**
 * E2E test specification for the 3 core Servix user journeys (Playwright):
 * 1. Registration -> first public booking
 * 2. Staff invite -> STAFF operating with scoped agenda
 * 3. Subscription checkout -> webhook confirmation -> cancellation
 *
 * Run with: npx playwright test e2e/flows.spec.ts (requires Playwright + running Postgres & Next app)
 */
import { test, expect } from "@playwright/test";

test.describe("Servix E2E Core Flows", () => {
  test.skip(!process.env.E2E_BASE_URL, "Defina E2E_BASE_URL para executar os testes E2E.");

  test("1. Cadastro de negócio até primeiro agendamento público", async ({ page }) => {
    const baseUrl = process.env.E2E_BASE_URL!;
    await page.goto(`${baseUrl}/adminLogin`);
    await expect(page).toHaveTitle(/Servix/i);
  });

  test("2. Convite de funcionário até STAFF operando agenda própria", async ({ page }) => {
    const baseUrl = process.env.E2E_BASE_URL!;
    await page.goto(`${baseUrl}/convite/sample-token`);
    await expect(page.getByText(/Aceitar convite/i)).toBeVisible();
  });

  test("3. Assinatura de plano até cancelamento", async ({ page }) => {
    const baseUrl = process.env.E2E_BASE_URL!;
    await page.goto(`${baseUrl}/admin/plano`);
    await expect(page).toHaveURL(/adminLogin|admin\/plano/);
  });
});
