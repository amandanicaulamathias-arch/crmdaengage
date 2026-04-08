import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { getQRCode } from "@/lib/evolution";

export async function GET(_: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const config = await prisma.evolutionConfig.findUnique({ where: { clinicId: clinic.id } });
  if (!config) return NextResponse.json({ error: "WhatsApp não configurado" }, { status: 404 });

  if (config.isConnected) {
    return NextResponse.json({ isConnected: true, phoneNumber: config.phoneNumber });
  }

  try {
    const qrData = await getQRCode(config.instanceName, config.instanceKey);
    const qrCode = qrData?.base64 ?? qrData?.qrcode?.base64 ?? config.qrCode;

    if (qrCode) {
      await prisma.evolutionConfig.update({
        where: { id: config.id },
        data: { qrCode },
      });
    }

    return NextResponse.json({ isConnected: false, qrCode });
  } catch {
    return NextResponse.json({ isConnected: false, qrCode: config.qrCode });
  }
}
