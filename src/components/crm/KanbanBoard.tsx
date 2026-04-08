"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { KanbanColumn } from "./KanbanColumn";
import { KanbanCard } from "./KanbanCard";
import { Loader2, KanbanSquare } from "lucide-react";

interface FunnelStage {
  id: string;
  name: string;
  color: string;
  position: number;
  _count: { conversations: number };
}

interface Conversation {
  id: string;
  status: string;
  funnelStageId: string | null;
  lastMessageAt: string | null;
  contact: { id: string; name: string | null; phone: string };
  assignedUser: { id: string; name: string } | null;
  messages: { content: string | null; direction: string }[];
}

export function KanbanBoard({ clinicSlug }: { clinicSlug: string }) {
  const [stages, setStages] = useState<FunnelStage[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => {
    async function load() {
      try {
        const [stagesRes, convsRes] = await Promise.all([
          axios.get(`/api/v1/${clinicSlug}/funnel/stages`),
          axios.get(`/api/v1/${clinicSlug}/conversations?status=OPEN`),
        ]);
        setStages(stagesRes.data);
        setConversations(convsRes.data);
      } catch {
        toast.error("Erro ao carregar kanban");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [clinicSlug]);

  function handleDragStart(event: DragStartEvent) {
    const conv = conversations.find((c) => c.id === event.active.id);
    setActiveConv(conv ?? null);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveConv(null);
    if (!over) return;

    const convId = active.id as string;
    const stageId = over.id as string;
    const conv = conversations.find((c) => c.id === convId);
    if (!conv || conv.funnelStageId === stageId) return;

    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, funnelStageId: stageId } : c))
    );

    try {
      await axios.patch(`/api/v1/${clinicSlug}/conversations/${convId}`, {
        funnelStageId: stageId === "none" ? null : stageId,
      });
    } catch {
      toast.error("Erro ao mover conversa");
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, funnelStageId: conv.funnelStageId } : c))
      );
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const unstagedConvs = conversations.filter((c) => !c.funnelStageId);

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b bg-white shrink-0">
        <div className="flex items-center gap-2">
          <KanbanSquare className="h-5 w-5 text-indigo-600" />
          <h1 className="text-xl font-bold text-slate-900">CRM — Funil de Vendas</h1>
        </div>
        <p className="text-sm text-slate-500 mt-0.5">
          Arraste as conversas entre as etapas do funil
        </p>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex-1 overflow-x-auto">
          <div className="flex gap-4 p-6 h-full min-w-max">
            {/* Unstaged column */}
            <KanbanColumn
              id="none"
              name="Sem Etapa"
              color="#94a3b8"
              conversations={unstagedConvs}
              clinicSlug={clinicSlug}
            />
            {stages.map((stage) => (
              <KanbanColumn
                key={stage.id}
                id={stage.id}
                name={stage.name}
                color={stage.color}
                conversations={conversations.filter((c) => c.funnelStageId === stage.id)}
                clinicSlug={clinicSlug}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeConv && (
            <KanbanCard conversation={activeConv} clinicSlug={clinicSlug} isDragging />
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
