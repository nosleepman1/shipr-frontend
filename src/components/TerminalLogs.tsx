"use client";

import React, { useEffect, useRef, useState } from "react";
import { Terminal as TerminalIcon, Copy, Check, ArrowDown, RefreshCw, Power } from "lucide-react";

interface LogEntry {
  stream?: string;
  message: string;
  timestamp?: string;
}

interface TerminalLogsProps {
  deploymentId: string;
  isLive?: boolean;
}

export default function TerminalLogs({ deploymentId, isLive = true }: TerminalLogsProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [autoScroll, setAutoScroll] = useState(true);
  const [copied, setCopied] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "live" | "completed" | "error">("connecting");
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!deploymentId) return;

    setLogs([]);
    setConnectionStatus("connecting");

    const token = typeof window !== "undefined" ? localStorage.getItem("shipr_token") || "" : "";
    const sseUrl = `http://localhost:8080/api/v1/deployments/${deploymentId}/logs/stream?token=${encodeURIComponent(token)}`;

    const eventSource = new EventSource(sseUrl);

    eventSource.onopen = () => {
      setConnectionStatus("live");
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLogs((prev) => [...prev, data]);
      } catch {
        setLogs((prev) => [...prev, { message: event.data, stream: "stdout" }]);
      }
    };

    eventSource.addEventListener("end", (event: any) => {
      setConnectionStatus("completed");
      eventSource.close();
    });

    eventSource.onerror = () => {
      // If we already have logs, it probably finished
      setConnectionStatus((prev) => (prev === "live" ? "completed" : "error"));
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [deploymentId]);

  useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, autoScroll]);

  const handleCopyLogs = () => {
    const text = logs.map((l) => l.message).join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getLogLineStyle = (line: LogEntry) => {
    const msg = line.message || "";
    if (line.stream === "stderr" || msg.includes("❌") || msg.toLowerCase().includes("error") || msg.toLowerCase().includes("failed")) {
      return "text-red-400";
    }
    if (msg.includes("✅") || msg.includes("🚀") || msg.includes("🎉") || msg.toLowerCase().includes("successfully")) {
      return "text-emerald-400";
    }
    if (msg.includes("📦") || msg.includes("📥") || msg.includes("🚢") || msg.includes("🌐")) {
      return "text-blue-400";
    }
    if (msg.startsWith("> ") || msg.startsWith("$ ")) {
      return "text-amber-300 font-semibold";
    }
    return "text-slate-300";
  };

  return (
    <div className="flex flex-col rounded-xl border border-border bg-black/95 dark:bg-black shadow-2xl overflow-hidden font-mono text-xs">
      {/* Terminal Top Bar */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-500/80 inline-block"></span>
            <span className="h-3 w-3 rounded-full bg-yellow-500/80 inline-block"></span>
            <span className="h-3 w-3 rounded-full bg-green-500/80 inline-block"></span>
          </div>
          <div className="flex items-center gap-2 pl-2 border-l border-border text-muted-foreground">
            <TerminalIcon className="h-3.5 w-3.5 text-blue-500" />
            <span className="text-foreground font-medium">Build Output Stream</span>
            <span className="text-[10px] text-muted-foreground">({deploymentId.slice(0, 8)})</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Status badge */}
          {connectionStatus === "live" && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Live SSE Stream
            </div>
          )}
          {connectionStatus === "completed" && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px]">
              <Power className="h-3 w-3" />
              Stream Completed
            </div>
          )}
          {connectionStatus === "connecting" && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[10px]">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Connecting...
            </div>
          )}

          {/* Controls */}
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors ${
              autoScroll ? "bg-blue-600/20 text-blue-400 border border-blue-500/30" : "text-slate-400 hover:bg-slate-800"
            }`}
            title="Auto-scroll"
          >
            <ArrowDown className="h-3 w-3" />
            Auto-scroll
          </button>

          <button
            onClick={handleCopyLogs}
            className="flex items-center gap-1 px-2 py-1 rounded text-[11px] text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
            title="Copy all logs"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>

      {/* Terminal Content Body */}
      <div
        ref={containerRef}
        className="p-4 overflow-y-auto max-h-[520px] min-h-[300px] space-y-1 select-text selection:bg-blue-500/30 leading-relaxed font-mono"
      >
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500 gap-2">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-500/50" />
            <span>Waiting for logs from build worker...</span>
          </div>
        ) : (
          logs.map((log, idx) => (
            <div key={idx} className="flex items-start gap-3 group hover:bg-slate-900/50 py-0.5 px-1 rounded">
              <span className="text-slate-600 select-none w-8 text-right shrink-0">{idx + 1}</span>
              <span className={`break-all whitespace-pre-wrap ${getLogLineStyle(log)}`}>{log.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
