"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ConversationList } from "./ConversationList";
import { ConversationThread } from "./ConversationThread";

export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface Contact {
  id: string;
  name: string | null;
  phone: string;
  whatsappId: string;
  labels: { label: Label }[];
}

export interface ConversationPreview {
  id: string;
  status: string;
  lastMessageAt: string | null;
  contact: Contact;
  assignedUser: { id: string; name: string; avatarUrl: string | null } | null;
  funnelStage: { id: string; name: string; color: string } | null;
  messages: { content: string | null; direction: string; timestamp: string }[];
}

export interface Message {
  id: string;
  direction: string;
  type: string;
  content: string | null;
  mediaUrl: string | null;
  isAiGenerated: boolean;
  status: string;
  timestamp: string;
  senderUser: { id: string; name: string; avatarUrl: string | null } | null;
}

export function InboxView({ clinicSlug }: { clinicSlug: string }) {
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("OPEN");
  const [loadingConvs, setLoadingConvs] = useState(true);
  const eventSourceRef = useRef<EventSource | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (search) params.set("search", search);
      const { data } = await axios.get(
        `/api/v1/${clinicSlug}/conversations?${params}`
      );
      setConversations(data);
    } catch {
      toast.error("Erro ao carregar conversas");
    } finally {
      setLoadingConvs(false);
    }
  }, [clinicSlug, statusFilter, search]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // SSE real-time connection
  useEffect(() => {
    const es = new EventSource(`/api/v1/${clinicSlug}/conversations/stream`);
    eventSourceRef.current = es;

    es.addEventListener("message", (e) => {
      const msg: Message = JSON.parse(e.data);
      // Update conversation list
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id === msg["conversationId" as keyof Message]) {
            return {
              ...conv,
              lastMessageAt: msg.timestamp,
              messages: [{ content: msg.content, direction: msg.direction, timestamp: msg.timestamp }],
            };
          }
          return conv;
        })
      );
      // If this message is in the currently open conversation, append it
      setMessages((prev) => {
        if ((msg as any).conversationId === selectedId) {
          if (prev.find((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        }
        return prev;
      });
    });

    es.addEventListener("error", () => {
      // SSE will auto-reconnect
    });

    return () => es.close();
  }, [clinicSlug, selectedId]);

  async function loadMessages(conversationId: string) {
    const { data } = await axios.get(
      `/api/v1/${clinicSlug}/conversations/${conversationId}/messages`
    );
    setMessages(data);
  }

  function selectConversation(id: string) {
    setSelectedId(id);
    loadMessages(id);
  }

  const selectedConv = conversations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="flex h-full">
      <ConversationList
        conversations={conversations}
        selectedId={selectedId}
        onSelect={selectConversation}
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        loading={loadingConvs}
      />
      {selectedConv ? (
        <ConversationThread
          clinicSlug={clinicSlug}
          conversation={selectedConv}
          messages={messages}
          onMessageSent={(msg) => setMessages((p) => [...p, msg])}
          onConversationUpdated={(updated) =>
            setConversations((p) =>
              p.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
            )
          }
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          <div className="text-center">
            <p className="text-lg font-medium">Selecione uma conversa</p>
            <p className="text-sm mt-1">Escolha uma conversa à esquerda para começar</p>
          </div>
        </div>
      )}
    </div>
  );
}
