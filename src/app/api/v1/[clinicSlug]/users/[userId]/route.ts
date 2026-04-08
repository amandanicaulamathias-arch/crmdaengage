import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/utils/tenant";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  role: z.enum(["CLINIC_ADMIN", "DOCTOR", "ATTENDANT"]).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; userId: string } }
) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  await prisma.user.updateMany({
    where: { id: params.userId, clinicId: clinic.id },
    data: parsed.data,
  });

  return NextResponse.json({ ok: true });
}
