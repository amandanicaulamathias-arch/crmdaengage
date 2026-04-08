import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const schema = z.object({
  assignedUserId: z.string().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; conversationId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await prisma.conversation.updateMany({
    where: { id: params.conversationId, clinicId: clinic.id },
    data: { assignedUserId: parsed.data.assignedUserId },
  });

  return NextResponse.json({ ok: true });
}
