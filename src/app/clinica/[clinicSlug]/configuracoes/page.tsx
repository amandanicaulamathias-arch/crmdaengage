import { redirect } from "next/navigation";

export default function SettingsPage({ params }: { params: { clinicSlug: string } }) {
  redirect(`/clinica/${params.clinicSlug}/configuracoes/whatsapp`);
}
