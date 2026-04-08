"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import Link from "next/link";
import { getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Search, Loader2, Phone, FileText, Calendar, ExternalLink } from "lucide-react";

interface Patient {
  id: string;
  name: string;
  cpf: string | null;
  phone: string | null;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  contact: { phone: string } | null;
  _count: { appointments: number; records: number };
}

const GENDER_LABELS: Record<string, string> = {
  MALE: "Masculino",
  FEMALE: "Feminino",
  OTHER: "Outro",
  PREFER_NOT_TO_SAY: "Prefiro não informar",
};

export function PatientsView({ clinicSlug }: { clinicSlug: string }) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    cpf: "",
    phone: "",
    email: "",
    dateOfBirth: "",
    gender: "",
    bloodType: "",
  });

  useEffect(() => {
    loadPatients();
  }, [search]);

  async function loadPatients() {
    setLoading(true);
    try {
      const { data } = await axios.get(
        `/api/v1/${clinicSlug}/patients?search=${encodeURIComponent(search)}`
      );
      setPatients(data);
    } catch {
      toast.error("Erro ao carregar pacientes");
    } finally {
      setLoading(false);
    }
  }

  async function createPatient() {
    if (!form.name) { toast.error("Nome é obrigatório"); return; }
    setSaving(true);
    try {
      const { data } = await axios.post(`/api/v1/${clinicSlug}/patients`, {
        ...form,
        gender: form.gender || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        cpf: form.cpf || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        bloodType: form.bloodType || undefined,
      });
      setPatients((p) => [{ ...data, _count: { appointments: 0, records: 0 }, contact: null }, ...p]);
      setOpen(false);
      setForm({ name: "", cpf: "", phone: "", email: "", dateOfBirth: "", gender: "", bloodType: "" });
      toast.success("Paciente cadastrado!");
    } catch (err: any) {
      toast.error(getErrorMessage(err.response?.data?.error, "Erro ao cadastrar"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-6 w-6 text-indigo-600" /> Pacientes
          </h1>
          <p className="text-slate-500 text-sm mt-1">{patients.length} paciente(s) cadastrado(s)</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-1" /> Novo Paciente</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Cadastrar Paciente</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label>Nome completo *</Label>
                <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="João da Silva" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>CPF</Label>
                  <Input value={form.cpf} onChange={(e) => setForm((p) => ({ ...p, cpf: e.target.value }))} placeholder="000.000.000-00" />
                </div>
                <div className="space-y-1">
                  <Label>Data de Nascimento</Label>
                  <Input type="date" value={form.dateOfBirth} onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label>Telefone</Label>
                  <Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="(11) 99999-9999" />
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="joao@email.com" />
                </div>
                <div className="space-y-1">
                  <Label>Gênero</Label>
                  <Select value={form.gender} onValueChange={(v) => setForm((p) => ({ ...p, gender: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(GENDER_LABELS).map(([val, label]) => (
                        <SelectItem key={val} value={val}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Tipo Sanguíneo</Label>
                  <Select value={form.bloodType} onValueChange={(v) => setForm((p) => ({ ...p, bloodType: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={createPatient} disabled={saving} className="w-full">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Cadastrar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Buscar por nome, CPF, telefone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="grid gap-3">
          {patients.map((patient) => (
            <Link key={patient.id} href={`/clinica/${clinicSlug}/pacientes/${patient.id}`}>
              <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">{patient.name}</p>
                      {patient.gender && (
                        <Badge variant="outline" className="text-xs">
                          {GENDER_LABELS[patient.gender] ?? patient.gender}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                      {patient.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {patient.phone}
                        </span>
                      )}
                      {patient.cpf && <span>CPF: {patient.cpf}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400 shrink-0">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {patient._count.appointments} consulta(s)
                    </span>
                    <span className="flex items-center gap-1">
                      <FileText className="h-3 w-3" /> {patient._count.records} prontuário(s)
                    </span>
                    <ExternalLink className="h-4 w-4 text-indigo-400" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
          {patients.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>Nenhum paciente encontrado</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
