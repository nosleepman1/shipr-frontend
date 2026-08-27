"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft,
  Boxes,
  ExternalLink,
  GitBranch,
  Rocket,
  Trash2,
  Terminal,
  Activity,
  Shield,
  Settings,
  Clock,
  Check,
  Copy,
  Eye,
  EyeOff,
  Plus,
  Globe,
  AlertTriangle,
  Sun,
  Moon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import TerminalLogs from "@/components/TerminalLogs";
import MetricsGauge from "@/components/MetricsGauge";
import { useTheme } from "@/app/theme-provider";
import { api } from "@/lib/api";
import { Application, Deployment, Domain, EnvironmentVariable } from "@/types";

export default function ApplicationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const appId = params.appId as string;

  const [activeTab, setActiveTab] = useState<"overview" | "deployments" | "logs" | "env" | "settings">("overview");
  const [selectedDeploymentId, setSelectedDeploymentId] = useState<string | null>(null);
  const [revealSecrets, setRevealSecrets] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // New Env var state
  const [newEnvKey, setNewEnvKey] = useState("");
  const [newEnvValue, setNewEnvValue] = useState("");
  const [newEnvSecret, setNewEnvSecret] = useState(true);

  // New Domain state
  const [newDomain, setNewDomain] = useState("");

  // 1. Fetch Application details
  const { data: appData, isLoading } = useQuery({
    queryKey: ["application", appId],
    queryFn: async () => {
      const res = await api.get(`/applications/${appId}`);
      return res.data;
    },
    refetchInterval: 3000,
  });

  const app: Application | undefined = appData?.application;
  const domains: Domain[] = appData?.domains || [];
  const activeDeployment: Deployment | undefined = appData?.active_deployment;

  // 2. Fetch Deployments history
  const { data: deployments = [] } = useQuery<Deployment[]>({
    queryKey: ["deployments", appId],
    queryFn: async () => {
      const res = await api.get(`/applications/${appId}/deployments`);
      return res.data;
    },
    refetchInterval: 3000,
  });

  // 3. Fetch Environment Variables
  const { data: envVariables = [], refetch: refetchEnv } = useQuery<EnvironmentVariable[]>({
    queryKey: ["env-vars", appId, revealSecrets],
    queryFn: async () => {
      const res = await api.get(`/applications/${appId}/env?reveal=${revealSecrets}`);
      return res.data;
    },
  });

  // Deploy Mutation
  const deployMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/applications/${appId}/deploy`);
      return res.data;
    },
    onSuccess: (newDep) => {
      queryClient.invalidateQueries({ queryKey: ["application", appId] });
      queryClient.invalidateQueries({ queryKey: ["deployments", appId] });
      setSelectedDeploymentId(newDep.id);
      setActiveTab("logs");
    },
  });

  // Delete App Mutation
  const deleteAppMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/applications/${appId}`);
    },
    onSuccess: () => {
      router.push(`/projects/${app?.project_id}`);
    },
  });

  // Save Env Var Mutation
  const saveEnvMutation = useMutation({
    mutationFn: async () => {
      const currentList = envVariables.map((v) => ({
        key: v.key,
        value: v.value,
        is_secret: v.is_secret ?? true,
      }));
      currentList.push({ key: newEnvKey, value: newEnvValue, is_secret: newEnvSecret });

      await api.put(`/applications/${appId}/env`, { variables: currentList });
    },
    onSuccess: () => {
      setNewEnvKey("");
      setNewEnvValue("");
      refetchEnv();
    },
  });

  // Delete Env Var Mutation
  const deleteEnvMutation = useMutation({
    mutationFn: async (keyToDelete: string) => {
      const filtered = envVariables
        .filter((v) => v.key !== keyToDelete)
        .map((v) => ({
          key: v.key,
          value: v.value,
          is_secret: v.is_secret ?? true,
        }));
      await api.put(`/applications/${appId}/env`, { variables: filtered });
    },
    onSuccess: () => {
      refetchEnv();
    },
  });

  // Add Domain Mutation
  const addDomainMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/applications/${appId}/domains`, { domain: newDomain });
    },
    onSuccess: () => {
      setNewDomain("");
      queryClient.invalidateQueries({ queryKey: ["application", appId] });
    },
  });

  // Delete Domain Mutation
  const deleteDomainMutation = useMutation({
    mutationFn: async (domainId: string) => {
      await api.delete(`/applications/${appId}/domains/${domainId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["application", appId] });
    },
  });

  if (isLoading || !app) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-muted-foreground">Loading application...</div>
      </div>
    );
  }

  const latestDeploymentId = selectedDeploymentId || activeDeployment?.id || (deployments.length > 0 ? deployments[0].id : null);
  const primaryDomain = domains.length > 0 ? domains[0].domain : `${app.name.toLowerCase()}.shipr.local`;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-6">
          <Link href={`/projects/${app.project_id}`} className="hover:text-foreground flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Project
          </Link>
          <span>/</span>
          <span className="text-foreground font-semibold">{app.name}</span>
        </div>

        {/* Application Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-border mb-8">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">{app.name}</h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  app.status === "running"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : app.status === "building" || app.status === "deploying"
                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 animate-pulse"
                    : "bg-muted text-muted-foreground border border-border"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    app.status === "running" ? "bg-emerald-500 dark:bg-emerald-400" : "bg-blue-500 dark:bg-blue-400"
                  }`}
                ></span>
                {app.status?.toUpperCase() || "IDLE"}
              </span>
            </div>

            {/* Ingress URL & Git Branch info */}
            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5 font-mono text-foreground">
                <Globe className="h-3.5 w-3.5 text-emerald-500" />
                <a
                  href={`http://${primaryDomain}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline text-blue-500 flex items-center gap-1"
                >
                  http://{primaryDomain}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="flex items-center gap-1.5">
                <GitBranch className="h-3.5 w-3.5 text-blue-500" />
                <span>{app.git_repository_url}</span>
                <span className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded text-foreground">
                  {app.git_branch}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => deployMutation.mutate()}
              disabled={deployMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Rocket className="h-3.5 w-3.5" />
              {deployMutation.isPending ? "Triggering..." : "Redeploy Now"}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-border mb-8 overflow-x-auto">
          {[
            { id: "overview", label: "Overview & Telemetry", icon: Activity },
            { id: "deployments", label: "Deployments", icon: Clock },
            { id: "logs", label: "Live Logs (SSE)", icon: Terminal },
            { id: "env", label: "Secrets Vault", icon: Shield },
            { id: "settings", label: "Settings & Domains", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW & REAL-TIME TELEMETRY */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <MetricsGauge applicationId={app.id} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Active Deployment Summary */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground mb-4 flex items-center gap-2">
                  <Rocket className="h-4 w-4 text-blue-500" />
                  Active Production Deployment
                </h3>

                {activeDeployment ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">Commit Hash</span>
                      <span className="font-mono text-foreground font-semibold">
                        {activeDeployment.commit_hash?.substring(0, 7) || "HEAD"}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">Commit Message</span>
                      <span className="text-foreground max-w-xs truncate">{activeDeployment.commit_message || "Manual deployment"}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">Author</span>
                      <span className="text-foreground">{activeDeployment.commit_author || "Developer"}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">Duration</span>
                      <span className="text-foreground">{activeDeployment.duration_ms ? `${(activeDeployment.duration_ms / 1000).toFixed(1)}s` : "-"}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-muted-foreground">Deployed At</span>
                      <span className="text-foreground">{new Date(activeDeployment.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center text-muted-foreground text-xs">No active deployment yet. Click "Redeploy Now".</div>
                )}
              </div>

              {/* Ingress & Routing */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground mb-4 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-emerald-500" />
                  Ingress & SSL Configuration
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Reverse Proxy</span>
                    <span className="text-foreground font-semibold">Caddy v2 Dynamic Route</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Internal Port</span>
                    <span className="font-mono text-foreground">{app.internal_port}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Buildpack</span>
                    <span className="font-mono text-foreground">{app.build_pack.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">SSL Certificate</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">On-Demand Automatic TLS</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DEPLOYMENTS HISTORY */}
        {activeTab === "deployments" && (
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Deployment History</h3>
              <span className="text-xs text-muted-foreground">{deployments.length} total deployment(s)</span>
            </div>

            {deployments.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground text-xs">No deployments triggered yet.</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-muted text-muted-foreground uppercase text-[10px] tracking-wider border-b border-border">
                  <tr>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Commit</th>
                    <th className="py-3 px-4">Trigger</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Logs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono">
                  {deployments.map((dep) => (
                    <tr key={dep.id} className="hover:bg-muted/40 transition-colors">
                      <td className="py-3.5 px-4 font-sans font-semibold">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] ${
                            dep.status === "running"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : dep.status === "failed"
                              ? "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                              : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                          }`}
                        >
                          {dep.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-blue-500">{dep.commit_hash?.substring(0, 7) || "manual"}</span>
                        <span className="text-muted-foreground ml-2 truncate max-w-xs font-sans text-xs inline-block align-bottom">
                          {dep.commit_message}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 uppercase text-[11px] font-sans text-muted-foreground">{dep.trigger_source}</td>
                      <td className="py-3.5 px-4 font-sans text-muted-foreground">
                        {dep.duration_ms ? `${(dep.duration_ms / 1000).toFixed(1)}s` : "-"}
                      </td>
                      <td className="py-3.5 px-4 font-sans text-muted-foreground">
                        {new Date(dep.created_at).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-sans">
                        <button
                          onClick={() => {
                            setSelectedDeploymentId(dep.id);
                            setActiveTab("logs");
                          }}
                          className="text-blue-500 hover:underline text-xs cursor-pointer"
                        >
                          View Logs &rarr;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 3: LIVE SSE LOGS TERMINAL */}
        {activeTab === "logs" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-foreground">Deployment:</span>
                <select
                  value={latestDeploymentId || ""}
                  onChange={(e) => setSelectedDeploymentId(e.target.value)}
                  className="bg-card border border-border text-foreground text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                >
                  {deployments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.commit_hash?.substring(0, 7) || "Deploy"} ({d.status}) - {new Date(d.created_at).toLocaleTimeString()}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {latestDeploymentId ? (
              <TerminalLogs deploymentId={latestDeploymentId} isLive={app.status === "building" || app.status === "deploying"} />
            ) : (
              <div className="py-16 text-center text-muted-foreground text-xs border border-dashed border-border rounded-2xl">
                No deployment selected. Trigger a deployment to view logs.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SECRETS VAULT (ENVIRONMENT VARIABLES) */}
        {activeTab === "env" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <Shield className="h-4 w-4 text-emerald-500" />
                    Environment Variables (AES-256-GCM Vault)
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Secrets are encrypted with hardware-accelerated AES-256-GCM before storage.
                  </p>
                </div>

                <button
                  onClick={() => setRevealSecrets(!revealSecrets)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-muted/60 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {revealSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {revealSecrets ? "Mask Secrets" : "Reveal Secrets"}
                </button>
              </div>

              {/* Add Variable Row */}
              <div className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-xl bg-muted/40 border border-border mb-6">
                <input
                  type="text"
                  placeholder="KEY"
                  value={newEnvKey}
                  onChange={(e) => setNewEnvKey(e.target.value)}
                  className="w-full sm:w-1/3 rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono text-foreground focus:border-blue-500 focus:outline-none"
                />
                <input
                  type={newEnvSecret && !revealSecrets ? "password" : "text"}
                  placeholder="VALUE"
                  value={newEnvValue}
                  onChange={(e) => setNewEnvValue(e.target.value)}
                  className="w-full sm:flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono text-foreground focus:border-blue-500 focus:outline-none"
                />
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newEnvSecret}
                    onChange={(e) => setNewEnvSecret(e.target.checked)}
                    className="rounded border-border bg-background text-blue-600 focus:ring-0"
                  />
                  Secret
                </label>
                <button
                  onClick={() => saveEnvMutation.mutate()}
                  disabled={!newEnvKey.trim() || saveEnvMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  Save
                </button>
              </div>

              {/* Variables Table */}
              <div className="divide-y divide-border font-mono text-xs">
                {envVariables.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between py-3">
                    <span className="font-bold text-foreground">{ev.key}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-muted-foreground">{ev.value}</span>
                      <button
                        onClick={() => deleteEnvMutation.mutate(ev.key)}
                        className="text-muted-foreground hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SETTINGS & DOMAINS */}
        {activeTab === "settings" && (
          <div className="space-y-8 max-w-3xl">
            {/* Theme Customization Preference */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground mb-2 flex items-center gap-2">
                <Sun className="h-4 w-4 text-amber-500" />
                Thème Visuel de l'Interface
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Basculez entre le mode Clair moderne et le mode Sombre intégral (Full Dark OLED).
              </p>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                    theme === "dark"
                      ? "border-blue-600 bg-blue-500/10 text-foreground ring-1 ring-blue-600"
                      : "border-border bg-background text-muted-foreground hover:border-border/80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-black flex items-center justify-center border border-zinc-800">
                      <Moon className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-foreground">Full Dark (OLED)</div>
                      <div className="text-[11px] text-muted-foreground">Noir pur #000000</div>
                    </div>
                  </div>
                  {theme === "dark" && <Check className="h-4 w-4 text-blue-500" />}
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                    theme === "light"
                      ? "border-blue-600 bg-blue-500/10 text-foreground ring-1 ring-blue-600"
                      : "border-border bg-background text-muted-foreground hover:border-border/80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-white flex items-center justify-center border border-zinc-300">
                      <Sun className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-foreground">Mode Clair</div>
                      <div className="text-[11px] text-muted-foreground">Blanc épuré & moderne</div>
                    </div>
                  </div>
                  {theme === "light" && <Check className="h-4 w-4 text-blue-500" />}
                </button>
              </div>
            </div>

            {/* Custom Domains */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground mb-2 flex items-center gap-2">
                <Globe className="h-4 w-4 text-blue-500" />
                Custom Domains & SSL Certificates
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Add your custom domain (e.g. <code className="font-mono text-blue-500">api.mycompany.com</code>). Shipr issues automatic Let's Encrypt / ZeroSSL certificates On-Demand.
              </p>

              {/* Add Domain Input */}
              <div className="flex items-center gap-3 mb-6">
                <input
                  type="text"
                  placeholder="app.example.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground font-mono focus:border-blue-500 focus:outline-none"
                />
                <button
                  onClick={() => addDomainMutation.mutate()}
                  disabled={!newDomain.trim() || addDomainMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  Add Domain
                </button>
              </div>

              {/* Domains list */}
              <div className="space-y-2">
                {domains.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-background border border-border text-xs font-mono"
                  >
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-blue-500" />
                      <span className="text-foreground font-semibold">{d.domain}</span>
                      {d.is_subdomain && (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Default</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-emerald-600 dark:text-emerald-400 text-[11px] flex items-center gap-1 font-semibold">
                        <Check className="h-3 w-3" /> SSL Active
                      </span>
                      {!d.is_subdomain && (
                        <button
                          onClick={() => deleteDomainMutation.mutate(d.id)}
                          className="text-muted-foreground hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* GitHub Webhook Settings */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground mb-2">GitHub Webhook URL</h3>
              <p className="text-xs text-muted-foreground mb-3">
                Configure this webhook in your GitHub repository settings to trigger automatic deploys on <code className="text-blue-500 font-mono">git push</code>.
              </p>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-background border border-border font-mono text-xs text-foreground">
                <span className="truncate flex-1">http://localhost:8080/api/v1/webhooks/github/{app.id}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`http://localhost:8080/api/v1/webhooks/github/${app.id}`);
                    alert("Webhook URL copied!");
                  }}
                  className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
              <h3 className="text-sm font-bold text-red-600 dark:text-red-400 mb-1 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> Danger Zone
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Deleting this application will stop and remove its Docker container, delete Caddy reverse proxy routes, and purge deployment logs.
              </p>
              <button
                onClick={() => {
                  if (confirm("Are you sure you want to delete this application? This action cannot be undone.")) {
                    deleteAppMutation.mutate();
                  }
                }}
                disabled={deleteAppMutation.isPending}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {deleteAppMutation.isPending ? "Deleting..." : "Delete Application"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
