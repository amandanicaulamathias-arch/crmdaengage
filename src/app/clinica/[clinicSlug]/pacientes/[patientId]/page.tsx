import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { PatientDetail } from "@/components/patients/PatientDetail";

export default async function PatientDetailPage({
  params,
}: {
  params: { clinicSlug: string; patientId: string };
}) {
  const clinic = await prisma.clinic.findUnique({ where: { slug: params.clinicSlug } });
  if (!clinic) notFound();

  const patient = await prisma.patient.findFirst({
    where: { id: params.patientId, clinicId: clinic.id },
    include: {
      contact: true,
      records: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { name: true } } },
      },
      appointments: {
        orderBy: { startAt: "desc" },
        take: 10,
        include: { doctor: { select: { name: true } } },
      },
    },
  });

  if (!patient) notFound();

  return <PatientDetail patient={patient as any} clinicSlug={params.clinicSlug} />;
}
