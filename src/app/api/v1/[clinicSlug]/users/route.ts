import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/utils/tenant";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["CLINIC_ADMIN", "DOCTOR", "ATTENDANT"]).default("ATTENDANT"),
});

export async function GET(_: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const users = await prisma.user.findMany({
    where: { clinicId: clinic.id },
    select: { id: true, name: true, email: true, role: true, isActive: true, avatarUrl: true, createdAt: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(users);
}

export async function POST(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireRole(params.clinicSlug, ["CLINIC_ADMIN"]);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { name, email, password, role } = parsed.data;

  const existing = await prisma.user.findFirst({ where: { email, clinicId: clinic.id } });
  if (existing) return NextResponse.json({ error: "Email já cadastrado" }, { status: 409 });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { clinicId: clinic.id, name, email, passwordHash, role },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  return NextResponse.json(user, { status: 201 });
}
