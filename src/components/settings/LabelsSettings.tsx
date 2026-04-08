"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tag, Plus, Trash2, Loader2 } from "lucide-react";

interface Label {
  id: string;
  name: string;
  color: string;
}

const PRESET_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f59e0b", "#10b981", "#3b82f6", "#64748b",
];

export function LabelsSettings({ clinicSlug }: { clinicSlug: string }) {
  const [labels, setLabels] = useState<Label[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#6366f1");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    axios.get(`/api/v1/${clinicSlug}/labels`)
      .then((r) => setLabels(r.data))
      .catch(() => toast.error("Erro ao carregar etiquetas"))
      .finally(() => setLoading(false));
  }, [clinicSlug]);

  async function addLabel() {
    if (!newName.trim()) { toast.error("Nome obrigatório"); return; }
    setAdding(true);
    try {
      const { data } = await axios.post(`/api/v1/${clinicSlug}/labels`, {
        name: newName,
        color: newColor,
      });
      setLabels((p) => [...p, data]);
      setNewName("");
      toast.success("Etiqueta criada!");
    } catch (err: any) {
      toast.error(getErrorMessage(err.response?.data?.error, "Erro ao criar etiqueta"));
    } finally {
      setAdding(false);
    }
  }

  async function deleteLabel(id: string) {
    try {
      await axios.delete(`/api/v1/${clinicSlug}/labels/${id}`);
      setLabels((p) => p.filter((l) => l.id !== id));
      toast.success("Etiqueta removida");
    } catch {
      toast.error("Erro ao remover etiqueta");
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Tag className="h-4 w-4 text-indigo-600" /> Etiquetas do WhatsApp
        </h2>
        <p className="text-sm text-slate-500 mt-1">Organize contatos com etiquetas coloridas</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {labels.map((label) => (
          <div
            key={label.id}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-white text-sm font-medium shadow-sm"
            style={{ backgroundColor: label.color }}
          >
            {label.name}
            <button
              onClick={() => deleteLabel(label.id)}
              className="hover:opacity-70 transition-opacity ml-1"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
        {labels.length === 0 && (
          <p className="text-sm text-slate-400">Nenhuma etiqueta criada</p>
        )}
      </div>

      <Card>
        <CardContent className="py-4 space-y-3">
          <p className="text-sm font-medium">Nova Etiqueta</p>
          <div className="flex gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome da etiqueta"
              onKeyDown={(e) => e.key === "Enter" && addLabel()}
            />
            <Button onClick={addLabel} disabled={adding} size="sm">
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </Button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setNewColor(c)}
                className="w-6 h-6 rounded-full hover:scale-110 transition-transform"
                style={{ backgroundColor: c, outline: newColor === c ? `2px solid ${c}` : "none", outlineOffset: "2px" }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full" style={{ backgroundColor: newColor }} />
            <span
              className="px-3 py-1 rounded-full text-white text-sm font-medium"
              style={{ backgroundColor: newColor }}
            >
              {newName || "Prévia"}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
