"use client";

import { Bot, X, Send, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  suggestion: string;
  onUse: () => void;
  onDiscard: () => void;
  onSend: () => void;
}

export function AISuggestionPanel({ suggestion, onUse, onDiscard, onSend }: Props) {
  return (
    <div className="border-t bg-indigo-50 p-4 shrink-0">
      <div className="flex items-start gap-3">
        <div className="p-1.5 bg-indigo-100 rounded-full shrink-0">
          <Bot className="h-4 w-4 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-indigo-700 mb-1">Sugestão da IA</p>
          <p className="text-sm text-slate-800 whitespace-pre-wrap">{suggestion}</p>
          <div className="flex gap-2 mt-3">
            <Button size="sm" variant="outline" onClick={onUse} className="h-7 text-xs gap-1">
              <Edit3 className="h-3 w-3" /> Editar
            </Button>
            <Button size="sm" onClick={onSend} className="h-7 text-xs gap-1 bg-indigo-600 hover:bg-indigo-700">
              <Send className="h-3 w-3" /> Enviar agora
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onDiscard}
              className="h-7 text-xs ml-auto text-slate-500"
            >
              <X className="h-3 w-3" /> Descartar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
