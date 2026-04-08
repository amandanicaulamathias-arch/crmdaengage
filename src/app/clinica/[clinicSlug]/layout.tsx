import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "@/components/layout/Sidebar";

export default async function ClinicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { clinicSlug: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const clinic = await prisma.clinic.findUnique({
    where: { slug: params.clinicSlug },
    select: { id: true, name: true, slug: true, isActive: true },
  });

  if (!clinic || !clinic.isActive) notFound();

  // Check access (super admin can see all)
  if (
    session.user.role !== "SUPER_ADMIN" &&
    session.user.clinicSlug !== params.clinicSlug
  ) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar clinicSlug={clinic.slug} clinicName={clinic.name} />
      <main className="flex-1 overflow-auto bg-slate-50">{children}</main>
    </div>
  );
}
