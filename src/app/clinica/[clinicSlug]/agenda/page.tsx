import { AgendaView } from "@/components/agenda/AgendaView";

export default function AgendaPage({ params }: { params: { clinicSlug: string } }) {
  return <AgendaView clinicSlug={params.clinicSlug} />;
}
