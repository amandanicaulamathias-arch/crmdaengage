import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";

export async function GET(
  req: NextRequest,
  { params }: { params: { clinicSlug: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const assignedUserId = searchParams.get("assignedUserId");
  const funnelStageId = searchParams.get("funnelStageId");
  const labelId = searchParams.get("labelId");
  const search = searchParams.get("search");

  const conversations = await prisma.conversation.findMany({
    where: {
      clinicId: clinic.id,
      ...(status ? { status: status as any } : {}),
      ...(assignedUserId ? { assignedUserId } : {}),
      ...(funnelStageId ? { funnelStageId } : {}),
      ...(labelId
        ? { contact: { labels: { some: { labelId } } } }
        : {}),
      ...(search
        ? {
            contact: {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search } },
              ],
            },
          }
        : {}),
    },
    include: {
      contact: {
        include: { labels: { include: { label: true } } },
      },
      assignedUser: { select: { id: true, name: true, avatarUrl: true } },
      funnelStage: true,
      messages: {
        orderBy: { timestamp: "desc" },
        take: 1,
      },
    },
    orderBy: { lastMessageAt: "desc" },
  });

  return NextResponse.json(conversations);
}
