import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).optional(),
  color: z.string().optional(),
  position: z.number().int().min(0).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; stageId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const stage = await prisma.funnelStage.updateMany({
    where: { id: params.stageId, clinicId: clinic.id },
    data: parsed.data,
  });
  return NextResponse.json({ updated: stage.count > 0 });
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: { clinicSlug: string; stageId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  // Move conversations to no stage before deleting
  await prisma.conversation.updateMany({
    where: { funnelStageId: params.stageId, clinicId: clinic.id },
    data: { funnelStageId: null },
  });

  await prisma.funnelStage.deleteMany({
    where: { id: params.stageId, clinicId: clinic.id },
  });

  return NextResponse.json({ ok: true });
}
