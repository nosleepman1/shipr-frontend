"use client";

import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/app/theme-provider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      title={theme === "dark" ? "Passer en mode Clair" : "Passer en mode Full Dark"}
      aria-label="Toggle Theme"
      className="relative flex items-center justify-center h-8 w-8 rounded-lg border border-border bg-card/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer shadow-sm"
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4 text-amber-400 animate-in fade-in zoom-in duration-200" />
      ) : (
        <Moon className="h-4 w-4 text-blue-600 animate-in fade-in zoom-in duration-200" />
      )}
    </button>
  );
}
