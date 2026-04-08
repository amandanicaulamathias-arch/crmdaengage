import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  patientId: z.string().optional(),
  doctorId: z.string().optional(),
  startAt: z.string(),
  endAt: z.string(),
  color: z.string().optional(),
  notifyWhatsApp: z.boolean().default(false),
});

export async function GET(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const { searchParams } = new URL(req.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const doctorId = searchParams.get("doctorId");

  const appointments = await prisma.appointment.findMany({
    where: {
      clinicId: clinic.id,
      ...(start && end
        ? { startAt: { gte: new Date(start) }, endAt: { lte: new Date(end) } }
        : {}),
      ...(doctorId ? { doctorId } : {}),
    },
    include: {
      patient: { select: { id: true, name: true, phone: true } },
      doctor: { select: { id: true, name: true } },
    },
    orderBy: { startAt: "asc" },
  });

  return NextResponse.json(appointments);
}

export async function POST(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { startAt, endAt, ...rest } = parsed.data;

  const appointment = await prisma.appointment.create({
    data: {
      clinicId: clinic.id,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      ...rest,
    },
    include: {
      patient: { select: { id: true, name: true, phone: true } },
      doctor: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(appointment, { status: 201 });
}
