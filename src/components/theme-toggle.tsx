"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === "dark";
  const toggle = () => setTheme(isDark ? "light" : "dark");

  if (!mounted) {
    return (
      <div className="relative h-7 w-[52px] shrink-0 rounded-full border border-border bg-muted">
        <span className="absolute left-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-background shadow-sm">
          <span className="h-3.5 w-3.5" />
        </span>
      </div>
    );
  }

  return (
    <button
      onClick={toggle}
      className="relative inline-flex h-7 w-[52px] shrink-0 cursor-pointer items-center rounded-full border border-border bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      role="switch"
      aria-checked={isDark}
      aria-label="切换主题"
    >
      <span
        className={`absolute left-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-background shadow-sm transition-transform duration-300 ${
          isDark ? "translate-x-[24px]" : "translate-x-0"
        }`}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5 text-primary" />
        ) : (
          <Sun className="h-3.5 w-3.5 text-primary" />
        )}
      </span>
    </button>
  );
}
