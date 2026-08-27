"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Box, ArrowRight, ShieldCheck, Zap, Server, Globe } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("shipr_token");
    if (token) {
      router.push("/dashboard");
    }
  }, [router]);

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center selection:bg-blue-500 selection:text-white overflow-hidden transition-colors">
      {/* Top right theme toggle */}
      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      {/* Background glow effects */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-blue-600/10 dark:bg-blue-600/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-indigo-600/5 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative z-10 max-w-3xl flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-6 shadow-inner">
          <Zap className="h-3.5 w-3.5" /> Next-Gen Self-Hosted PaaS Engine
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-xl shadow-blue-500/25">
            <Box className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-foreground">
            Shipr
          </h1>
        </div>

        <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl leading-relaxed">
          The high-performance, developer-first PaaS. Build, containerize, and deploy applications with automatic SSL, zero-downtime traffic switching, and real-time streaming logs.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
          <Link
            href="/auth"
            className="flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-lg shadow-blue-600/25 hover:shadow-blue-500/35 transition-all transform hover:-translate-y-0.5 cursor-pointer"
          >
            Access Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="https://github.com/nosleepman1/shipr-backend"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-3.5 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer"
          >
            GitHub Repositories
          </a>
        </div>

        {/* Feature Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full text-left">
          <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-1">
              <Zap className="h-4 w-4 text-blue-500" />
              Nixpacks Zero-Config
            </div>
            <p className="text-xs text-muted-foreground">Auto-detects Node, Laravel, Spring Boot, Python and Go.</p>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-1">
              <Globe className="h-4 w-4 text-emerald-500" />
              Caddy On-Demand TLS
            </div>
            <p className="text-xs text-muted-foreground">Automatic wildcard and custom domains SSL certificates.</p>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-1">
              <ShieldCheck className="h-4 w-4 text-indigo-500" />
              AES-256 Vault
            </div>
            <p className="text-xs text-muted-foreground">Hardware-accelerated authenticated secret encryption.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
