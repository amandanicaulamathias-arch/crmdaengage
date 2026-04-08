"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { KanbanSquare, Plus, Trash2, Loader2, GripVertical } from "lucide-react";

interface Stage {
  id: string;
  name: string;
  color: string;
  position: number;
  _count?: { conversations: number };
}

const PRESET_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f59e0b", "#10b981", "#3b82f6", "#64748b",
];

export function FunnelSettings({ clinicSlug }: { clinicSlug: string }) {
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#6366f1");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    axios.get(`/api/v1/${clinicSlug}/funnel/stages`)
      .then((r) => setStages(r.data))
      .catch(() => toast.error("Erro ao carregar etapas"))
      .finally(() => setLoading(false));
  }, [clinicSlug]);

  async function addStage() {
    if (!newName.trim()) { toast.error("Nome obrigatório"); return; }
    setAdding(true);
    try {
      const { data } = await axios.post(`/api/v1/${clinicSlug}/funnel/stages`, {
        name: newName,
        color: newColor,
      });
      setStages((p) => [...p, { ...data, _count: { conversations: 0 } }]);
      setNewName("");
      toast.success("Etapa adicionada!");
    } catch {
      toast.error("Erro ao adicionar etapa");
    } finally {
      setAdding(false);
    }
  }

  async function deleteStage(stage: Stage) {
    if ((stage._count?.conversations ?? 0) > 0) {
      if (!confirm(`Esta etapa tem ${stage._count?.conversations} conversa(s). Elas serão movidas para "Sem Etapa". Continuar?`)) return;
    }
    try {
      await axios.delete(`/api/v1/${clinicSlug}/funnel/stages/${stage.id}`);
      setStages((p) => p.filter((s) => s.id !== stage.id));
      toast.success("Etapa removida");
    } catch {
      toast.error("Erro ao remover etapa");
    }
  }

  async function updateStage(id: string, updates: Partial<Stage>) {
    try {
      await axios.patch(`/api/v1/${clinicSlug}/funnel/stages/${id}`, updates);
      setStages((p) => p.map((s) => s.id === id ? { ...s, ...updates } : s));
    } catch {
      toast.error("Erro ao atualizar etapa");
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="space-y-1">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <KanbanSquare className="h-4 w-4 text-indigo-600" /> Etapas do Funil CRM
        </h2>
        <p className="text-sm text-slate-500">Configure as etapas do seu funil de vendas</p>
      </div>

      <div className="space-y-2">
        {stages.map((stage) => (
          <Card key={stage.id}>
            <CardContent className="flex items-center gap-3 py-3">
              <GripVertical className="h-4 w-4 text-slate-300 shrink-0" />
              <div
                className="w-4 h-4 rounded-full shrink-0 border border-white shadow"
                style={{ backgroundColor: stage.color }}
              />
              <input
                className="flex-1 text-sm font-medium bg-transparent border-none outline-none focus:ring-0"
                value={stage.name}
                onChange={(e) => setStages((p) => p.map((s) => s.id === stage.id ? { ...s, name: e.target.value } : s))}
                onBlur={() => updateStage(stage.id, { name: stage.name })}
              />
              <span className="text-xs text-slate-400 shrink-0">
                {stage._count?.conversations ?? 0} conv.
              </span>
              <div className="flex gap-1">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => updateStage(stage.id, { color: c })}
                    className="w-4 h-4 rounded-full hover:scale-110 transition-transform"
                    style={{ backgroundColor: c, outline: stage.color === c ? `2px solid ${c}` : "none", outlineOffset: "1px" }}
                  />
                ))}
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteStage(stage)}
                className="h-7 w-7 p-0 text-slate-400 hover:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add new stage */}
      <Card>
        <CardContent className="py-3 space-y-3">
          <p className="text-sm font-medium">Nova Etapa</p>
          <div className="flex gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome da etapa"
              onKeyDown={(e) => e.key === "Enter" && addStage()}
            />
            <Button onClick={addStage} disabled={adding} size="sm">
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </Button>
          </div>
          <div className="flex gap-1 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setNewColor(c)}
                className="w-5 h-5 rounded-full hover:scale-110 transition-transform"
                style={{ backgroundColor: c, outline: newColor === c ? `2px solid ${c}` : "none", outlineOffset: "2px" }}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
