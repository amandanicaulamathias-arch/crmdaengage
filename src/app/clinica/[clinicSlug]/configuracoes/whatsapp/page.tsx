import { WhatsAppSettings } from "@/components/settings/WhatsAppSettings";

export default function WhatsAppSettingsPage({ params }: { params: { clinicSlug: string } }) {
  return <WhatsAppSettings clinicSlug={params.clinicSlug} />;
}
