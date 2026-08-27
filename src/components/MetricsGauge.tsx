"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Cpu, HardDrive } from "lucide-react";
import { api } from "@/lib/api";
import { ContainerMetrics } from "@/types";

interface MetricsGaugeProps {
  applicationId: string;
}

export default function MetricsGauge({ applicationId }: MetricsGaugeProps) {
  const { data: metrics, isLoading } = useQuery<ContainerMetrics>({
    queryKey: ["app-metrics", applicationId],
    queryFn: async () => {
      const res = await api.get(`/applications/${applicationId}/metrics`);
      return res.data;
    },
    refetchInterval: 2500,
  });

  const cpuPercent = Math.min(Math.max(metrics?.cpu_usage_percent || 0, 0), 100);
  const memUsedMB = metrics?.memory_usage_mb || 0;
  const memLimitMB = metrics?.memory_limit_mb || 512;
  const memPercent = Math.min(Math.max(metrics?.memory_percent || (memUsedMB / memLimitMB) * 100, 0), 100);

  const getUsageColor = (percent: number) => {
    if (percent > 85) return "bg-red-500 text-red-500";
    if (percent > 65) return "bg-amber-500 text-amber-500";
    return "bg-blue-600 dark:bg-blue-500 text-blue-600 dark:text-blue-400";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* CPU Usage Card */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm relative overflow-hidden transition-colors">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500 border border-blue-500/20">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground">CPU Usage</h4>
              <p className="text-xs text-muted-foreground">Live compute consumption</p>
            </div>
          </div>
          <span className="text-lg font-bold font-mono text-foreground">
            {isLoading ? "..." : `${cpuPercent.toFixed(1)}%`}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden border border-border">
          <div
            className={`h-full transition-all duration-500 ${getUsageColor(cpuPercent).split(" ")[0]}`}
            style={{ width: `${cpuPercent}%` }}
          ></div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground font-mono">
          <span>0%</span>
          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
            Real-time
          </span>
          <span>100%</span>
        </div>
      </div>

      {/* Memory Usage Card */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm relative overflow-hidden transition-colors">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              <HardDrive className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground">Memory (RAM)</h4>
              <p className="text-xs text-muted-foreground">
                {isLoading ? "Loading..." : `${memUsedMB.toFixed(0)} MB / ${memLimitMB.toFixed(0)} MB`}
              </p>
            </div>
          </div>
          <span className="text-lg font-bold font-mono text-foreground">
            {isLoading ? "..." : `${memPercent.toFixed(1)}%`}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden border border-border">
          <div
            className={`h-full transition-all duration-500 ${getUsageColor(memPercent).split(" ")[0]}`}
            style={{ width: `${memPercent}%` }}
          ></div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground font-mono">
          <span>0 MB</span>
          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
            Real-time
          </span>
          <span>{memLimitMB.toFixed(0)} MB</span>
        </div>
      </div>
    </div>
  );
}
