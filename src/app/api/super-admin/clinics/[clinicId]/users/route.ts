import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/utils/tenant";
import { z } from "zod";

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["CLINIC_ADMIN", "DOCTOR", "ATTENDANT"]).default("ATTENDANT"),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { clinicId: string } }
) {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { name, email, password, role } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await prisma.user.findFirst({
    where: { email, clinicId: params.clinicId },
  });
  if (existing) {
    return NextResponse.json({ error: "Email já cadastrado nesta clínica" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      clinicId: params.clinicId,
      name,
      email,
      passwordHash,
      role,
    },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  return NextResponse.json(user, { status: 201 });
}
