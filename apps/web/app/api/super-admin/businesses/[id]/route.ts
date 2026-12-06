import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSuperAdmin } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

const updateBusinessSubscriptionSchema = z.object({
  isActive: z.boolean().optional(),
  plan: z.string().trim().min(2).max(40).optional(),
  subscriptionStatus: z
    .enum(["TRIAL", "ACTIVE", "PAST_DUE", "CANCELED", "SUSPENDED"])
    .optional(),
});

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, { params }: Params) {
  try {
    await requireSuperAdmin();
    const { id } = await params;

    const body = await req.json().catch(() => null);
    const parsed = updateBusinessSubscriptionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const updated = await rawDb.business.update({
      where: { id },
      data: parsed.data,
      select: {
        id: true,
        name: true,
        slug: true,
        isActive: true,
        plan: true,
        subscriptionStatus: true,
        trialEndsAt: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleSessionError(error);
  }
}
