import { AISettings } from "@/components/settings/AISettings";

export default function AISettingsPage({ params }: { params: { clinicSlug: string } }) {
  return <AISettings clinicSlug={params.clinicSlug} />;
}
