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
} from "lucide-react";
import Navbar from "@/components/Navbar";
import TerminalLogs from "@/components/TerminalLogs";
import MetricsGauge from "@/components/MetricsGauge";
import { api } from "@/lib/api";
import { Application, Deployment, Domain, EnvironmentVariable } from "@/types";

export default function ApplicationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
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
    refetchInterval: 3000, // Poll app status every 3s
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
      if (app?.project_id) {
        router.push(`/projects/${app.project_id}`);
      } else {
        router.push("/dashboard");
      }
    },
  });

  // Add Env Var Mutation
  const addEnvMutation = useMutation({
    mutationFn: async () => {
      await api.put(`/applications/${appId}/env`, {
        variables: [{ key: newEnvKey, value: newEnvValue, is_secret: newEnvSecret }],
      });
    },
    onSuccess: () => {
      setNewEnvKey("");
      setNewEnvValue("");
      refetchEnv();
    },
  });

  // Add Custom Domain Mutation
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

  const latestDeploymentId = selectedDeploymentId || activeDeployment?.id || (deployments.length > 0 ? deployments[0].id : null);
  const primaryDomain = domains.length > 0 ? domains[0].domain : `${app?.name?.toLowerCase()}.shipr.local`;
  const primaryUrl = `http://${primaryDomain}`;

  const copyUrl = () => {
    navigator.clipboard.writeText(primaryUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "running":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            RUNNING
          </span>
        );
      case "building":
      case "cloning":
      case "deploying":
      case "queued":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <span className="h-2 w-2 rounded-full bg-blue-400 animate-spin"></span>
            {status?.toUpperCase()}
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
            <span className="h-2 w-2 rounded-full bg-red-400"></span>
            FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">
            IDLE
          </span>
        );
    }
  };

  if (isLoading || !app) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-slate-500">
          Loading application...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Bar */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <Link
              href={`/projects/${app.project_id}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>

            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white">{app.name}</h1>
                {getStatusBadge(app.status)}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                <span className="flex items-center gap-1">
                  <GitBranch className="h-3.5 w-3.5 text-slate-500" /> {app.git_branch}
                </span>
                <span>•</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase font-mono">
                  {app.build_pack}
                </span>
                <span>•</span>
                <a
                  href={primaryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-blue-400 hover:underline font-mono text-[11px]"
                >
                  <Globe className="h-3.5 w-3.5" />
                  {primaryDomain}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={copyUrl}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              {copiedUrl ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              {copiedUrl ? "Copied Domain" : "Copy URL"}
            </button>

            <button
              onClick={() => deployMutation.mutate()}
              disabled={deployMutation.isPending || app.status === "building" || app.status === "cloning"}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Rocket className="h-4 w-4" />
              {deployMutation.isPending ? "Queuing..." : "Deploy Now"}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-800 mb-8 overflow-x-auto">
          <button
            onClick={() => setActiveTab("overview")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "overview"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Activity className="h-4 w-4" />
            Overview & Metrics
          </button>

          <button
            onClick={() => setActiveTab("deployments")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "deployments"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Clock className="h-4 w-4" />
            Deployments ({deployments.length})
          </button>

          <button
            onClick={() => setActiveTab("logs")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "logs"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Terminal className="h-4 w-4" />
            Live Logs
            {app.status === "building" && <span className="h-2 w-2 rounded-full bg-blue-400 animate-ping"></span>}
          </button>

          <button
            onClick={() => setActiveTab("env")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "env"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Shield className="h-4 w-4" />
            Environment ({envVariables.length})
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "settings"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Settings className="h-4 w-4" />
            Settings & Domains
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Live Metrics */}
            <MetricsGauge appId={appId} isLive={app.status === "running"} />

            {/* Active Deployment Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                <Rocket className="h-4 w-4 text-blue-400" /> Active Production Deployment
              </h3>

              {activeDeployment ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-xs text-slate-500">Commit Hash</span>
                    <p className="text-sm font-mono font-semibold text-slate-200 mt-0.5">
                      {activeDeployment.commit_hash?.slice(0, 7) || "N/A"}
                    </p>
                    <p className="text-xs text-slate-400 truncate mt-1">
                      {activeDeployment.commit_message || "Manual deployment"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-xs text-slate-500">Container ID & Image</span>
                    <p className="text-sm font-mono font-semibold text-slate-200 mt-0.5">
                      {activeDeployment.container_id?.slice(0, 12) || "Pending"}
                    </p>
                    <p className="text-xs text-slate-400 font-mono truncate mt-1">
                      {activeDeployment.docker_image_tag || "N/A"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-xs text-slate-500">Duration & Deployed At</span>
                    <p className="text-sm font-mono font-semibold text-slate-200 mt-0.5">
                      {activeDeployment.duration_ms ? `${(activeDeployment.duration_ms / 1000).toFixed(1)}s` : "N/A"}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(activeDeployment.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-slate-500 text-xs">
                  No active deployment yet. Click &ldquo;Deploy Now&rdquo; to build and run this application.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DEPLOYMENTS HISTORY */}
        {activeTab === "deployments" && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Deployment History</h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Commit</th>
                    <th className="py-3 px-4">Trigger</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Created At</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {deployments.map((dep) => (
                    <tr key={dep.id} className="hover:bg-slate-900/80 transition-colors">
                      <td className="py-3 px-4">{getStatusBadge(dep.status)}</td>
                      <td className="py-3 px-4 font-mono">
                        <span className="text-blue-400">{dep.commit_hash?.slice(0, 7) || "HEAD"}</span>
                        <p className="text-[11px] text-slate-400 max-w-xs truncate">{dep.commit_message || "Deploy"}</p>
                      </td>
                      <td className="py-3 px-4 uppercase font-mono text-[11px] text-slate-400">{dep.trigger_source}</td>
                      <td className="py-3 px-4 font-mono">
                        {dep.duration_ms ? `${(dep.duration_ms / 1000).toFixed(1)}s` : "-"}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{new Date(dep.created_at).toLocaleString()}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedDeploymentId(dep.id);
                            setActiveTab("logs");
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors"
                        >
                          View Logs
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: LIVE LOGS */}
        {activeTab === "logs" && (
          <div>
            {latestDeploymentId ? (
              <TerminalLogs deploymentId={latestDeploymentId} isLive={app.status !== "idle"} />
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center text-slate-500 text-xs">
                No deployment selected. Trigger a deployment to view the live terminal log stream.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ENVIRONMENT VARIABLES */}
        {activeTab === "env" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                    <Shield className="h-4 w-4" /> Environment Variables Vault
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Encrypted with AES-256-GCM at rest and injected into build and runtime containers.
                  </p>
                </div>

                <button
                  onClick={() => setRevealSecrets(!revealSecrets)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  {revealSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {revealSecrets ? "Mask Secrets" : "Reveal Secrets"}
                </button>
              </div>

              {/* Add New Variable Form */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 mb-6 flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Key Name</label>
                  <input
                    type="text"
                    placeholder="DATABASE_URL"
                    value={newEnvKey}
                    onChange={(e) => setNewEnvKey(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex-2 w-full">
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Value</label>
                  <input
                    type="text"
                    placeholder="postgres://user:pass@host:5432/db"
                    value={newEnvValue}
                    onChange={(e) => setNewEnvValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <button
                  onClick={() => addEnvMutation.mutate()}
                  disabled={!newEnvKey.trim() || addEnvMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer h-[34px]"
                >
                  Save Key
                </button>
              </div>

              {/* Variables Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">Key</th>
                      <th className="py-2.5 px-4">Value</th>
                      <th className="py-2.5 px-4">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {envVariables.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-900/80">
                        <td className="py-2.5 px-4 font-bold text-slate-200">{v.key}</td>
                        <td className="py-2.5 px-4 text-slate-400 truncate max-w-md">{v.value}</td>
                        <td className="py-2.5 px-4">
                          <span className="rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 text-[10px]">
                            Encrypted
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SETTINGS & DOMAINS */}
        {activeTab === "settings" && (
          <div className="space-y-6">
            {/* Custom Domains Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400 mb-2 flex items-center gap-2">
                <Globe className="h-4 w-4" /> Domains & On-Demand SSL
              </h3>
              <p className="text-xs text-slate-400 mb-5">
                Shipr automatically provisions Let&apos;s Encrypt / ZeroSSL TLS certificates for any domain configured here.
              </p>

              {/* Add domain */}
              <div className="flex gap-3 mb-6">
                <input
                  type="text"
                  placeholder="app.yourdomain.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 font-mono focus:border-blue-500 focus:outline-none"
                />
                <button
                  onClick={() => addDomainMutation.mutate()}
                  disabled={!newDomain.trim() || addDomainMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  Add Domain
                </button>
              </div>

              {/* Domains list */}
              <div className="space-y-2">
                {domains.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs font-mono"
                  >
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-blue-400" />
                      <span className="text-slate-200 font-semibold">{d.domain}</span>
                      {d.is_subdomain && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">Default</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-emerald-400 text-[11px] flex items-center gap-1">
                        <Check className="h-3 w-3" /> SSL Active
                      </span>
                      {!d.is_subdomain && (
                        <button
                          onClick={() => deleteDomainMutation.mutate(d.id)}
                          className="text-slate-500 hover:text-red-400"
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
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">GitHub Webhook URL</h3>
              <p className="text-xs text-slate-400 mb-3">
                Configure this webhook in your GitHub repository settings to trigger automatic deploys on <code className="text-blue-400 font-mono">git push</code>.
              </p>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300">
                <span className="truncate flex-1">http://localhost:8080/api/v1/webhooks/github/{app.id}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`http://localhost:8080/api/v1/webhooks/github/${app.id}`);
                    alert("Webhook URL copied!");
                  }}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
              <h3 className="text-sm font-bold text-red-400 mb-1 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> Danger Zone
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Deleting this application will stop and remove its Docker container, delete Caddy reverse proxy routes, and purge deployment logs.
              </p>

              <button
                onClick={() => {
                  if (confirm(`Are you sure you want to delete ${app.name}? This action cannot be undone.`)) {
                    deleteAppMutation.mutate();
                  }
                }}
                disabled={deleteAppMutation.isPending}
                className="px-4 py-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-400 hover:bg-red-600 hover:text-white text-xs font-semibold transition-all cursor-pointer"
              >
                {deleteAppMutation.isPending ? "Deleting Application..." : "Delete Application"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
