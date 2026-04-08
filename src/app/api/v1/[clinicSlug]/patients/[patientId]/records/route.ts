import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const createSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  attachments: z.array(z.string()).default([]),
});

export async function GET(
  _: NextRequest,
  { params }: { params: { clinicSlug: string; patientId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const records = await prisma.medicalRecord.findMany({
    where: { patientId: params.patientId, clinicId: clinic.id },
    orderBy: { createdAt: "desc" },
    include: { author: { select: { name: true } } },
  });
  return NextResponse.json(records);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; patientId: string } }
) {
  const { error, clinic, session } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic || !session) return error!;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const record = await prisma.medicalRecord.create({
    data: {
      patientId: params.patientId,
      clinicId: clinic.id,
      authorId: session.user.id,
      ...parsed.data,
    },
    include: { author: { select: { name: true } } },
  });
  return NextResponse.json(record, { status: 201 });
}
