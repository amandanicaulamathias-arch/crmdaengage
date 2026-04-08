import { KanbanBoard } from "@/components/crm/KanbanBoard";

export default function CRMPage({ params }: { params: { clinicSlug: string } }) {
  return <KanbanBoard clinicSlug={params.clinicSlug} />;
}
