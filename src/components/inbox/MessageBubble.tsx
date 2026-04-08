"use client";

import { Message } from "./InboxView";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CheckCheck, Bot } from "lucide-react";

export function MessageBubble({ message }: { message: Message }) {
  const isOutbound = message.direction === "OUTBOUND";

  return (
    <div className={cn("flex", isOutbound ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm",
          isOutbound
            ? "bg-indigo-600 text-white rounded-br-sm"
            : "bg-white text-slate-900 rounded-bl-sm border"
        )}
      >
        {message.isAiGenerated && (
          <div className="flex items-center gap-1 text-xs text-indigo-200 mb-1">
            <Bot className="h-3 w-3" />
            <span>Gerado por IA</span>
          </div>
        )}
        {message.content && (
          <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        )}
        {message.mediaUrl && (
          <p className="text-xs opacity-70 italic">[mídia]</p>
        )}
        <div
          className={cn(
            "flex items-center gap-1 mt-1",
            isOutbound ? "justify-end" : "justify-start"
          )}
        >
          <span
            className={cn(
              "text-[10px]",
              isOutbound ? "text-indigo-200" : "text-slate-400"
            )}
          >
            {format(new Date(message.timestamp), "HH:mm", { locale: ptBR })}
          </span>
          {isOutbound && (
            <CheckCheck
              className={cn(
                "h-3 w-3",
                message.status === "READ" ? "text-sky-300" : "text-indigo-300"
              )}
            />
          )}
        </div>
      </div>
    </div>
  );
}
