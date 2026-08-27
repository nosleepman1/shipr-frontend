"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft,
  GitBranch,
  Github,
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
        dockerfile_path: buildPack === "dockerfile" ? dockerfilePath : undefined,
        internal_port: internalPort,
        cpu_limit: cpuLimit,
        memory_limit_mb: memoryLimitMB,
      });

      const newApp = appRes.data;

      // 2. Save Env Vars if any
      const validEnv = envVars.filter((e) => e.key.trim() !== "");
      if (validEnv.length > 0) {
        await api.put(`/applications/${newApp.id}/env`, {
          variables: validEnv.map((e) => ({
            key: e.key,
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-3">
          <Link
            href={`/projects/${projectId}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h2 className="text-xl font-bold text-white">Create & Deploy New Application</h2>
            <p className="text-xs text-slate-500">Configure repository, build pack and resource quotas</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* STEP 1: Repository Details */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400 mb-4 flex items-center gap-2">
              <Github className="h-4 w-4" /> 1. Source Repository & Framework
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Application Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. backend-api"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Git Repository URL</label>
                <input
                  type="text"
                  required
                  placeholder="https://github.com/username/repository.git"
                  value={gitUrl}
                  onChange={(e) => setGitUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Git Branch</label>
                <div className="relative">
                  <GitBranch className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={gitBranch}
                    onChange={(e) => setGitBranch(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-8 pr-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Build Pack</label>
                <select
                  value={buildPack}
                  onChange={(e: any) => setBuildPack(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none"
                >
                  <option value="nixpacks">Nixpacks (Zero-Config Auto Detect)</option>
                  <option value="dockerfile">Dockerfile</option>
                  <option value="static">Static Web Site</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Internal Container Port</label>
                <input
                  type="number"
                  value={internalPort}
                  onChange={(e) => setInternalPort(parseInt(e.target.value) || 3000)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none font-mono"
                />
              </div>
            </div>

            {buildPack === "dockerfile" && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Dockerfile Path</label>
                <input
                  type="text"
                  value={dockerfilePath}
                  onChange={(e) => setDockerfilePath(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none font-mono"
                />
              </div>
            )}
          </div>

          {/* STEP 2: Resource Allocations */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 mb-4 flex items-center gap-2">
              <Cpu className="h-4 w-4" /> 2. Compute & Memory Limits
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-300 mb-2">
                  <span>CPU Limit:</span>
                  <span className="text-blue-400 font-mono font-bold">{cpuLimit} vCPUs</span>
                </div>
                <input
                  type="range"
                  min="0.25"
                  max="4.0"
                  step="0.25"
                  value={cpuLimit}
                  onChange={(e) => setCpuLimit(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                  <span>0.25 CPU</span>
                  <span>4.0 CPUs</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-300 mb-2">
                  <span>RAM Limit:</span>
                  <span className="text-indigo-400 font-mono font-bold">{memoryLimitMB} MB</span>
                </div>
                <input
                  type="range"
                  min="256"
                  max="4096"
                  step="256"
                  value={memoryLimitMB}
                  onChange={(e) => setMemoryLimitMB(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                  <span>256 MB</span>
                  <span>4096 MB</span>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 3: Environment Variables */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <Shield className="h-4 w-4" /> 3. Environment Variables (AES-256 Encrypted)
              </h3>
              <button
                type="button"
                onClick={addEnvRow}
                className="flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                <Plus className="h-3.5 w-3.5" /> Add Variable
              </button>
            </div>

            <div className="space-y-2.5">
              {envVars.map((env, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="KEY"
                    value={env.key}
                    onChange={(e) => updateEnvRow(idx, "key", e.target.value)}
                    className="w-1/3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 font-mono focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="VALUE"
                    value={env.value}
                    onChange={(e) => updateEnvRow(idx, "value", e.target.value)}
                    className="flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 font-mono focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeEnvRow(idx)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-4">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={autoDeploy}
                onChange={(e) => setAutoDeploy(e.target.checked)}
                className="rounded border-slate-800 bg-slate-900 text-blue-600 focus:ring-0"
              />
              <span>Trigger immediate build & deployment upon creation</span>
            </label>

            <button
              type="button"
              disabled={!name.trim() || !gitUrl.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg shadow-blue-600/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Rocket className="h-4 w-4" />
              {createMutation.isPending ? "Configuring & Building..." : "Deploy Application"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
