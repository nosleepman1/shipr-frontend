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
  Activity,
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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Running
          </span>
        );
      case "building":
      case "cloning":
      case "deploying":
      case "queued":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-spin"></span>
            {status.toUpperCase()}
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-red-400"></span>
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">
            Idle
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Project /</span>
                <h2 className="text-xl font-bold text-white">{project?.name || "Loading..."}</h2>
              </div>
              <p className="text-xs text-slate-500 font-mono">{project?.slug}</p>
            </div>
          </div>

          <Link
            href={`/projects/${projectId}/new-app`}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-all"
          >
            <Plus className="h-4 w-4" />
            Deploy New Application
          </Link>
        </div>

        {/* Applications List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Deployed Applications ({applications.length})
            </h3>
          </div>

          {isLoading ? (
            <div className="text-center py-16 text-slate-500">Loading applications...</div>
          ) : applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-xl bg-slate-900 flex items-center justify-center text-slate-500 mb-4">
                <Boxes className="h-6 w-6" />
              </div>
              <h4 className="text-base font-semibold text-slate-300 mb-1">No applications deployed yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mb-5">
                Shipr supports Laravel, Spring Boot, NestJS, React, Python, or raw Dockerfiles with Nixpacks zero-config build.
              </p>
              <Link
                href={`/projects/${projectId}/new-app`}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Deploy your first app
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {applications.map((app) => (
                <div
                  key={app.id}
                  onClick={() => router.push(`/apps/${app.id}`)}
                  className="cursor-pointer group rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900/90 hover:border-slate-700 p-5 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <Boxes className="h-5 w-5" />
                      </div>
                      {getStatusBadge(app.status)}
                    </div>

                    <h4 className="text-base font-bold text-slate-200 group-hover:text-white transition-colors">
                      {app.name}
                    </h4>

                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-2">
                      <GitBranch className="h-3.5 w-3.5 text-slate-500" />
                      <span className="font-mono text-[11px] truncate max-w-[200px]">{app.git_branch}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase font-mono text-slate-400">
                        {app.build_pack}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Cpu className="h-3 w-3 text-slate-500" /> {app.cpu_limit || 0.5} CPU
                      </span>
                      <span className="flex items-center gap-1">
                        <HardDrive className="h-3 w-3 text-slate-500" /> {app.memory_limit_mb || 512} MB
                      </span>
                    </div>

                    <span className="text-blue-400 group-hover:underline text-[11px] font-medium">
                      Overview &rarr;
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
