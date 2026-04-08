"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Wifi, Bot, KanbanSquare, Tag, Users, Settings } from "lucide-react";

const settingsTabs = [
  { label: "WhatsApp", href: "whatsapp", icon: Wifi },
  { label: "Inteligência Artificial", href: "ia", icon: Bot },
  { label: "Funil CRM", href: "funil", icon: KanbanSquare },
  { label: "Etiquetas", href: "etiquetas", icon: Tag },
  { label: "Usuários", href: "usuarios", icon: Users },
];

export default function SettingsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { clinicSlug: string };
}) {
  const pathname = usePathname();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="h-5 w-5 text-indigo-600" />
        <h1 className="text-2xl font-bold text-slate-900">Configurações</h1>
      </div>

      <div className="flex gap-1 border-b overflow-x-auto">
        {settingsTabs.map((tab) => {
          const href = `/clinica/${params.clinicSlug}/configuracoes/${tab.href}`;
          const active = pathname === href;
          return (
            <Link
              key={tab.href}
              href={href}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                active
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </Link>
          );
        })}
      </div>

      <div>{children}</div>
    </div>
  );
}
