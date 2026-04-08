import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/utils/tenant";
import { createInstance, setWebhook } from "@/lib/evolution";
import { z } from "zod";

const createClinicSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  plan: z.enum(["FREE", "BASIC", "PREMIUM"]).default("FREE"),
  adminName: z.string().min(2),
  adminEmail: z.string().email(),
  adminPassword: z.string().min(6),
});

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const clinics = await prisma.clinic.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { users: true, patients: true, conversations: true } },
      evolutionConfig: { select: { isConnected: true, phoneNumber: true } },
    },
  });

  return NextResponse.json(clinics);
}

export async function POST(req: NextRequest) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = createClinicSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { name, slug, email, phone, plan, adminName, adminEmail, adminPassword } = parsed.data;

  const existing = await prisma.clinic.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "Slug já em uso" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const clinic = await prisma.$transaction(async (tx) => {
    const newClinic = await tx.clinic.create({
      data: {
        name,
        slug,
        email,
        phone,
        plan,
        aiConfig: {
          create: {
            systemPrompt: `Você é um assistente da clínica ${name}. Responda de forma cordial e profissional em português.`,
          },
        },
        funnelStages: {
          create: [
            { name: "Novo Lead", color: "#6366f1", position: 0 },
            { name: "Em Contato", color: "#f59e0b", position: 1 },
            { name: "Agendado", color: "#10b981", position: 2 },
            { name: "Fechado", color: "#3b82f6", position: 3 },
          ],
        },
      },
    });

    await tx.user.create({
      data: {
        clinicId: newClinic.id,
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: "CLINIC_ADMIN",
      },
    });

    return newClinic;
  });

  // Provision Evolution API instance (non-blocking)
  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "";
    const instance = await createInstance(slug);
    const webhookUrl = `${appUrl}/api/webhooks/evolution/${slug}`;
    await setWebhook(slug, instance.token, webhookUrl);

    await prisma.evolutionConfig.create({
      data: {
        clinicId: clinic.id,
        instanceName: slug,
        instanceKey: instance.token,
        webhookUrl,
      },
    });
  } catch {
    // Evolution API may not be configured yet — clinic is still created
  }

  return NextResponse.json(clinic, { status: 201 });
}
