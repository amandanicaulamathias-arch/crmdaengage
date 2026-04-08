"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import axios from "axios";
import { getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, Plus, Users, MessageSquare, Wifi, WifiOff, Loader2, ArrowRight } from "lucide-react";

interface Clinic {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  phone: string | null;
  plan: string;
  isActive: boolean;
  createdAt: string;
  _count: { users: number; patients: number; conversations: number };
  evolutionConfig: { isConnected: boolean; phoneNumber: string | null } | null;
}

export function ClinicsAdminPage({ initialClinics }: { initialClinics: Clinic[] }) {
  const router = useRouter();
  const [clinics, setClinics] = useState(initialClinics);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    email: "",
    phone: "",
    plan: "FREE",
    adminName: "",
    adminEmail: "",
    adminPassword: "",
  });

  function handleNameChange(name: string) {
    const slug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    setForm((p) => ({ ...p, name, slug }));
  }

  async function handleCreate() {
    setLoading(true);
    try {
      const { data } = await axios.post("/api/super-admin/clinics", form);
      setClinics((p) => [{ ...data, _count: { users: 1, patients: 0, conversations: 0 }, evolutionConfig: null }, ...p]);
      setOpen(false);
      setForm({ name: "", slug: "", email: "", phone: "", plan: "FREE", adminName: "", adminEmail: "", adminPassword: "" });
      toast.success("Clínica criada com sucesso!");
    } catch (err: any) {
      toast.error(getErrorMessage(err.response?.data?.error, "Erro ao criar clínica"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(clinic: Clinic) {
    try {
      await axios.patch(`/api/super-admin/clinics/${clinic.id}`, {
        isActive: !clinic.isActive,
      });
      setClinics((p) =>
        p.map((c) => (c.id === clinic.id ? { ...c, isActive: !c.isActive } : c))
      );
      toast.success(clinic.isActive ? "Clínica desativada" : "Clínica ativada");
    } catch {
      toast.error("Erro ao atualizar clínica");
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clínicas</h1>
          <p className="text-slate-500 text-sm mt-1">{clinics.length} clínica(s) cadastrada(s)</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nova Clínica
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Cadastrar Nova Clínica</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 space-y-1">
                  <Label>Nome da Clínica *</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Clínica Exemplo"
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label>Slug (URL) *</Label>
                  <Input
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="clinica-exemplo"
                  />
                  <p className="text-xs text-slate-400">
                    Acesso: /clinica/{form.slug || "slug"}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="contato@clinica.com"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Telefone</Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label>Plano</Label>
                  <Select
                    value={form.plan}
                    onValueChange={(v) => setForm((p) => ({ ...p, plan: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FREE">Gratuito</SelectItem>
                      <SelectItem value="BASIC">Básico</SelectItem>
                      <SelectItem value="PREMIUM">Premium</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-medium text-slate-700">Administrador da Clínica</p>
                <div className="space-y-1">
                  <Label>Nome do Admin *</Label>
                  <Input
                    value={form.adminName}
                    onChange={(e) => setForm((p) => ({ ...p, adminName: e.target.value }))}
                    placeholder="Dr. João Silva"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Email do Admin *</Label>
                  <Input
                    type="email"
                    value={form.adminEmail}
                    onChange={(e) => setForm((p) => ({ ...p, adminEmail: e.target.value }))}
                    placeholder="admin@clinica.com"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Senha Inicial *</Label>
                  <Input
                    type="password"
                    value={form.adminPassword}
                    onChange={(e) => setForm((p) => ({ ...p, adminPassword: e.target.value }))}
                    placeholder="mínimo 6 caracteres"
                  />
                </div>
              </div>

              <Button onClick={handleCreate} disabled={loading} className="w-full">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Criar Clínica
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {clinics.map((clinic) => (
          <Card key={clinic.id} className={`p-4 ${!clinic.isActive ? "opacity-60" : ""}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-indigo-50 rounded-lg">
                  <Building2 className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900">{clinic.name}</p>
                    <Badge variant={clinic.isActive ? "default" : "secondary"}>
                      {clinic.isActive ? "Ativa" : "Inativa"}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {clinic.plan}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">
                    /{clinic.slug} · {clinic.email ?? "sem email"}
                  </p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" /> {clinic._count.users} usuário(s)
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" /> {clinic._count.conversations} conv.
                    </span>
                    {clinic.evolutionConfig ? (
                      <span className="flex items-center gap-1">
                        {clinic.evolutionConfig.isConnected ? (
                          <>
                            <Wifi className="h-3 w-3 text-emerald-500" />
                            <span className="text-emerald-600">
                              {clinic.evolutionConfig.phoneNumber ?? "Conectado"}
                            </span>
                          </>
                        ) : (
                          <>
                            <WifiOff className="h-3 w-3 text-amber-500" />
                            <span className="text-amber-600">WhatsApp desconectado</span>
                          </>
                        )}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-400">
                        <WifiOff className="h-3 w-3" /> WhatsApp não configurado
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push(`/clinica/${clinic.slug}`)}
                >
                  Acessar
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={clinic.isActive ? "destructive" : "outline"}
                  onClick={() => toggleActive(clinic)}
                >
                  {clinic.isActive ? "Desativar" : "Ativar"}
                </Button>
              </div>
            </div>
          </Card>
        ))}

        {clinics.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <Building2 className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p>Nenhuma clínica cadastrada</p>
            <p className="text-sm mt-1">Clique em "Nova Clínica" para começar</p>
          </div>
        )}
      </div>
    </div>
  );
}
