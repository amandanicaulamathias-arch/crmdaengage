"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Plus, Calendar, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Appointment {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  status: string;
  color: string | null;
  patient: { id: string; name: string } | null;
  doctor: { id: string; name: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: "bg-indigo-500",
  CONFIRMED: "bg-emerald-500",
  CANCELLED: "bg-red-400",
  COMPLETED: "bg-slate-400",
  NO_SHOW: "bg-amber-400",
};

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Agendado",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
  COMPLETED: "Realizado",
  NO_SHOW: "Não compareceu",
};

export function AgendaView({ clinicSlug }: { clinicSlug: string }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<{ id: string; name: string }[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    patientId: "",
    doctorId: "",
    startAt: "",
    endAt: "",
    status: "SCHEDULED",
  });

  useEffect(() => {
    loadAppointments();
  }, [currentDate]);

  useEffect(() => {
    Promise.all([
      axios.get(`/api/v1/${clinicSlug}/patients?search=`).then((r) => setPatients(r.data)),
      axios.get(`/api/v1/${clinicSlug}/users`).then((r) => setUsers(r.data)),
    ]).catch(() => {});
  }, [clinicSlug]);

  async function loadAppointments() {
    setLoading(true);
    try {
      const start = startOfMonth(currentDate).toISOString();
      const end = endOfMonth(currentDate).toISOString();
      const { data } = await axios.get(
        `/api/v1/${clinicSlug}/appointments?start=${start}&end=${end}`
      );
      setAppointments(data);
    } catch {
      toast.error("Erro ao carregar agenda");
    } finally {
      setLoading(false);
    }
  }

  async function createAppointment() {
    if (!form.title || !form.startAt || !form.endAt) {
      toast.error("Preencha título, início e fim");
      return;
    }
    setSaving(true);
    try {
      const { data } = await axios.post(`/api/v1/${clinicSlug}/appointments`, {
        ...form,
        patientId: form.patientId || undefined,
        doctorId: form.doctorId || undefined,
      });
      setAppointments((p) => [...p, data]);
      setOpen(false);
      setForm({ title: "", description: "", patientId: "", doctorId: "", startAt: "", endAt: "", status: "SCHEDULED" });
      toast.success("Consulta agendada!");
    } catch {
      toast.error("Erro ao agendar consulta");
    } finally {
      setSaving(false);
    }
  }

  const days = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  function appointmentsForDay(day: Date) {
    return appointments.filter((a) => isSameDay(new Date(a.startAt), day));
  }

  function openNewAppointment(day: Date) {
    const dateStr = format(day, "yyyy-MM-dd");
    setForm((p) => ({
      ...p,
      startAt: `${dateStr}T09:00`,
      endAt: `${dateStr}T10:00`,
    }));
    setSelectedDate(day);
    setOpen(true);
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b bg-white shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Calendar className="h-5 w-5 text-indigo-600" />
          <h1 className="text-xl font-bold text-slate-900">
            {format(currentDate, "MMMM yyyy", { locale: ptBR })}
          </h1>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1" /> Nova Consulta
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Agendar Consulta</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label>Título *</Label>
                <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="Consulta de rotina" />
              </div>
              <div className="space-y-1">
                <Label>Paciente</Label>
                <Select value={form.patientId} onValueChange={(v) => setForm((p) => ({ ...p, patientId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    {patients.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Médico/Profissional</Label>
                <Select value={form.doctorId} onValueChange={(v) => setForm((p) => ({ ...p, doctorId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Início *</Label>
                  <Input type="datetime-local" value={form.startAt} onChange={(e) => setForm((p) => ({ ...p, startAt: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label>Fim *</Label>
                  <Input type="datetime-local" value={form.endAt} onChange={(e) => setForm((p) => ({ ...p, endAt: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_LABELS).map(([val, label]) => (
                      <SelectItem key={val} value={val}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={createAppointment} disabled={saving} className="w-full">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Agendar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-4">
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
              <div key={d} className="text-xs font-medium text-slate-500 py-1">{d}</div>
            ))}
          </div>

          {/* Pad beginning */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: days[0].getDay() }).map((_, i) => (
              <div key={`pad-${i}`} className="min-h-[100px]" />
            ))}
            {days.map((day) => {
              const dayAppts = appointmentsForDay(day);
              const isToday = isSameDay(day, new Date());
              return (
                <div
                  key={day.toISOString()}
                  onClick={() => openNewAppointment(day)}
                  className={cn(
                    "min-h-[100px] rounded-lg border p-1.5 cursor-pointer hover:bg-slate-50 transition-colors",
                    isToday && "border-indigo-400 bg-indigo-50/50"
                  )}
                >
                  <p className={cn(
                    "text-xs font-medium mb-1",
                    isToday ? "text-indigo-600 font-bold" : "text-slate-600"
                  )}>
                    {format(day, "d")}
                  </p>
                  <div className="space-y-0.5">
                    {dayAppts.slice(0, 3).map((appt) => (
                      <div
                        key={appt.id}
                        className={cn(
                          "text-[10px] font-medium text-white rounded px-1 py-0.5 truncate",
                          STATUS_COLORS[appt.status] ?? "bg-slate-400"
                        )}
                        title={appt.title}
                      >
                        {format(new Date(appt.startAt), "HH:mm")} {appt.title}
                      </div>
                    ))}
                    {dayAppts.length > 3 && (
                      <p className="text-[10px] text-slate-400 pl-1">+{dayAppts.length - 3} mais</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
