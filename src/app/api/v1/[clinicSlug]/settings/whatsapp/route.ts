import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/utils/tenant";
import { createInstance, setWebhook, logoutInstance } from "@/lib/evolution";

export async function GET(_: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const config = await prisma.evolutionConfig.findUnique({ where: { clinicId: clinic.id } });
  // Don't expose the instance key
  if (config) {
    const { instanceKey: _, ...safeConfig } = config;
    return NextResponse.json(safeConfig);
  }
  return NextResponse.json(null);
}

export async function POST(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const existing = await prisma.evolutionConfig.findUnique({ where: { clinicId: clinic.id } });
  if (existing) return NextResponse.json({ error: "WhatsApp já configurado" }, { status: 409 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "";
  const instance = await createInstance(clinic.slug);
  const webhookUrl = `${appUrl}/api/webhooks/evolution/${clinic.slug}`;
  await setWebhook(clinic.slug, instance.token, webhookUrl);

  const config = await prisma.evolutionConfig.create({
    data: {
      clinicId: clinic.id,
      instanceName: clinic.slug,
      instanceKey: instance.token,
      webhookUrl,
    },
  });

  const { instanceKey: _, ...safe } = config;
  return NextResponse.json(safe, { status: 201 });
}

export async function DELETE(_: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const config = await prisma.evolutionConfig.findUnique({ where: { clinicId: clinic.id } });
  if (!config) return NextResponse.json({ error: "Não configurado" }, { status: 404 });

  await logoutInstance(config.instanceName, config.instanceKey).catch(() => null);
  await prisma.evolutionConfig.delete({ where: { clinicId: clinic.id } });

  return NextResponse.json({ ok: true });
}
