"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Loader2, CheckCircle, XCircle } from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  CLINIC_ADMIN: "Admin",
  DOCTOR: "Médico/Profissional",
  ATTENDANT: "Atendente",
};

const ROLE_COLORS: Record<string, string> = {
  CLINIC_ADMIN: "bg-indigo-100 text-indigo-700",
  DOCTOR: "bg-emerald-100 text-emerald-700",
  ATTENDANT: "bg-slate-100 text-slate-700",
};

export function UsersSettings({ clinicSlug }: { clinicSlug: string }) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "ATTENDANT" });

  useEffect(() => {
    axios.get(`/api/v1/${clinicSlug}/users`)
      .then((r) => setUsers(r.data))
      .catch(() => toast.error("Erro ao carregar usuários"))
      .finally(() => setLoading(false));
  }, [clinicSlug]);

  async function createUser() {
    if (!form.name || !form.email || !form.password) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setSaving(true);
    try {
      const { data } = await axios.post(`/api/v1/${clinicSlug}/users`, form);
      setUsers((p) => [...p, data]);
      setOpen(false);
      setForm({ name: "", email: "", password: "", role: "ATTENDANT" });
      toast.success("Usuário criado!");
    } catch (err: any) {
      toast.error(getErrorMessage(err.response?.data?.error, "Erro ao criar usuário"));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(user: User) {
    try {
      await axios.patch(`/api/v1/${clinicSlug}/users/${user.id}`, {
        isActive: !user.isActive,
      });
      setUsers((p) => p.map((u) => u.id === user.id ? { ...u, isActive: !u.isActive } : u));
    } catch {
      toast.error("Erro ao atualizar usuário");
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600" /> Usuários da Clínica
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">{users.length} usuário(s)</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Novo Usuário</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Criar Usuário</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label>Nome *</Label>
                <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Nome completo" />
              </div>
              <div className="space-y-1">
                <Label>Email *</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="usuario@clinica.com" />
              </div>
              <div className="space-y-1">
                <Label>Senha *</Label>
                <Input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} placeholder="mínimo 6 caracteres" />
              </div>
              <div className="space-y-1">
                <Label>Perfil</Label>
                <Select value={form.role} onValueChange={(v) => setForm((p) => ({ ...p, role: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLINIC_ADMIN">Admin da Clínica</SelectItem>
                    <SelectItem value="DOCTOR">Médico/Profissional</SelectItem>
                    <SelectItem value="ATTENDANT">Atendente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={createUser} disabled={saving} className="w-full">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Criar Usuário
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {users.map((user) => (
          <Card key={user.id} className={`p-4 ${!user.isActive ? "opacity-60" : ""}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm text-slate-900">{user.name}</p>
                  <Badge className={`text-xs ${ROLE_COLORS[user.role] ?? ""}`}>
                    {ROLE_LABELS[user.role] ?? user.role}
                  </Badge>
                  {!user.isActive && <Badge variant="secondary" className="text-xs">Inativo</Badge>}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => toggleActive(user)}
                className={user.isActive ? "text-red-500 hover:text-red-700" : "text-emerald-500 hover:text-emerald-700"}
              >
                {user.isActive ? (
                  <><XCircle className="h-4 w-4 mr-1" /> Desativar</>
                ) : (
                  <><CheckCircle className="h-4 w-4 mr-1" /> Ativar</>
                )}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
