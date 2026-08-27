"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Box, Layers, LogOut, Terminal, Activity, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

import ThemeToggle from "@/components/ThemeToggle";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data.user);
      })
      .catch(() => {
        // Not logged in or on auth page
      });
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      localStorage.removeItem("shipr_token");
      router.push("/auth");
    } catch {
      localStorage.removeItem("shipr_token");
      router.push("/auth");
    }
  };

  if (pathname.startsWith("/auth")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Box className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-foreground flex items-center gap-1.5">
                Shipr <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-blue-500 dark:text-blue-400 border border-blue-500/30">PaaS</span>
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link
              href="/dashboard"
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                pathname === "/dashboard"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              <Layers className="h-4 w-4 text-blue-500" />
              Workspaces & Projects
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
            Control Plane Healthy
          </div>

          {/* Theme Toggle (Light / Full Dark OLED) */}
          <ThemeToggle />

          {user && (
            <div className="flex items-center gap-3 pl-2 border-l border-border">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-sm font-medium text-foreground leading-tight">{user.name || "Developer"}</span>
                <span className="text-xs text-muted-foreground">{user.email}</span>
              </div>
              <button
                onClick={handleLogout}
                title="Déconnexion"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-500 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
