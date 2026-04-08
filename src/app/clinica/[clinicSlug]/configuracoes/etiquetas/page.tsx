import { LabelsSettings } from "@/components/settings/LabelsSettings";

export default function LabelsSettingsPage({ params }: { params: { clinicSlug: string } }) {
  return <LabelsSettings clinicSlug={params.clinicSlug} />;
}
