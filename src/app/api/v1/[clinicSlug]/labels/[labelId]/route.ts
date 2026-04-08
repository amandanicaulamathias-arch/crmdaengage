import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; labelId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const label = await prisma.label.updateMany({
    where: { id: params.labelId, clinicId: clinic.id },
    data: parsed.data,
  });
  return NextResponse.json({ updated: label.count > 0 });
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: { clinicSlug: string; labelId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  await prisma.label.deleteMany({ where: { id: params.labelId, clinicId: clinic.id } });
  return NextResponse.json({ ok: true });
}
