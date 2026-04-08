import { NextRequest } from "next/server";
import { requireClinicAccess } from "@/lib/utils/tenant";
import { registerClient, unregisterClient } from "@/lib/realtime";

export async function GET(
  req: NextRequest,
  { params }: { params: { clinicSlug: string } }
) {
  const { error, clinic } = await requireClinicAccess(params.clinicSlug);
  if (error || !clinic) return error!;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      registerClient(clinic.id, controller);

      // Send initial heartbeat
      controller.enqueue(
        new TextEncoder().encode(`event: connected\ndata: {}\n\n`)
      );

      // Heartbeat every 25s to keep connection alive
      const interval = setInterval(() => {
        try {
          controller.enqueue(
            new TextEncoder().encode(`:heartbeat\n\n`)
          );
        } catch {
          clearInterval(interval);
        }
      }, 25000);

      req.signal.addEventListener("abort", () => {
        clearInterval(interval);
        unregisterClient(clinic.id, controller);
        try { controller.close(); } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
