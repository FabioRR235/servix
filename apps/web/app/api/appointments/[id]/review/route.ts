import { NextResponse } from "next/server";
import { z } from "zod";
import { rawDb, scopedDb } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const createReviewSchema = z.object({
  token: z.string().min(1, "Token de avaliação obrigatório"),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

type Params = {
  params: Promise<{ id: string }>;
};

export async function POST(req: Request, { params }: Params) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`public:review:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = createReviewSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const appointment = await rawDb.appointment.findUnique({
    where: { id },
    include: { review: true },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Agendamento não encontrado" },
      { status: 404 },
    );
  }

  if (!appointment.reviewToken || appointment.reviewToken !== parsed.data.token) {
    return NextResponse.json(
      { error: "Token de avaliação inválido para este agendamento" },
      { status: 403 },
    );
  }

  if (appointment.status !== "COMPLETED") {
    return NextResponse.json(
      { error: "Apenas atendimentos concluídos podem ser avaliados" },
      { status: 400 },
    );
  }

  if (appointment.review) {
    return NextResponse.json(
      { error: "Este atendimento já foi avaliado" },
      { status: 409 },
    );
  }

  try {
    const db = scopedDb(appointment.businessId);
    const review = await db.review.create({
      data: {
        appointmentId: appointment.id,
        clientId: appointment.clientId,
        memberId: appointment.memberId,
        rating: parsed.data.rating,
        comment: parsed.data.comment || null,
      } as never,
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? (error as { code?: string }).code
        : undefined;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Este atendimento já foi avaliado" },
        { status: 409 },
      );
    }
    console.error("Erro ao criar avaliação:", error);
    return NextResponse.json(
      { error: "Erro ao registrar avaliação" },
      { status: 500 },
    );
  }
}
