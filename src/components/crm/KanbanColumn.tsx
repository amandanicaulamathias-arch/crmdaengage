"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { KanbanCard } from "./KanbanCard";
import { cn } from "@/lib/utils";

interface Conversation {
  id: string;
  contact: { name: string | null; phone: string };
  assignedUser: { name: string } | null;
  messages: { content: string | null }[];
  lastMessageAt: string | null;
}

interface Props {
  id: string;
  name: string;
  color: string;
  conversations: Conversation[];
  clinicSlug: string;
}

export function KanbanColumn({ id, name, color, conversations, clinicSlug }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div className="w-72 shrink-0 flex flex-col">
      <div
        className="flex items-center gap-2 px-3 py-2.5 rounded-t-lg"
        style={{ backgroundColor: color + "22", borderBottom: `2px solid ${color}` }}
      >
        <div
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="font-medium text-sm text-slate-800">{name}</span>
        <span className="ml-auto bg-white rounded-full px-2 py-0.5 text-xs font-medium text-slate-600 shadow-sm">
          {conversations.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 min-h-[400px] rounded-b-lg p-2 space-y-2 transition-colors",
          isOver ? "bg-indigo-50" : "bg-slate-100/60"
        )}
      >
        <SortableContext
          items={conversations.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          {conversations.map((conv) => (
            <KanbanCard key={conv.id} conversation={conv} clinicSlug={clinicSlug} />
          ))}
        </SortableContext>
        {conversations.length === 0 && (
          <div className="flex items-center justify-center h-20 text-xs text-slate-400 border-2 border-dashed border-slate-200 rounded-lg">
            Arraste aqui
          </div>
        )}
      </div>
    </div>
  );
}
