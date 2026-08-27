"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft,
  GitBranch,
  Server,
  Layers,
  Cpu,
  HardDrive,
  Plus,
  Trash2,
  Rocket,
  Shield,
  Zap,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";

export default function NewApplicationPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;

  // Form State
  const [name, setName] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [gitBranch, setGitBranch] = useState("main");
  const [buildPack, setBuildPack] = useState<"nixpacks" | "dockerfile" | "static">("nixpacks");
  const [dockerfilePath, setDockerfilePath] = useState("Dockerfile");
  const [internalPort, setInternalPort] = useState(3000);
  const [cpuLimit, setCpuLimit] = useState(0.5);
  const [memoryLimitMB, setMemoryLimitMB] = useState(512);
  const [envVars, setEnvVars] = useState<{ key: string; value: string; isSecret: boolean }[]>([
    { key: "NODE_ENV", value: "production", isSecret: false },
  ]);

  const [autoDeploy, setAutoDeploy] = useState(true);

  const addEnvRow = () => {
    setEnvVars([...envVars, { key: "", value: "", isSecret: true }]);
  };

  const removeEnvRow = (idx: number) => {
    setEnvVars(envVars.filter((_, i) => i !== idx));
  };

  const updateEnvRow = (idx: number, field: string, val: any) => {
    const next = [...envVars];
    next[idx] = { ...next[idx], [field]: val };
    setEnvVars(next);
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      // 1. Create Application
      const appRes = await api.post(`/projects/${projectId}/applications`, {
        name,
        git_repository_url: gitUrl,
        git_branch: gitBranch,
        build_pack: buildPack,
        dockerfile_path: dockerfilePath,
        internal_port: Number(internalPort),
        cpu_limit: Number(cpuLimit),
        memory_limit_mb: Number(memoryLimitMB),
      });

      const newApp = appRes.data;

      // 2. Set Env Vars
      const validEnvVars = envVars.filter((e) => e.key.trim() !== "");
      if (validEnvVars.length > 0) {
        await api.put(`/applications/${newApp.id}/env`, {
          variables: validEnvVars.map((e) => ({
            key: e.key.trim(),
            value: e.value,
            is_secret: e.isSecret,
          })),
        });
      }

      // 3. Trigger initial deploy if checked
      if (autoDeploy) {
        await api.post(`/applications/${newApp.id}/deploy`);
      }

      return newApp;
    },
    onSuccess: (newApp) => {
      router.push(`/apps/${newApp.id}`);
    },
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col transition-colors">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-6">
          <Link href={`/projects/${projectId}`} className="hover:text-foreground flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Project
          </Link>
          <span>/</span>
          <span className="text-foreground font-semibold">New Application</span>
        </div>

        <div className="pb-6 border-b border-border mb-8">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
            <Rocket className="h-6 w-6 text-blue-500" />
            Deploy New Application
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Connect your Git repository. Shipr will build the container with Nixpacks and configure dynamic SSL routing.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-8"
        >
          {/* Step 1: Git & Build Source */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground mb-4 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-blue-500" />
              1. Source Repository & Buildpack
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Application Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. backend-api"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Git Branch</label>
                <input
                  type="text"
                  required
                  placeholder="main"
                  value={gitBranch}
                  onChange={(e) => setGitBranch(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-foreground mb-1.5">Git Repository URL (Public / HTTPS)</label>
              <input
                type="url"
                required
                placeholder="https://github.com/username/repository.git"
                value={gitUrl}
                onChange={(e) => setGitUrl(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Buildpack Type</label>
                <select
                  value={buildPack}
                  onChange={(e: any) => setBuildPack(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-blue-500 focus:outline-none"
                >
                  <option value="nixpacks">Nixpacks (Zero-Config Auto-Detect)</option>
                  <option value="dockerfile">Custom Dockerfile</option>
                  <option value="static">Static SPA (Nginx)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Internal Container Port</label>
                <input
                  type="number"
                  required
                  placeholder="3000"
                  value={internalPort}
                  onChange={(e) => setInternalPort(Number(e.target.value))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Compute Resources Quotas */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground mb-4 flex items-center gap-2">
              <Server className="h-4 w-4 text-indigo-500" />
              2. Compute Resources & Docker Quotas
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between items-center mb-2 text-xs">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-blue-500" /> CPU Limit
                  </span>
                  <span className="font-bold text-blue-500">{cpuLimit} vCPU</span>
                </div>
                <input
                  type="range"
                  min="0.25"
                  max="4.0"
                  step="0.25"
                  value={cpuLimit}
                  onChange={(e) => setCpuLimit(parseFloat(e.target.value))}
                  className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2 text-xs">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <HardDrive className="h-3.5 w-3.5 text-indigo-500" /> Memory Limit
                  </span>
                  <span className="font-bold text-indigo-500">{memoryLimitMB} MB RAM</span>
                </div>
                <input
                  type="range"
                  min="256"
                  max="4096"
                  step="256"
                  value={memoryLimitMB}
                  onChange={(e) => setMemoryLimitMB(parseInt(e.target.value))}
                  className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>
          </div>

          {/* Step 3: Environment Variables Vault */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-500" />
                3. Environment Variables (AES-256 Encrypted)
              </h3>
              <button
                type="button"
                onClick={addEnvRow}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-muted/60 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Variable
              </button>
            </div>

            <div className="space-y-3">
              {envVars.map((env, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="KEY"
                    value={env.key}
                    onChange={(e) => updateEnvRow(idx, "key", e.target.value)}
                    className="w-1/3 rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono text-foreground focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    type={env.isSecret ? "password" : "text"}
                    placeholder="VALUE"
                    value={env.value}
                    onChange={(e) => updateEnvRow(idx, "value", e.target.value)}
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono text-foreground focus:border-blue-500 focus:outline-none"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={env.isSecret}
                      onChange={(e) => updateEnvRow(idx, "isSecret", e.target.checked)}
                      className="rounded border-border bg-background text-blue-600 focus:ring-0"
                    />
                    Secret
                  </label>
                  <button
                    type="button"
                    onClick={() => removeEnvRow(idx)}
                    className="p-1.5 text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Auto deploy toggle & Submit */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
            <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={autoDeploy}
                onChange={(e) => setAutoDeploy(e.target.checked)}
                className="h-4 w-4 rounded border-border bg-background text-blue-600"
              />
              Trigger build & deployment immediately upon creation
            </label>

            <div className="flex items-center gap-3">
              <Link
                href={`/projects/${projectId}`}
                className="px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:bg-muted"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={createMutation.isPending || !name.trim() || !gitUrl.trim()}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-blue-600/25 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Zap className="h-4 w-4" />
                {createMutation.isPending ? "Creating..." : "Create & Deploy"}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
