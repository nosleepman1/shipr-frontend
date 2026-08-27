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
  Clock,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { Workspace, Project, WorkspaceSubscription } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [showNewWorkspaceModal, setShowNewWorkspaceModal] = useState(false);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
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

  // Fetch Subscription for active Workspace
  const { data: subscription } = useQuery<WorkspaceSubscription>({
    queryKey: ["subscription", activeWorkspaceId],
    queryFn: async () => {
      if (!activeWorkspaceId) return null;
      const res = await api.get(`/billing/workspaces/${activeWorkspaceId}/subscription`);
      return res.data;
    },
    enabled: !!activeWorkspaceId,
  });

  const handleSubscribe = async (planSlug: string) => {
    if (!activeWorkspaceId) return;
    setSubscribing(true);
    try {
      const res = await api.post(`/billing/workspaces/${activeWorkspaceId}/subscribe`, { plan_slug: planSlug });
      if (res.data.checkout_url) {
        window.location.href = res.data.checkout_url;
      }
    } catch (err: any) {
      alert("Failed to initiate PayDunya checkout: " + (err.response?.data?.error || err.message));
    } finally {
      setSubscribing(false);
    }
  };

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
    <div className="min-h-screen bg-background text-foreground flex flex-col transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Workspace Selector Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border mb-8">
          <div>
            <span className="text-xs uppercase tracking-wider text-blue-500 font-bold">Active Workspace</span>
            <div className="flex items-center gap-3 mt-1">
              <select
                value={activeWorkspaceId || ""}
                onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                className="bg-card border border-border text-foreground font-semibold text-lg rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500 shadow-sm"
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setShowNewWorkspaceModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                New Workspace
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* PayDunya Billing Upgrade Button */}
            <button
              onClick={() => setShowBillingModal(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-300 text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              <span>Plan: {subscription?.plan_name || "Starter (Free)"}</span>
              <span className="bg-amber-400/20 text-amber-600 dark:text-amber-300 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold">Upgrade</span>
            </button>

            <button
              onClick={() => setShowNewProjectModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
            >
              <FolderPlus className="h-4 w-4" />
              Create Project
            </button>
          </div>
        </div>

        {/* Workspace Resource Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3 text-muted-foreground text-xs mb-2">
              <Server className="h-4 w-4 text-blue-500" />
              <span>Workspace Allocation</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {subscription?.max_cpus || activeWorkspace?.max_cpus || "0.5"} <span className="text-xs text-muted-foreground font-normal">vCPUs</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Resource limit per container node</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3 text-muted-foreground text-xs mb-2">
              <Layers className="h-4 w-4 text-indigo-500" />
              <span>Max Memory</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {subscription?.max_memory_mb || activeWorkspace?.max_memory_mb || 512} <span className="text-xs text-muted-foreground font-normal">MB</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Dedicated RAM pool</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3 text-muted-foreground text-xs mb-2">
              <Boxes className="h-4 w-4 text-emerald-500" />
              <span>Active Projects</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{projects.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Organized software environments</p>
          </div>
        </div>

        {/* Projects Grid Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">Projects</h3>
            <span className="text-xs text-muted-foreground">{projects.length} environment(s) running</span>
          </div>

          {loadingProjects ? (
            <div className="py-16 text-center text-muted-foreground">Loading workspace projects...</div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/40 p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-4">
                <Boxes className="h-6 w-6" />
              </div>
              <h4 className="text-base font-semibold text-foreground">No projects yet</h4>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-5">
                Create a project to group your backend APIs, frontend apps and database services.
              </p>
              <button
                onClick={() => setShowNewProjectModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors cursor-pointer shadow-sm"
              >
                <FolderPlus className="h-4 w-4" />
                Create First Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((proj) => (
                <Link
                  key={proj.id}
                  href={`/projects/${proj.id}`}
                  className="group relative rounded-2xl border border-border bg-card p-5 hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                        <Boxes className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </div>
                    <h4 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                      {proj.name}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1 font-mono">{proj.slug}</p>
                  </div>

                  <div className="mt-6 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(proj.created_at).toLocaleDateString()}
                    </span>
                    <span className="text-blue-500 group-hover:underline text-[11px] font-medium">
                      Manage Apps &rarr;
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal: PayDunya SaaS Billing & Plans */}
      {showBillingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                Upgrade Workspace Plan
              </h3>
              <button
                onClick={() => setShowBillingModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-muted-foreground mb-6">
              Paiement instantané et sécurisé via <strong>PayDunya</strong> (Wave, Orange Money, Free Money et Carte Bancaire).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {/* Starter Free */}
              <div className="rounded-xl border border-border bg-background p-4 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-sm text-foreground">Starter</h4>
                  <div className="text-lg font-bold text-foreground my-2">Gratuit</div>
                  <ul className="text-[11px] text-muted-foreground space-y-1.5">
                    <li>✓ 1 Application</li>
                    <li>✓ 0.5 vCPU / 512MB RAM</li>
                    <li>✓ Sous-domaine shipr.local</li>
                  </ul>
                </div>
                <button
                  disabled
                  className="w-full mt-4 py-1.5 rounded-lg border border-border text-[11px] font-semibold text-muted-foreground bg-muted/40 cursor-not-allowed"
                >
                  Plan Actuel
                </button>
              </div>

              {/* Pro Developer */}
              <div className="rounded-xl border-2 border-blue-500 bg-blue-500/5 p-4 flex flex-col justify-between relative shadow-md">
                <span className="absolute -top-2.5 right-3 bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">
                  Recommandé
                </span>
                <div>
                  <h4 className="font-bold text-sm text-blue-600 dark:text-blue-400">Pro Developer</h4>
                  <div className="text-lg font-bold text-foreground my-2">
                    15 000 <span className="text-xs text-muted-foreground font-normal">XOF/mois</span>
                  </div>
                  <ul className="text-[11px] text-foreground/80 space-y-1.5">
                    <li>✓ 5 Applications</li>
                    <li>✓ 2.0 vCPUs / 2048MB RAM</li>
                    <li>✓ Domaines personnalisés SSL</li>
                    <li>✓ Logs illimités</li>
                  </ul>
                </div>
                <button
                  onClick={() => handleSubscribe("pro")}
                  disabled={subscribing}
                  className="w-full mt-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] font-semibold text-white transition-colors cursor-pointer shadow-md shadow-blue-600/30"
                >
                  {subscribing ? "Redirection..." : "Payer avec PayDunya"}
                </button>
              </div>

              {/* Enterprise */}
              <div className="rounded-xl border border-border bg-background p-4 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-sm text-amber-600 dark:text-amber-400">Team / Enterprise</h4>
                  <div className="text-lg font-bold text-foreground my-2">
                    60 000 <span className="text-xs text-muted-foreground font-normal">XOF/mois</span>
                  </div>
                  <ul className="text-[11px] text-muted-foreground space-y-1.5">
                    <li>✓ 25 Applications</li>
                    <li>✓ 8.0 vCPUs / 8192MB RAM</li>
                    <li>✓ File de build prioritaire</li>
                    <li>✓ Isolation réseau dédiée</li>
                  </ul>
                </div>
                <button
                  onClick={() => handleSubscribe("enterprise")}
                  disabled={subscribing}
                  className="w-full mt-4 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-[11px] font-semibold text-secondary-foreground transition-colors cursor-pointer"
                >
                  {subscribing ? "Redirection..." : "Payer avec PayDunya"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border text-[11px] text-muted-foreground">
              <span className="flex items-center gap-2">
                🔒 Paiement sécurisé par <strong>PayDunya</strong>
              </span>
              <span>Wave • Orange Money • Free Money • Carte Visa/MasterCard</span>
            </div>
          </div>
        </div>
      )}

      {/* Modal: New Workspace */}
      {showNewWorkspaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-foreground mb-2">Create New Workspace</h3>
            <p className="text-xs text-muted-foreground mb-5">
              Workspaces isolate team members, resource quotas and container networks.
            </p>
            <input
              type="text"
              placeholder="e.g. Acme Corp Production"
              value={newWorkspaceName}
              onChange={(e) => setNewWorkspaceName(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-blue-500 focus:outline-none mb-5"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowNewWorkspaceModal(false)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:bg-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => createWorkspaceMutation.mutate(newWorkspaceName)}
                disabled={!newWorkspaceName.trim() || createWorkspaceMutation.isPending}
                className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                Create Workspace
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: New Project */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-foreground mb-2">Create New Project</h3>
            <p className="text-xs text-muted-foreground mb-5">
              A project contains multiple microservices and web applications.
            </p>
            <input
              type="text"
              placeholder="e.g. Ecommerce Platform"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-blue-500 focus:outline-none mb-5"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowNewProjectModal(false)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:bg-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => createProjectMutation.mutate(newProjectName)}
                disabled={!newProjectName.trim() || createProjectMutation.isPending}
                className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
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
