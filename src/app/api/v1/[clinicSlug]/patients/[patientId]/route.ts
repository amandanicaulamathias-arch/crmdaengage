import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  cpf: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  bloodType: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  contactId: z.string().nullable().optional(),
});

export async function GET(
  _: NextRequest,
  { params }: { params: { clinicSlug: string; patientId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const patient = await prisma.patient.findFirst({
    where: { id: params.patientId, clinicId: clinic.id },
    include: {
      contact: true,
      appointments: {
        orderBy: { startAt: "desc" },
        take: 10,
        include: { doctor: { select: { name: true } } },
      },
      records: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { name: true } } },
      },
    },
  });

  if (!patient) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  return NextResponse.json(patient);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; patientId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { dateOfBirth, ...rest } = parsed.data;

  const patient = await prisma.patient.updateMany({
    where: { id: params.patientId, clinicId: clinic.id },
    data: { ...rest, dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined },
  });

  return NextResponse.json({ updated: patient.count > 0 });
}
