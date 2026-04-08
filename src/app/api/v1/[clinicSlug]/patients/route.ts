import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(2),
  cpf: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  bloodType: z.string().optional(),
  allergies: z.array(z.string()).default([]),
  contactId: z.string().optional(),
});

export async function GET(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");

  const patients = await prisma.patient.findMany({
    where: {
      clinicId: clinic.id,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { cpf: { contains: search } },
              { phone: { contains: search } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    include: {
      contact: { select: { whatsappId: true, phone: true } },
      _count: { select: { appointments: true, records: true } },
    },
  });

  return NextResponse.json(patients);
}

export async function POST(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { dateOfBirth, ...rest } = parsed.data;

  const patient = await prisma.patient.create({
    data: {
      clinicId: clinic.id,
      ...rest,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
    },
  });

  return NextResponse.json(patient, { status: 201 });
}
