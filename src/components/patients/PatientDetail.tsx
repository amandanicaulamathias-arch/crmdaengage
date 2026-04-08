"use client";

import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, Phone, Mail, Calendar, FileText, Plus, Loader2, User } from "lucide-react";

interface MedicalRecord {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author: { name: string };
}

interface Appointment {
  id: string;
  title: string;
  startAt: string;
  status: string;
  doctor: { name: string } | null;
}

interface Patient {
  id: string;
  name: string;
  cpf: string | null;
  phone: string | null;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  bloodType: string | null;
  allergies: string[];
  contact: { whatsappId: string; phone: string } | null;
  records: MedicalRecord[];
  appointments: Appointment[];
}

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: "bg-indigo-100 text-indigo-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
  COMPLETED: "bg-slate-100 text-slate-700",
  NO_SHOW: "bg-amber-100 text-amber-700",
};

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Agendado",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
  COMPLETED: "Realizado",
  NO_SHOW: "Não compareceu",
};

export function PatientDetail({
  patient: initialPatient,
  clinicSlug,
}: {
  patient: Patient;
  clinicSlug: string;
}) {
  const [patient, setPatient] = useState(initialPatient);
  const [newRecordTitle, setNewRecordTitle] = useState("");
  const [newRecordContent, setNewRecordContent] = useState("");
  const [savingRecord, setSavingRecord] = useState(false);
  const [showNewRecord, setShowNewRecord] = useState(false);

  async function addRecord() {
    if (!newRecordTitle || !newRecordContent) {
      toast.error("Preencha título e conteúdo do prontuário");
      return;
    }
    setSavingRecord(true);
    try {
      const { data } = await axios.post(
        `/api/v1/${clinicSlug}/patients/${patient.id}/records`,
        { title: newRecordTitle, content: newRecordContent }
      );
      setPatient((p) => ({ ...p, records: [data, ...p.records] }));
      setNewRecordTitle("");
      setNewRecordContent("");
      setShowNewRecord(false);
      toast.success("Prontuário adicionado!");
    } catch {
      toast.error("Erro ao salvar prontuário");
    } finally {
      setSavingRecord(false);
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/clinica/${clinicSlug}/pacientes`}
          className="text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{patient.name}</h1>
          <p className="text-slate-500 text-sm">
            {patient.dateOfBirth
              ? `Nascimento: ${format(new Date(patient.dateOfBirth), "dd/MM/yyyy", { locale: ptBR })}`
              : "Sem data de nascimento"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {patient.phone && (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Phone className="h-4 w-4 text-slate-400" />
            {patient.phone}
          </div>
        )}
        {patient.email && (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Mail className="h-4 w-4 text-slate-400" />
            {patient.email}
          </div>
        )}
        {patient.bloodType && (
          <Badge variant="outline">Tipo {patient.bloodType}</Badge>
        )}
        {patient.contact && (
          <Link
            href={`/clinica/${clinicSlug}/inbox`}
            className="flex items-center gap-1 text-sm text-indigo-600 hover:underline"
          >
            <Phone className="h-4 w-4" />
            Ver no WhatsApp
          </Link>
        )}
      </div>

      {patient.allergies.length > 0 && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm font-medium text-red-700">
            Alergias: {patient.allergies.join(", ")}
          </p>
        </div>
      )}

      <Tabs defaultValue="records">
        <TabsList>
          <TabsTrigger value="records">
            Prontuários ({patient.records.length})
          </TabsTrigger>
          <TabsTrigger value="appointments">
            Consultas ({patient.appointments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="records" className="space-y-4 mt-4">
          <Button size="sm" onClick={() => setShowNewRecord(!showNewRecord)}>
            <Plus className="h-4 w-4 mr-1" /> Novo Prontuário
          </Button>

          {showNewRecord && (
            <Card className="border-indigo-200">
              <CardContent className="pt-4 space-y-3">
                <div className="space-y-1">
                  <Label>Título</Label>
                  <Input
                    value={newRecordTitle}
                    onChange={(e) => setNewRecordTitle(e.target.value)}
                    placeholder="Ex: Consulta de retorno"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Conteúdo do Prontuário</Label>
                  <Textarea
                    value={newRecordContent}
                    onChange={(e) => setNewRecordContent(e.target.value)}
                    placeholder="Descreva a consulta, diagnóstico, prescrições..."
                    rows={6}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={addRecord} disabled={savingRecord} size="sm">
                    {savingRecord && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Salvar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowNewRecord(false)}>
                    Cancelar
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {patient.records.map((record) => (
            <Card key={record.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">{record.title}</CardTitle>
                  <div className="text-xs text-slate-400">
                    {format(new Date(record.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })} · {record.author.name}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{record.content}</p>
              </CardContent>
            </Card>
          ))}

          {patient.records.length === 0 && !showNewRecord && (
            <div className="text-center py-12 text-slate-400">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>Nenhum prontuário registrado</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="appointments" className="space-y-3 mt-4">
          {patient.appointments.map((appt) => (
            <Card key={appt.id}>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{appt.title}</p>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {format(new Date(appt.startAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      {appt.doctor && ` · ${appt.doctor.name}`}
                    </p>
                  </div>
                  <Badge className={STATUS_COLORS[appt.status] ?? ""}>
                    {STATUS_LABELS[appt.status] ?? appt.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}

          {patient.appointments.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Calendar className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>Nenhuma consulta registrada</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
