import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { sendTextMessage } from "@/lib/evolution";
import { broadcast } from "@/lib/realtime";
import { z } from "zod";

const sendSchema = z.object({
  content: z.string().min(1),
  isAiGenerated: z.boolean().default(false),
});

export async function GET(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; conversationId: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor");
  const take = 50;

  const messages = await prisma.message.findMany({
    where: { conversationId: params.conversationId, clinicId: clinic.id },
    orderBy: { timestamp: "asc" },
    take,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: { senderUser: { select: { id: true, name: true, avatarUrl: true } } },
  });

  return NextResponse.json(messages);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { clinicSlug: string; conversationId: string } }
) {
  const { error, clinic, session } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic || !session) return error!;

  const body = await req.json();
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const conversation = await prisma.conversation.findFirst({
    where: { id: params.conversationId, clinicId: clinic.id },
    include: { contact: true },
  });
  if (!conversation) {
    return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  }

  const evolutionConfig = await prisma.evolutionConfig.findUnique({
    where: { clinicId: clinic.id },
  });
  if (!evolutionConfig?.isConnected) {
    return NextResponse.json({ error: "WhatsApp não conectado" }, { status: 503 });
  }

  // Send via Evolution API
  const result = await sendTextMessage(
    evolutionConfig.instanceName,
    evolutionConfig.instanceKey,
    conversation.contact.whatsappId,
    parsed.data.content
  );

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      clinicId: clinic.id,
      senderUserId: session.user.id,
      whatsappMessageId: result?.key?.id ?? null,
      direction: "OUTBOUND",
      type: "TEXT",
      content: parsed.data.content,
      isAiGenerated: parsed.data.isAiGenerated,
      timestamp: new Date(),
      status: "SENT",
    },
    include: { senderUser: { select: { id: true, name: true, avatarUrl: true } } },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: new Date() },
  });

  broadcast(clinic.id, "message", message);

  return NextResponse.json(message, { status: 201 });
}
