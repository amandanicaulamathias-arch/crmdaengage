import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/utils/tenant";
import { z } from "zod";

const updateSchema = z.object({
  systemPrompt: z.string().min(1).optional(),
  isEnabled: z.boolean().optional(),
  model: z.string().optional(),
  maxTokens: z.number().int().min(256).max(4096).optional(),
});

export async function GET(_: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const config = await prisma.aIConfig.findUnique({ where: { clinicId: clinic.id } });
  return NextResponse.json(config);
}

export async function PATCH(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const config = await prisma.aIConfig.upsert({
    where: { clinicId: clinic.id },
    update: parsed.data,
    create: { clinicId: clinic.id, ...parsed.data },
  });
  return NextResponse.json(config);
}
