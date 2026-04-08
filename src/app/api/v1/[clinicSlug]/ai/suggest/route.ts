import { NextRequest, NextResponse } from "next/server";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { suggestReply } from "@/lib/claude";
import { z } from "zod";

const schema = z.object({ conversationId: z.string() });

export async function POST(req: NextRequest, { params }: { params: { clinicSlug: string } }) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  try {
    const suggestion = await suggestReply(clinic.id, parsed.data.conversationId);
    return NextResponse.json({ suggestion });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
