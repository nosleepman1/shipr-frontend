"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Layers,
  FolderPlus,
  ArrowUpRight,
  Boxes,
  Plus,
  Server,
  Shield,
  Clock,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { Workspace, Project } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [showNewWorkspaceModal, setShowNewWorkspaceModal] = useState(false);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newProjectName, setNewProjectName] = useState("");

  // Fetch Workspaces
  const { data: workspaces = [], isLoading: loadingWorkspaces } = useQuery<Workspace[]>({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const res = await api.get("/workspaces");
      return res.data;
    },
  });

  // Set default selected workspace
  const activeWorkspaceId = selectedWorkspaceId || (workspaces.length > 0 ? workspaces[0].id : null);
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  // Fetch Projects in active Workspace
  const { data: workspaceData, isLoading: loadingProjects } = useQuery({
    queryKey: ["workspace", activeWorkspaceId],
    queryFn: async () => {
      if (!activeWorkspaceId) return null;
      const res = await api.get(`/workspaces/${activeWorkspaceId}`);
      return res.data;
    },
    enabled: !!activeWorkspaceId,
  });

  const projects: Project[] = workspaceData?.projects || [];

  // Create Workspace Mutation
  const createWorkspaceMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await api.post("/workspaces", { name });
      return res.data;
    },
    onSuccess: (newWs) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      setSelectedWorkspaceId(newWs.id);
      setShowNewWorkspaceModal(false);
      setNewWorkspaceName("");
    },
  });

  // Create Project Mutation
  const createProjectMutation = useMutation({
    mutationFn: async (name: string) => {
      if (!activeWorkspaceId) return;
      const res = await api.post(`/workspaces/${activeWorkspaceId}/projects`, { name });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace", activeWorkspaceId] });
      setShowNewProjectModal(false);
      setNewProjectName("");
    },
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Workspace Selector Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800/80 mb-8">
          <div>
            <span className="text-xs uppercase tracking-wider text-blue-400 font-bold">Active Workspace</span>
            <div className="flex items-center gap-3 mt-1">
              <select
                value={activeWorkspaceId || ""}
                onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                className="bg-slate-900 border border-slate-800 text-white font-semibold text-lg rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setShowNewWorkspaceModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/60 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                New Workspace
              </button>
            </div>
          </div>

          <button
            onClick={() => setShowNewProjectModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
          >
            <FolderPlus className="h-4 w-4" />
            Create Project
          </button>
        </div>

        {/* Workspace Resource Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-3 text-slate-400 text-xs mb-2">
              <Server className="h-4 w-4 text-blue-400" />
              <span>Workspace Allocation</span>
            </div>
            <div className="text-2xl font-bold text-slate-100">
              {activeWorkspace?.max_cpus || "2.0"} <span className="text-xs text-slate-400 font-normal">vCPUs</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Resource limit per container node</p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-3 text-slate-400 text-xs mb-2">
              <Layers className="h-4 w-4 text-indigo-400" />
              <span>Max Memory</span>
            </div>
            <div className="text-2xl font-bold text-slate-100">
              {activeWorkspace?.max_memory_mb || 2048} <span className="text-xs text-slate-400 font-normal">MB</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Dedicated RAM pool</p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-3 text-slate-400 text-xs mb-2">
              <Boxes className="h-4 w-4 text-emerald-400" />
              <span>Active Projects</span>
            </div>
            <div className="text-2xl font-bold text-slate-100">{projects.length}</div>
            <p className="text-xs text-slate-500 mt-1">Organized software environments</p>
          </div>
        </div>

        {/* Projects Grid Section */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Layers className="h-5 w-5 text-blue-400" />
              Projects in {activeWorkspace?.name || "Workspace"}
            </h3>
            <span className="text-xs text-slate-500">{projects.length} project(s)</span>
          </div>

          {loadingProjects ? (
            <div className="text-center py-16 text-slate-500">Loading projects...</div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-xl bg-slate-900 flex items-center justify-center text-slate-500 mb-4">
                <Boxes className="h-6 w-6" />
              </div>
              <h4 className="text-base font-semibold text-slate-300 mb-1">No projects in this workspace yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mb-5">
                Projects allow grouping related microservices, frontends, APIs and background workers.
              </p>
              <button
                onClick={() => setShowNewProjectModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Create your first project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((proj) => (
                <Link
                  key={proj.id}
                  href={`/projects/${proj.id}`}
                  className="group rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900/90 hover:border-slate-700 p-5 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <Boxes className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-600 group-hover:text-slate-200 transition-colors" />
                    </div>
                    <h4 className="text-base font-bold text-slate-200 group-hover:text-white transition-colors">
                      {proj.name}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 font-mono">{proj.slug}</p>
                  </div>

                  <div className="mt-6 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      {new Date(proj.created_at).toLocaleDateString()}
                    </span>
                    <span className="text-blue-400 group-hover:underline text-[11px] font-medium">
                      Manage Apps &rarr;
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal: New Workspace */}
      {showNewWorkspaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Create New Workspace</h3>
            <p className="text-xs text-slate-400 mb-5">
              Workspaces isolate team members, resource quotas and container networks.
            </p>
            <input
              type="text"
              placeholder="e.g. Acme Corp Production"
              value={newWorkspaceName}
              onChange={(e) => setNewWorkspaceName(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 focus:border-blue-500 focus:outline-none mb-5"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowNewWorkspaceModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-800 text-xs font-medium text-slate-400 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => createWorkspaceMutation.mutate(newWorkspaceName)}
                disabled={!newWorkspaceName.trim() || createWorkspaceMutation.isPending}
                className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                Create Workspace
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: New Project */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Create New Project</h3>
            <p className="text-xs text-slate-400 mb-5">
              A project contains multiple microservices and web applications.
            </p>
            <input
              type="text"
              placeholder="e.g. Ecommerce Platform"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 focus:border-blue-500 focus:outline-none mb-5"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowNewProjectModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-800 text-xs font-medium text-slate-400 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => createProjectMutation.mutate(newProjectName)}
                disabled={!newProjectName.trim() || createProjectMutation.isPending}
                className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                Create Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
