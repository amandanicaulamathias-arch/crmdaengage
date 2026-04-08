import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Não autorizado" }, { status: 401 }), session: null };
  }
  return { error: null, session };
}

export async function requireClinicAccess(clinicSlug: string) {
  const { error, session } = await requireAuth();
  if (error || !session) return { error, session: null, clinic: null };

  // Super admin can access all clinics
  if (session.user.role === Role.SUPER_ADMIN) {
    const clinic = await prisma.clinic.findUnique({ where: { slug: clinicSlug } });
    if (!clinic) {
      return {
        error: NextResponse.json({ error: "Clínica não encontrada" }, { status: 404 }),
        session: null,
        clinic: null,
      };
    }
    return { error: null, session, clinic };
  }

  // Regular users can only access their own clinic
  if (session.user.clinicSlug !== clinicSlug) {
    return {
      error: NextResponse.json({ error: "Acesso negado" }, { status: 403 }),
      session: null,
      clinic: null,
    };
  }

  const clinic = await prisma.clinic.findUnique({ where: { slug: clinicSlug } });
  if (!clinic || !clinic.isActive) {
    return {
      error: NextResponse.json({ error: "Clínica não encontrada ou inativa" }, { status: 404 }),
      session: null,
      clinic: null,
    };
  }

  return { error: null, session, clinic };
}

export async function requireSuperAdmin() {
  const { error, session } = await requireAuth();
  if (error || !session) return { error, session: null };

  if (session.user.role !== Role.SUPER_ADMIN) {
    return {
      error: NextResponse.json({ error: "Acesso negado" }, { status: 403 }),
      session: null,
    };
  }

  return { error: null, session };
}

export async function requireRole(clinicSlug: string, allowedRoles: Role[]) {
  const { error, session, clinic } = await requireClinicAccess(clinicSlug);
  if (error || !session || !clinic) return { error, session: null, clinic: null };

  if (!allowedRoles.includes(session.user.role) && session.user.role !== Role.SUPER_ADMIN) {
    return {
      error: NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 }),
      session: null,
      clinic: null,
    };
  }

  return { error: null, session, clinic };
}

export function getClientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
}
