/**
 * Administrative script to verify, recover, or create Mercado Pago recurring plans
 * for Servix commercial plans (PRO and TEAM).
 *
 * Usage:
 *   npx tsx scripts/sync-mp-plans.ts --verify   # Read-only check (default)
 *   npx tsx scripts/sync-mp-plans.ts --apply    # Create missing plans & save mpPlanId
 *
 * Never runs automatically in production. Never logs MP_ACCESS_TOKEN.
 */
import { rawDb } from "../lib/db";
import {
  createMpPreapprovalPlan,
  getMpPreapprovalPlan,
  searchMpPreapprovalPlans,
  type MpPreapprovalPlan,
} from "../lib/mercadopago";

const TARGET_CODES = ["PRO", "TEAM"] as const;

function buildReason(planName: string): string {
  return `Servix - ${planName}`;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply");
  const mode = apply ? "APPLY" : "VERIFY";

  const appUrl = (
    process.env.APP_URL ||
    process.env.AUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
  const backUrl = `${appUrl}/admin/plano?status=retorno`;

  console.log(`[sync-mp-plans] mode=${mode} backUrl=${backUrl}`);

  const plans = await rawDb.plan.findMany({
    where: { code: { in: [...TARGET_CODES] } },
    orderBy: { priceCents: "asc" },
  });

  if (plans.length === 0) {
    console.error("[sync-mp-plans] No PRO or TEAM plans found in database.");
    process.exitCode = 1;
    return;
  }

  let remotePlans: MpPreapprovalPlan[] = [];
  if (process.env.MP_ACCESS_TOKEN) {
    const searchRes = await searchMpPreapprovalPlans(0, 50);
    remotePlans = searchRes.results ?? [];
  } else {
    console.warn("[sync-mp-plans] MP_ACCESS_TOKEN not set; skipping remote lookup.");
  }

  for (const plan of plans) {
    const reason = buildReason(plan.name);
    const amount = plan.priceCents / 100;

    if (plan.mpPlanId) {
      if (process.env.MP_ACCESS_TOKEN) {
        const remote = await getMpPreapprovalPlan(plan.mpPlanId).catch(() => null);
        console.log(
          `[sync-mp-plans] ${plan.code}: mpPlanId=${plan.mpPlanId} remoteStatus=${remote?.status ?? "NOT_FOUND"} price=R$${amount.toFixed(2)}`,
        );
      } else {
        console.log(
          `[sync-mp-plans] ${plan.code}: mpPlanId=${plan.mpPlanId} (local only) price=R$${amount.toFixed(2)}`,
        );
      }
      continue;
    }

    // Recovery: check if a matching active plan already exists remotely before creating.
    const existingRemote = remotePlans.find(
      (rp) =>
        rp.status === "active" &&
        rp.reason.trim().toLowerCase() === reason.trim().toLowerCase(),
    );

    if (existingRemote) {
      console.log(
        `[sync-mp-plans] ${plan.code}: found existing remote plan id=${existingRemote.id} (not yet saved locally).`,
      );
      if (apply) {
        await rawDb.plan.update({
          where: { id: plan.id },
          data: { mpPlanId: existingRemote.id },
        });
        console.log(`[sync-mp-plans] ${plan.code}: recovered and saved mpPlanId=${existingRemote.id}`);
      }
      continue;
    }

    if (!apply) {
      console.log(
        `[sync-mp-plans] ${plan.code}: missing mpPlanId (would create "${reason}" at R$${amount.toFixed(2)}/month with --apply).`,
      );
      continue;
    }

    if (!process.env.MP_ACCESS_TOKEN) {
      throw new Error("MP_ACCESS_TOKEN is required when running with --apply.");
    }

    const created = await createMpPreapprovalPlan({
      reason,
      transactionAmount: amount,
      backUrl,
    });

    await rawDb.plan.update({
      where: { id: plan.id },
      data: { mpPlanId: created.id },
    });

    console.log(
      `[sync-mp-plans] ${plan.code}: created and saved mpPlanId=${created.id} (R$${amount.toFixed(2)}/month).`,
    );
  }
}

main()
  .catch((err) => {
    console.error("[sync-mp-plans] Error:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await rawDb.$disconnect();
  });
