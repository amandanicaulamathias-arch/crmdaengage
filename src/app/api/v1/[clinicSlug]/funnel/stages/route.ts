import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
});

export async function GET(_: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const stages = await prisma.funnelStage.findMany({
    where: { clinicId: clinic.id },
    orderBy: { position: "asc" },
    include: { _count: { select: { conversations: true } } },
  });
  return NextResponse.json(stages);
}

export async function POST(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const lastStage = await prisma.funnelStage.findFirst({
    where: { clinicId: clinic.id },
    orderBy: { position: "desc" },
  });
  const position = (lastStage?.position ?? -1) + 1;

  const stage = await prisma.funnelStage.create({
    data: { clinicId: clinic.id, position, ...parsed.data },
  });
  return NextResponse.json(stage, { status: 201 });
}
