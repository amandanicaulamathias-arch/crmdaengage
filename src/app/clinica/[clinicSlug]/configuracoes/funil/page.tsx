import { FunnelSettings } from "@/components/settings/FunnelSettings";

export default function FunnelSettingsPage({ params }: { params: { clinicSlug: string } }) {
  return <FunnelSettings clinicSlug={params.clinicSlug} />;
}
