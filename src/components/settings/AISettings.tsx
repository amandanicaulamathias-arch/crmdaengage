"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Bot, Loader2, Save } from "lucide-react";

const MODELS = [
  { value: "claude-sonnet-4-6", label: "Claude Sonnet 4.6 (Recomendado)" },
  { value: "claude-haiku-4-5-20251001", label: "Claude Haiku 4.5 (Rápido)" },
  { value: "claude-opus-4-6", label: "Claude Opus 4.6 (Mais poderoso)" },
];

interface AIConfig {
  systemPrompt: string;
  isEnabled: boolean;
  model: string;
  maxTokens: number;
}

export function AISettings({ clinicSlug }: { clinicSlug: string }) {
  const [config, setConfig] = useState<AIConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    axios.get(`/api/v1/${clinicSlug}/settings/ai`)
      .then((r) => setConfig(r.data))
      .catch(() => toast.error("Erro ao carregar configurações de IA"))
      .finally(() => setLoading(false));
  }, [clinicSlug]);

  async function save() {
    if (!config) return;
    setSaving(true);
    try {
      const { data } = await axios.patch(`/api/v1/${clinicSlug}/settings/ai`, config);
      setConfig(data);
      toast.success("Configurações salvas!");
    } catch {
      toast.error("Erro ao salvar");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  }

  if (!config) return null;

  return (
    <div className="max-w-xl space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-5 w-5 text-indigo-600" /> Assistente com IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Habilitar IA</p>
              <p className="text-xs text-slate-500">A IA sugerirá respostas no inbox</p>
            </div>
            <Switch
              checked={config.isEnabled}
              onCheckedChange={(v) => setConfig((p) => p ? { ...p, isEnabled: v } : p)}
            />
          </div>

          <div className="space-y-1">
            <Label>Modelo de IA</Label>
            <Select
              value={config.model}
              onValueChange={(v) => setConfig((p) => p ? { ...p, model: v } : p)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODELS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Prompt do sistema</Label>
            <p className="text-xs text-slate-500 mb-1">
              Define a personalidade e contexto da IA. Use para descrever a clínica e como responder.
            </p>
            <Textarea
              value={config.systemPrompt}
              onChange={(e) => setConfig((p) => p ? { ...p, systemPrompt: e.target.value } : p)}
              rows={8}
              placeholder="Você é um assistente da Clínica Exemplo. Responda de forma cordial e profissional em português. Foque em agendar consultas e responder dúvidas sobre os serviços oferecidos."
            />
          </div>

          <Button onClick={save} disabled={saving} className="w-full">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Save className="mr-2 h-4 w-4" />
            Salvar Configurações
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
