import { PatientsView } from "@/components/patients/PatientsView";

export default function PatientsPage({ params }: { params: { clinicSlug: string } }) {
  return <PatientsView clinicSlug={params.clinicSlug} />;
}
