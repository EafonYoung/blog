"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  LayoutDashboard,
  FileText,
  Wrench,
  Bookmark,
  Settings,
  LogOut,
} from "lucide-react";

const navItems = [
  { href: "/", label: "仪表盘", icon: LayoutDashboard },
  { href: "/notes", label: "技术笔记", icon: FileText },
  { href: "/tools", label: "开发工具", icon: Wrench },
  { href: "/bookmarks", label: "书签管理", icon: Bookmark },
];

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <aside
      className={cn(
        "shrink-0 border-r border-border bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out overflow-hidden",
        collapsed ? "w-16" : "w-60"
      )}
      onMouseEnter={() => setCollapsed(false)}
      onMouseLeave={() => setCollapsed(true)}
    >
      {/* Logo */}
      <div className="flex h-14 items-center border-b border-border px-4">
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2 font-semibold text-lg transition-all duration-300",
            collapsed ? "justify-center w-full" : "px-1"
          )}
        >
          <div className="relative w-[52px] h-[52px] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-light.png?v=2"
              alt="DevHub"
              width={52}
              height={52}
              className="absolute inset-0 rounded opacity-100 dark:opacity-0 transition-opacity duration-300"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png?v=2"
              alt="DevHub"
              width={52}
              height={52}
              className="absolute inset-0 rounded opacity-0 dark:opacity-100 transition-opacity duration-300"
            />
          </div>
          <span
            className={cn(
              "whitespace-nowrap transition-all duration-300",
              collapsed
                ? "opacity-0 w-0 overflow-hidden"
                : "opacity-100 w-auto"
            )}
          >
            DevHub
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 p-2 pt-3 flex-1">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          const linkContent = (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center rounded-lg py-2.5 text-sm font-medium transition-all duration-200",
                collapsed ? "justify-center px-0" : "gap-3 px-3",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span
                className={cn(
                  "whitespace-nowrap transition-all duration-300",
                  collapsed
                    ? "opacity-0 w-0 overflow-hidden"
                    : "opacity-100 w-auto"
                )}
              >
                {item.label}
              </span>
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger render={linkContent} />
                <TooltipContent side="right" sideOffset={8}>
                  {item.label}
                </TooltipContent>
              </Tooltip>
            );
          }

          return linkContent;
        })}

        {/* Separator + Settings */}
        <div className="mt-auto">
          <div className={cn("my-2 border-t border-sidebar-border", collapsed && "mx-2")} />
          {(() => {
            const isActive = pathname.startsWith("/settings");
            const Icon = Settings;
            const linkContent = (
              <Link
                href="/settings"
                className={cn(
                  "flex items-center rounded-lg py-2.5 text-sm font-medium transition-all duration-200",
                  collapsed ? "justify-center px-0" : "gap-3 px-3",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span
                  className={cn(
                    "whitespace-nowrap transition-all duration-300",
                    collapsed
                      ? "opacity-0 w-0 overflow-hidden"
                      : "opacity-100 w-auto"
                  )}
                >
                  设置
                </span>
              </Link>
            );
            if (collapsed) {
              return (
                <Tooltip>
                  <TooltipTrigger render={linkContent} />
                  <TooltipContent side="right" sideOffset={8}>
                    设置
                  </TooltipContent>
                </Tooltip>
              );
            }
            return linkContent;
          })()}

          {(() => {
            const buttonContent = (
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className={cn(
                  "flex w-full items-center rounded-lg py-2.5 text-sm font-medium transition-all duration-200 text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground disabled:opacity-50",
                  collapsed ? "justify-center px-0" : "gap-3 px-3"
                )}
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" />
                <span
                  className={cn(
                    "whitespace-nowrap transition-all duration-300",
                    collapsed
                      ? "opacity-0 w-0 overflow-hidden"
                      : "opacity-100 w-auto"
                  )}
                >
                  {loggingOut ? "退出中..." : "退出登录"}
                </span>
              </button>
            );

            if (collapsed) {
              return (
                <Tooltip>
                  <TooltipTrigger render={buttonContent} />
                  <TooltipContent side="right" sideOffset={8}>
                    退出登录
                  </TooltipContent>
                </Tooltip>
              );
            }

            return buttonContent;
          })()}
        </div>
      </nav>
    </aside>
  );
}
