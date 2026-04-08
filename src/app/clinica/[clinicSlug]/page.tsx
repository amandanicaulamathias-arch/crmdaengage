import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Calendar, Users, TrendingUp } from "lucide-react";
import Link from "next/link";

export default async function ClinicDashboard({
  params,
}: {
  params: { clinicSlug: string };
}) {
  const session = await getServerSession(authOptions);
  const clinic = await prisma.clinic.findUnique({ where: { slug: params.clinicSlug } });
  if (!clinic) return null;

  const [openConversations, todayAppointments, totalPatients, totalContacts] =
    await Promise.all([
      prisma.conversation.count({ where: { clinicId: clinic.id, status: "OPEN" } }),
      prisma.appointment.count({
        where: {
          clinicId: clinic.id,
          startAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lte: new Date(new Date().setHours(23, 59, 59, 999)),
          },
        },
      }),
      prisma.patient.count({ where: { clinicId: clinic.id } }),
      prisma.contact.count({ where: { clinicId: clinic.id } }),
    ]);

  const stats = [
    {
      label: "Conversas abertas",
      value: openConversations,
      icon: MessageSquare,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
      href: `./inbox`,
    },
    {
      label: "Consultas hoje",
      value: todayAppointments,
      icon: Calendar,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      href: `./agenda`,
    },
    {
      label: "Pacientes",
      value: totalPatients,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
      href: `./pacientes`,
    },
    {
      label: "Contatos WhatsApp",
      value: totalContacts,
      icon: TrendingUp,
      color: "text-amber-600",
      bg: "bg-amber-50",
      href: `./crm`,
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Olá, {session?.user.name?.split(" ")[0]}!
        </h1>
        <p className="text-slate-500 text-sm mt-1">Bem-vindo ao painel da {clinic.name}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  {stat.label}
                </CardTitle>
                <div className={`p-2 rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
