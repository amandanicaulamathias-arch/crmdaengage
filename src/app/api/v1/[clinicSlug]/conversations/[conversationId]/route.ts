import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const updateSchema = z.object({
  status: z.enum(["OPEN", "PENDING", "RESOLVED", "ARCHIVED"]).optional(),
  funnelStageId: z.string().nullable().optional(),
  assignedUserId: z.string().nullable().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; conversationId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const conversation = await prisma.conversation.findFirst({
    where: { id: params.conversationId, clinicId: clinic.id },
    include: {
      contact: { include: { labels: { include: { label: true } }, patient: true } },
      assignedUser: { select: { id: true, name: true, avatarUrl: true } },
      funnelStage: true,
    },
  });

  if (!conversation) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  return NextResponse.json(conversation);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; conversationId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const conversation = await prisma.conversation.updateMany({
    where: { id: params.conversationId, clinicId: clinic.id },
    data: parsed.data,
  });

  return NextResponse.json({ updated: conversation.count > 0 });
}
