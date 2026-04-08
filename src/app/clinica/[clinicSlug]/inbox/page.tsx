import { InboxView } from "@/components/inbox/InboxView";

export default function InboxPage({ params }: { params: { clinicSlug: string } }) {
  return <InboxView clinicSlug={params.clinicSlug} />;
}
