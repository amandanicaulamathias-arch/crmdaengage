"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  MessageSquare,
  KanbanSquare,
  Calendar,
  Users,
  Settings,
  LogOut,
  ChevronDown,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface SidebarProps {
  clinicSlug: string;
  clinicName: string;
}

export function Sidebar({ clinicSlug, clinicName }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();

  const base = `/clinica/${clinicSlug}`;
  const navItems: NavItem[] = [
    { label: "Inbox", href: `${base}/inbox`, icon: MessageSquare },
    { label: "CRM", href: `${base}/crm`, icon: KanbanSquare },
    { label: "Agenda", href: `${base}/agenda`, icon: Calendar },
    { label: "Pacientes", href: `${base}/pacientes`, icon: Users },
    { label: "Configurações", href: `${base}/configuracoes`, icon: Settings },
  ];

  const initials = session?.user.name
    ?.split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <aside className="flex h-screen w-60 flex-col border-r bg-slate-900 text-white">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-slate-700">
        <MessageSquare className="h-6 w-6 text-indigo-400 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{clinicName}</p>
          <p className="text-xs text-slate-400">CRM Engage</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-1">
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User menu */}
      <div className="border-t border-slate-700 p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-800 transition-colors">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarFallback className="bg-indigo-600 text-white text-xs">
                  {initials ?? <User className="h-3 w-3" />}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left min-w-0">
                <p className="text-xs font-medium truncate">{session?.user.name}</p>
                <p className="text-xs text-slate-400 truncate">{session?.user.email}</p>
              </div>
              <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-48">
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-red-600"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
