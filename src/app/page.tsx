"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileTextIcon,
  WrenchIcon,
  BookmarkIcon,
  ExternalLinkIcon,
  GlobeIcon,
  ArrowRightIcon,
  FolderIcon,
  PlusIcon,
} from "lucide-react";

interface NoteItem {
  id: string;
  title: string;
  content: string;
  folder: { id: string; name: string } | null;
  tags: { tag: { id: string; name: string } }[];
  updatedAt: string;
}

interface BookmarkItem {
  id: string;
  name: string;
  url: string;
  icon: string | null;
  category: { id: string; name: string } | null;
}

const tools = [
  { href: "/tools/json", title: "JSON 格式化", desc: "格式化、压缩 JSON", icon: "braces" },
  { href: "/tools/url", title: "URL 编解码", desc: "URL Encode/Decode", icon: "link" },
  { href: "/tools/hash", title: "哈希 & Base64", desc: "MD5/SHA/Base64", icon: "hash" },
];

export default function DashboardPage() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [notesRes, bookmarksRes] = await Promise.all([
          fetch("/api/notes?limit=5"),
          fetch("/api/bookmarks"),
        ]);
        setNotes(await notesRes.json());
        setBookmarks(await bookmarksRes.json());
      } catch (e) {
        console.error("加载数据失败", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // 取最近 8 个书签
  const recentBookmarks = bookmarks.slice(0, 8);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* 欢迎标题 */}
      <div>
        <h1 className="text-2xl font-bold">DevHub</h1>
        <p className="text-muted-foreground mt-1">技术笔记 · 开发工具 · 书签管理</p>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground py-20">加载中...</div>
      ) : (
        <>
          {/* 快捷入口 */}
          <div className="grid gap-4 sm:grid-cols-3">
            <QuickLink href="/notes" icon={FileTextIcon} title="技术笔记" desc={`${notes.length} 篇笔记`} color="blue" />
            <QuickLink href="/tools" icon={WrenchIcon} title="开发工具" desc="3 个工具" color="emerald" />
            <QuickLink href="/bookmarks" icon={BookmarkIcon} title="书签管理" desc={`${bookmarks.length} 个书签`} color="amber" />
          </div>

          {/* 最近笔记 */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <FileTextIcon className="h-4 w-4" />
                最近笔记
              </h2>
              <Link href="/notes" className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1">
                查看全部 <ArrowRightIcon className="h-3 w-3" />
              </Link>
            </div>

            {notes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">还没有笔记</p>
                <Button size="sm" render={<Link href="/notes" />}>
                  <PlusIcon className="h-3.5 w-3.5 mr-1" />
                  创建第一篇
                </Button>
              </div>
            ) : (
              <div className="space-y-1">
                {notes.map((note) => (
                  <Link
                    key={note.id}
                    href={`/notes/${note.id}`}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted transition-colors"
                  >
                    <FileTextIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium truncate block">{note.title}</span>
                    </div>
                    {note.folder && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 shrink-0">
                        <FolderIcon className="h-2.5 w-2.5 mr-0.5" />
                        {note.folder.name}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatRelativeTime(note.updatedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* 开发工具 */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <WrenchIcon className="h-4 w-4" />
                开发工具
              </h2>
              <Link href="/tools" className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1">
                全部工具 <ArrowRightIcon className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {tools.map((tool) => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="flex items-center gap-3 rounded-lg border border-border p-4 transition-all hover:shadow-sm hover:border-primary/30"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <WrenchIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium">{tool.title}</h3>
                    <p className="text-xs text-muted-foreground">{tool.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* 常用书签 */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <BookmarkIcon className="h-4 w-4" />
                常用书签
              </h2>
              <Link href="/bookmarks" className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1">
                全部书签 <ArrowRightIcon className="h-3 w-3" />
              </Link>
            </div>

            {recentBookmarks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">还没有书签</p>
                <Button size="sm" render={<Link href="/bookmarks" />}>
                  <PlusIcon className="h-3.5 w-3.5 mr-1" />
                  添加书签
                </Button>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                {recentBookmarks.map((bm) => (
                  <a
                    key={bm.id}
                    href={bm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 rounded-lg border border-border p-3 transition-all hover:shadow-sm hover:border-primary/30 group"
                  >
                    {bm.icon ? (
                      <img
                        src={bm.icon}
                        alt=""
                        className="h-5 w-5 shrink-0 rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <GlobeIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium truncate">{bm.name}</h3>
                      <p className="text-xs text-muted-foreground truncate">{extractDomain(bm.url)}</p>
                    </div>
                    <ExternalLinkIcon className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  desc,
  color,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  color: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg border border-border p-4 transition-all hover:shadow-sm",
        color === "blue" && "hover:border-sky-400 dark:hover:border-sky-600",
        color === "emerald" && "hover:border-emerald-400 dark:hover:border-emerald-600",
        color === "amber" && "hover:border-amber-400 dark:hover:border-amber-600"
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-lg",
          color === "blue" && "bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400",
          color === "emerald" && "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
          color === "amber" && "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
    </Link>
  );
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "刚刚";
  if (diffMin < 60) return `${diffMin} 分钟前`;
  if (diffHour < 24) return `${diffHour} 小时前`;
  if (diffDay < 7) return `${diffDay} 天前`;
  return date.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}
