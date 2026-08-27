"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Boxes,
  Plus,
  GitBranch,
  Globe,
  Cpu,
  HardDrive,
  Clock,
  ArrowLeft,
  Terminal,
  ExternalLink,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { Application, Project } from "@/types";

export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;

  const { data, isLoading } = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const res = await api.get(`/projects/${projectId}`);
      return res.data;
    },
    enabled: !!projectId,
  });

  const project: Project | undefined = data?.project;
  const applications: Application[] = data?.applications || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "running":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
            Running
          </span>
        );
      case "building":
      case "cloning":
      case "deploying":
      case "queued":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-blue-400 animate-spin"></span>
            {status.toUpperCase()}
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
            Idle
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-6">
          <Link href="/dashboard" className="hover:text-foreground flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Workspaces
          </Link>
          <span>/</span>
          <span className="text-foreground font-semibold">{project?.name || "Project"}</span>
        </div>

        {/* Project Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border mb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
                <Boxes className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">{project?.name}</h1>
                <p className="text-xs text-muted-foreground font-mono">{project?.slug}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/projects/${projectId}/new-app`}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Application
            </Link>
          </div>
        </div>

        {/* Applications List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">Applications</h3>
            <span className="text-xs text-muted-foreground">{applications.length} service(s)</span>
          </div>

          {isLoading ? (
            <div className="py-16 text-center text-muted-foreground">Loading applications...</div>
          ) : applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/40 p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-4">
                <Terminal className="h-6 w-6" />
              </div>
              <h4 className="text-base font-semibold text-foreground">No applications deployed yet</h4>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-5">
                Deploy your first backend API, Next.js frontend or database container from any Git repository.
              </p>
              <Link
                href={`/projects/${projectId}/new-app`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors cursor-pointer shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Deploy First Application
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {applications.map((app) => (
                <Link
                  key={app.id}
                  href={`/apps/${app.id}`}
                  className="group relative rounded-2xl border border-border bg-card p-5 hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-base font-bold text-foreground group-hover:text-primary transition-colors truncate pr-2">
                        {app.name}
                      </h4>
                      {getStatusBadge(app.status || "idle")}
                    </div>

                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2 truncate">
                        <GitBranch className="h-3.5 w-3.5 text-blue-500" />
                        <span className="truncate">{app.git_repository_url}</span>
                        <span className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded text-foreground">
                          {app.git_branch}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="font-mono text-[11px] text-foreground/90 truncate">
                          {app.name.toLowerCase()}.shipr.local
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                        {app.cpu_limit || "0.5"} vCPU
                      </span>
                      <span className="flex items-center gap-1">
                        <HardDrive className="h-3.5 w-3.5 text-muted-foreground" />
                        {app.memory_limit_mb || 512}MB
                      </span>
                    </div>

                    <span className="text-blue-500 group-hover:underline text-[11px] font-medium flex items-center gap-1">
                      Dashboard <ExternalLink className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
