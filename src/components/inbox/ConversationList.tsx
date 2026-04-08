"use client";

import { ConversationPreview } from "./InboxView";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, MessageSquare, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Props {
  conversations: ConversationPreview[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  search: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusChange: (v: string) => void;
  loading: boolean;
}

const STATUS_OPTIONS = [
  { value: "OPEN", label: "Aberto" },
  { value: "PENDING", label: "Pendente" },
  { value: "RESOLVED", label: "Resolvido" },
  { value: "ARCHIVED", label: "Arquivado" },
];

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  loading,
}: Props) {
  return (
    <div className="w-80 shrink-0 flex flex-col border-r bg-white h-full">
      {/* Header */}
      <div className="p-4 border-b space-y-3">
        <h2 className="font-semibold text-slate-900">Inbox</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar contato..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        {/* Status tabs */}
        <div className="flex gap-1 overflow-x-auto">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onStatusChange(opt.value)}
              className={cn(
                "shrink-0 px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                statusFilter === opt.value
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-slate-400">
            <MessageSquare className="h-8 w-8 mb-2 opacity-40" />
            <p className="text-sm">Nenhuma conversa</p>
          </div>
        ) : (
          <div className="divide-y">
            {conversations.map((conv) => {
              const name = conv.contact.name ?? conv.contact.phone;
              const lastMsg = conv.messages[0];
              const initials = name.slice(0, 2).toUpperCase();

              return (
                <button
                  key={conv.id}
                  onClick={() => onSelect(conv.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors",
                    selectedId === conv.id && "bg-indigo-50 border-r-2 border-r-indigo-600"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarFallback className="bg-slate-200 text-slate-600 text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-sm font-medium text-slate-900 truncate">{name}</p>
                        {conv.lastMessageAt && (
                          <span className="text-xs text-slate-400 shrink-0">
                            {formatDistanceToNow(new Date(conv.lastMessageAt), {
                              addSuffix: false,
                              locale: ptBR,
                            })}
                          </span>
                        )}
                      </div>
                      {lastMsg && (
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {lastMsg.direction === "OUTBOUND" ? "Você: " : ""}
                          {lastMsg.content ?? "[mídia]"}
                        </p>
                      )}
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        {conv.contact.labels.slice(0, 3).map(({ label }) => (
                          <span
                            key={label.id}
                            className="inline-block px-1.5 py-0 rounded text-[10px] font-medium text-white"
                            style={{ backgroundColor: label.color }}
                          >
                            {label.name}
                          </span>
                        ))}
                        {conv.funnelStage && (
                          <span className="text-[10px] text-slate-400">
                            · {conv.funnelStage.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
