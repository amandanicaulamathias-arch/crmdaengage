"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MessageSquare, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Conversation {
  id: string;
  contact: { name: string | null; phone: string };
  assignedUser: { name: string } | null;
  messages: { content: string | null }[];
  lastMessageAt: string | null;
}

interface Props {
  conversation: Conversation;
  clinicSlug: string;
  isDragging?: boolean;
}

export function KanbanCard({ conversation, clinicSlug, isDragging }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: conversation.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.4 : 1,
  };

  const name = conversation.contact.name ?? conversation.contact.phone;
  const lastMsg = conversation.messages[0]?.content ?? null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "bg-white rounded-lg shadow-sm border p-3 cursor-grab active:cursor-grabbing",
        isDragging && "shadow-xl rotate-1"
      )}
    >
      <div className="flex items-start gap-2">
        <Avatar className="h-7 w-7 shrink-0">
          <AvatarFallback className="bg-slate-100 text-slate-600 text-xs">
            {name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-800 truncate">{name}</p>
          {lastMsg && (
            <p className="text-xs text-slate-500 truncate mt-0.5">{lastMsg}</p>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between mt-2">
        {conversation.lastMessageAt && (
          <span className="text-[10px] text-slate-400">
            {formatDistanceToNow(new Date(conversation.lastMessageAt), {
              addSuffix: true,
              locale: ptBR,
            })}
          </span>
        )}
        {conversation.assignedUser && (
          <span className="text-[10px] text-slate-500 flex items-center gap-1">
            <User className="h-3 w-3" />
            {conversation.assignedUser.name.split(" ")[0]}
          </span>
        )}
      </div>
    </div>
  );
}
