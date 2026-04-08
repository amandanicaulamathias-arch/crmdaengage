import { UsersSettings } from "@/components/settings/UsersSettings";

export default function UsersSettingsPage({ params }: { params: { clinicSlug: string } }) {
  return <UsersSettings clinicSlug={params.clinicSlug} />;
}
