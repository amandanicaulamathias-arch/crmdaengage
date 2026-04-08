"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { ConversationPreview, Message } from "./InboxView";
import { MessageBubble } from "./MessageBubble";
import { AISuggestionPanel } from "./AISuggestionPanel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Send, Loader2, User, CheckCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface Props {
  clinicSlug: string;
  conversation: ConversationPreview;
  messages: Message[];
  onMessageSent: (msg: Message) => void;
  onConversationUpdated: (updates: Partial<ConversationPreview> & { id: string }) => void;
}

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Aberto",
  PENDING: "Pendente",
  RESOLVED: "Resolvido",
  ARCHIVED: "Arquivado",
};

export function ConversationThread({
  clinicSlug,
  conversation,
  messages,
  onMessageSent,
  onConversationUpdated,
}: Props) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: users } = useQuery({
    queryKey: ["users", clinicSlug],
    queryFn: () => axios.get(`/api/v1/${clinicSlug}/users`).then((r) => r.data),
  });

  const { data: funnelStages } = useQuery({
    queryKey: ["funnel", clinicSlug],
    queryFn: () => axios.get(`/api/v1/${clinicSlug}/funnel/stages`).then((r) => r.data),
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(content: string, isAiGenerated = false) {
    if (!content.trim()) return;
    setSending(true);
    try {
      const { data } = await axios.post(
        `/api/v1/${clinicSlug}/conversations/${conversation.id}/messages`,
        { content, isAiGenerated }
      );
      onMessageSent(data);
      setText("");
      setAiSuggestion(null);
    } catch (err: any) {
      toast.error(getErrorMessage(err.response?.data?.error, "Erro ao enviar mensagem"));
    } finally {
      setSending(false);
    }
  }

  async function updateConversation(data: Record<string, unknown>) {
    await axios.patch(
      `/api/v1/${clinicSlug}/conversations/${conversation.id}`,
      data
    );
    onConversationUpdated({ id: conversation.id, ...data } as any);
  }

  async function assignUser(userId: string) {
    await axios.post(
      `/api/v1/${clinicSlug}/conversations/${conversation.id}/assign`,
      { assignedUserId: userId === "unassigned" ? null : userId }
    );
    const user = users?.find((u: any) => u.id === userId) ?? null;
    onConversationUpdated({ id: conversation.id, assignedUser: user });
  }

  async function loadAISuggestion() {
    setLoadingAI(true);
    try {
      const { data } = await axios.post(
        `/api/v1/${clinicSlug}/ai/suggest`,
        { conversationId: conversation.id }
      );
      setAiSuggestion(data.suggestion);
    } catch (err: any) {
      toast.error(getErrorMessage(err.response?.data?.error, "Erro ao gerar sugestão de IA"));
    } finally {
      setLoadingAI(false);
    }
  }

  const contactName = conversation.contact.name ?? conversation.contact.phone;
  const initials = contactName.slice(0, 2).toUpperCase();

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-white shrink-0">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarFallback className="bg-slate-200 text-slate-600 text-xs">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-900 truncate">{contactName}</p>
          <p className="text-xs text-slate-500">{conversation.contact.phone}</p>
        </div>
        {/* Status */}
        <Select
          value={conversation.status}
          onValueChange={(v) => updateConversation({ status: v })}
        >
          <SelectTrigger className="w-32 h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(STATUS_LABELS).map(([val, label]) => (
              <SelectItem key={val} value={val} className="text-xs">
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/* Assignee */}
        <Select
          value={conversation.assignedUser?.id ?? "unassigned"}
          onValueChange={assignUser}
        >
          <SelectTrigger className="w-36 h-8 text-xs">
            <SelectValue placeholder="Atribuir para..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unassigned" className="text-xs">Sem atribuição</SelectItem>
            {users?.map((u: any) => (
              <SelectItem key={u.id} value={u.id} className="text-xs">
                {u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/* Funnel stage */}
        <Select
          value={conversation.funnelStage?.id ?? "none"}
          onValueChange={(v) =>
            updateConversation({ funnelStageId: v === "none" ? null : v })
          }
        >
          <SelectTrigger className="w-36 h-8 text-xs">
            <SelectValue placeholder="Etapa do funil..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none" className="text-xs">Sem etapa</SelectItem>
            {funnelStages?.map((s: any) => (
              <SelectItem key={s.id} value={s.id} className="text-xs">
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Labels */}
      {conversation.contact.labels.length > 0 && (
        <div className="flex gap-1 px-4 py-2 border-b bg-slate-50 flex-wrap">
          {conversation.contact.labels.map(({ label }) => (
            <span
              key={label.id}
              className="inline-block px-2 py-0.5 rounded text-xs font-medium text-white"
              style={{ backgroundColor: label.color }}
            >
              {label.name}
            </span>
          ))}
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 px-4 py-4">
        <div className="space-y-2 max-w-3xl mx-auto">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* AI suggestion */}
      {aiSuggestion && (
        <AISuggestionPanel
          suggestion={aiSuggestion}
          onUse={() => {
            setText(aiSuggestion);
            setAiSuggestion(null);
          }}
          onDiscard={() => setAiSuggestion(null)}
          onSend={() => sendMessage(aiSuggestion, true)}
        />
      )}

      {/* Input */}
      <div className="border-t bg-white p-4 shrink-0">
        <div className="flex gap-2 items-end">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(text);
              }
            }}
            placeholder="Digite uma mensagem... (Enter para enviar)"
            className="resize-none min-h-[80px]"
          />
          <div className="flex flex-col gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={loadAISuggestion}
              disabled={loadingAI}
              className="text-xs"
            >
              {loadingAI ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                "✨ IA"
              )}
            </Button>
            <Button
              size="sm"
              onClick={() => sendMessage(text)}
              disabled={sending || !text.trim()}
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
