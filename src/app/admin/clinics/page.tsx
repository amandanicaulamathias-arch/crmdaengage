import { prisma } from "@/lib/prisma";
import { ClinicsAdminPage } from "@/components/admin/ClinicsPage";

export default async function AdminClinicsPage() {
  const clinics = await prisma.clinic.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { users: true, patients: true, conversations: true } },
      evolutionConfig: { select: { isConnected: true, phoneNumber: true } },
    },
  });

  return <ClinicsAdminPage initialClinics={clinics} />;
}
