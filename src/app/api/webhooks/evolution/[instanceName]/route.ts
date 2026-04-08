import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/realtime";
import { MessageType, Direction } from "@prisma/client";

function mapMessageType(type: string): MessageType {
  const map: Record<string, MessageType> = {
    conversation: "TEXT",
    extendedTextMessage: "TEXT",
    imageMessage: "IMAGE",
    audioMessage: "AUDIO",
    videoMessage: "VIDEO",
    documentMessage: "DOCUMENT",
    stickerMessage: "STICKER",
    locationMessage: "LOCATION",
  };
  return map[type] ?? "TEXT";
}

export async function POST(
  req: NextRequest,
  { params }: { params: { instanceName: string } }
) {
  const body = await req.json();
  const { instanceName } = params;

  const evolutionConfig = await prisma.evolutionConfig.findFirst({
    where: { instanceName },
    include: { clinic: true },
  });

  if (!evolutionConfig) {
    return NextResponse.json({ ok: false, error: "Instance not found" }, { status: 404 });
  }

  const clinic = evolutionConfig.clinic;
  const event = body.event as string;

  // Handle connection updates
  if (event === "connection.update" || event === "CONNECTION_UPDATE") {
    const state = body.data?.state;
    const isConnected = state === "open";
    const phoneNumber = body.data?.instance?.wuid?.replace(/@s\.whatsapp\.net$/, "") ?? null;

    await prisma.evolutionConfig.update({
      where: { id: evolutionConfig.id },
      data: { isConnected, phoneNumber: isConnected ? phoneNumber : evolutionConfig.phoneNumber },
    });

    broadcast(clinic.id, "connection", { isConnected, phoneNumber });
    return NextResponse.json({ ok: true });
  }

  // Handle QR code updates
  if (event === "qrcode.updated" || event === "QRCODE_UPDATED") {
    const qrCode = body.data?.qrcode?.base64 ?? body.data?.qr ?? null;
    if (qrCode) {
      await prisma.evolutionConfig.update({
        where: { id: evolutionConfig.id },
        data: { qrCode },
      });
      broadcast(clinic.id, "qrcode", { qrCode });
    }
    return NextResponse.json({ ok: true });
  }

  // Handle incoming messages
  if (event === "messages.upsert" || event === "MESSAGES_UPSERT") {
    const messages = Array.isArray(body.data) ? body.data : [body.data];

    for (const msgData of messages) {
      if (!msgData) continue;

      const key = msgData.key ?? {};
      const fromMe = key.fromMe === true;
      const remoteJid = key.remoteJid as string;

      // Skip group messages
      if (!remoteJid || remoteJid.includes("@g.us")) continue;

      const whatsappId = remoteJid;
      const phone = remoteJid.replace(/@s\.whatsapp\.net$/, "");
      const pushName = msgData.pushName as string | undefined;
      const messageType = Object.keys(msgData.message ?? {})[0] ?? "conversation";
      const content =
        msgData.message?.conversation ??
        msgData.message?.extendedTextMessage?.text ??
        null;
      const msgId = key.id as string;
      const timestamp = new Date((msgData.messageTimestamp as number) * 1000);

      // Upsert contact
      const contact = await prisma.contact.upsert({
        where: { clinicId_whatsappId: { clinicId: clinic.id, whatsappId } },
        create: { clinicId: clinic.id, whatsappId, phone, name: pushName ?? phone },
        update: { name: pushName ?? undefined },
      });

      // Upsert conversation
      const conversation = await prisma.conversation.upsert({
        where: { clinicId_contactId: { clinicId: clinic.id, contactId: contact.id } },
        create: { clinicId: clinic.id, contactId: contact.id, lastMessageAt: timestamp },
        update: { lastMessageAt: timestamp, status: "OPEN" },
      });

      // Skip if message already exists
      const exists = await prisma.message.findUnique({
        where: { whatsappMessageId: msgId },
      });
      if (exists) continue;

      const message = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          clinicId: clinic.id,
          whatsappMessageId: msgId,
          direction: fromMe ? Direction.OUTBOUND : Direction.INBOUND,
          type: mapMessageType(messageType),
          content,
          timestamp,
        },
        include: {
          conversation: {
            include: { contact: true, assignedUser: { select: { id: true, name: true } } },
          },
        },
      });

      broadcast(clinic.id, "message", message);
    }
  }

  // Handle message status updates
  if (event === "messages.update" || event === "MESSAGES_UPDATE") {
    const updates = Array.isArray(body.data) ? body.data : [body.data];
    for (const upd of updates) {
      const msgId = upd?.key?.id as string;
      const status = upd?.update?.status as string;
      if (!msgId || !status) continue;

      const statusMap: Record<string, string> = {
        PENDING: "PENDING",
        SERVER_ACK: "SENT",
        DELIVERY_ACK: "DELIVERED",
        READ: "READ",
        PLAYED: "READ",
        ERROR: "FAILED",
      };

      const mappedStatus = statusMap[status];
      if (mappedStatus) {
        await prisma.message
          .updateMany({
            where: { whatsappMessageId: msgId },
            data: { status: mappedStatus as any },
          })
          .catch(() => null);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
