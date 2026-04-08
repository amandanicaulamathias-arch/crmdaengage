import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/utils/tenant";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  plan: z.enum(["FREE", "BASIC", "PREMIUM"]).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(_: NextRequest, { params }: { params: { clinicId: string } }) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const clinic = await prisma.clinic.findUnique({
    where: { id: params.clinicId },
    include: {
      users: { select: { id: true, name: true, email: true, role: true, isActive: true } },
      evolutionConfig: true,
      aiConfig: true,
      _count: { select: { patients: true, conversations: true, appointments: true } },
    },
  });

  if (!clinic) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  return NextResponse.json(clinic);
}

export async function PATCH(req: NextRequest, { params }: { params: { clinicId: string } }) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const clinic = await prisma.clinic.update({
    where: { id: params.clinicId },
    data: parsed.data,
  });

  return NextResponse.json(clinic);
}

export async function DELETE(_: NextRequest, { params }: { params: { clinicId: string } }) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  await prisma.clinic.update({
    where: { id: params.clinicId },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
