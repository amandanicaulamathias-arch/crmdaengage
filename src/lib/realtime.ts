// In-memory SSE registry: clinicId -> Set of controllers
// For multi-instance deploys, replace with Redis pub/sub

type SSEController = ReadableStreamDefaultController<Uint8Array>;

const registry = new Map<string, Set<SSEController>>();

export function registerClient(clinicId: string, controller: SSEController) {
  if (!registry.has(clinicId)) {
    registry.set(clinicId, new Set());
  }
  registry.get(clinicId)!.add(controller);
}

export function unregisterClient(clinicId: string, controller: SSEController) {
  registry.get(clinicId)?.delete(controller);
}

export function broadcast(clinicId: string, event: string, data: unknown) {
  const clients = registry.get(clinicId);
  if (!clients || clients.size === 0) return;

  const encoded = new TextEncoder().encode(
    `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  );

  const dead: SSEController[] = [];
  clients.forEach((ctrl) => {
    try {
      ctrl.enqueue(encoded);
    } catch {
      dead.push(ctrl);
    }
  });
  dead.forEach((ctrl) => clients.delete(ctrl));
}
