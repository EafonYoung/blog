"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { TagSelector } from "@/components/notes/tag-selector";
import { ConfirmDialog } from "@/components/notes/dialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeftIcon,
  DownloadIcon,
  Trash2Icon,
  SaveIcon,
  FileDownIcon,
  SparklesIcon,
  Loader2Icon,
  Undo2Icon,
  GlobeIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// 动态导入 Markdown 编辑器（仅在客户端渲染）
const MDEditor = dynamic(() => import("@uiw/react-md-editor").then((mod) => mod.default), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
      编辑器加载中...
    </div>
  ),
});

interface Note {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  folder: { id: string; name: string } | null;
  tags: { tag: { id: string; name: string } }[];
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}

interface Tag {
  id: string;
  name: string;
}

export default function NoteEditorPage() {
  const router = useRouter();
  const params = useParams();
  const noteId = params.id as string;
  const { resolvedTheme } = useTheme();

  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [published, setPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);

  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const contentRef = useRef(content);
  const titleRef = useRef(title);

  // AI 格式化状态
  const [aiFormatting, setAiFormatting] = useState(false);
  const [aiUndoContent, setAiUndoContent] = useState<string | null>(null);

  // 加载笔记
  const fetchNote = useCallback(async () => {
    const res = await fetch(`/api/notes/${noteId}`);
    if (!res.ok) {
      router.push("/notes");
      return;
    }
    const data = await res.json();
    setNote(data);
    setTitle(data.title);
    setContent(data.content);
    setFolderId(data.folderId);
    setPublished(Boolean(data.published));
    setSelectedTags(data.tags.map((t: { tag: Tag }) => t.tag.name));
    setLoading(false);
  }, [noteId, router]);

  // 加载文件夹列表
  const fetchFolders = useCallback(async () => {
    const res = await fetch("/api/folders");
    const data = await res.json();
    setFolders(flattenFolders(data));
  }, []);

  // 加载所有标签
  const fetchTags = useCallback(async () => {
    const res = await fetch("/api/tags");
    const data = await res.json();
    setAllTags(data);
  }, []);

  useEffect(() => {
    fetchNote();
    fetchFolders();
    fetchTags();
  }, [fetchNote, fetchFolders, fetchTags]);

  // 更新 refs
  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  // 保存笔记
  const saveNote = useCallback(async () => {
    if (!note) return;
    setSaving(true);
    await fetch(`/api/notes/${note.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: titleRef.current,
        content: contentRef.current,
        folderId,
      }),
    });
    setLastSaved(new Date());
    setSaving(false);
  }, [note, folderId]);

  // 自动保存（防抖 1.5 秒）
  useEffect(() => {
    if (!note) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      saveNote();
    }, 1500);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [content, title, saveNote, note]);

  // 更新标签
  const handleTagsChange = async (tags: string[]) => {
    setSelectedTags(tags);
    if (!note) return;
    await fetch(`/api/notes/${note.id}/tags`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tagNames: tags }),
    });
  };

  // 切换门户发布状态
  const handleTogglePublished = async () => {
    if (!note) return;
    const next = !published;

    try {
      const res = await fetch(`/api/notes/${note.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: next }),
      });

      if (!res.ok) {
        toast.error("更新发布状态失败");
        return;
      }

      const data = await res.json();
      setPublished(data.published);
      setNote((prev) =>
        prev
          ? {
              ...prev,
              published: data.published,
              publishedAt: data.publishedAt,
            }
          : prev
      );
      toast.success(next ? "已发布到 www.eafon.net" : "已从门户撤回");
    } catch {
      toast.error("更新发布状态失败，请检查网络");
    }
  };

  // 删除笔记
  const handleDelete = async () => {
    if (!note) return;
    await fetch(`/api/notes/${note.id}`, { method: "DELETE" });
    router.push("/notes");
  };

  // 导出
  const handleExport = (format: "md" | "pdf") => {
    window.open(`/api/notes/${noteId}/export?format=${format}`, "_blank");
  };

  // AI 格式化
  const handleAiFormat = async () => {
    // 获取编辑器中选中的文本
    const textarea = document.querySelector(".w-md-editor-text-input") as HTMLTextAreaElement | null;
    const selectedText = textarea
      ? textarea.value.substring(textarea.selectionStart, textarea.selectionEnd)
      : "";

    const targetContent = selectedText || content;
    if (!targetContent.trim()) {
      toast.error("没有可格式化的内容");
      return;
    }

    setAiFormatting(true);
    try {
      const res = await fetch("/api/ai/format", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: targetContent }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "AI 格式化失败");
        return;
      }
      // 保存原文用于撤销，然后直接替换
      setAiUndoContent(content);
      setContent((prev) => prev.replace(targetContent, data.result));
      toast.success("AI 格式化完成，不满意可点击撤销");
    } catch {
      toast.error("AI 格式化失败，请检查网络");
    } finally {
      setAiFormatting(false);
    }
  };

  // 撤销 AI 格式化
  const handleAiUndo = () => {
    if (aiUndoContent !== null) {
      setContent(aiUndoContent);
      setAiUndoContent(null);
      toast.success("已撤销");
    }
  };

  // 图片上传处理
  const handleImageUpload = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("noteId", noteId);
    const res = await fetch("/api/upload/image", {
      method: "POST",
      body: formData,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground text-sm">加载中...</div>
      </div>
    );
  }

  if (!note) return null;

  return (
    <div className="flex flex-col h-full -m-6">
      {/* 顶部工具栏 */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-border bg-background shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => router.push("/notes")}
        >
          <ArrowLeftIcon className="h-4 w-4" />
        </Button>

        {/* 标题 */}
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="笔记标题"
          className="flex-1 h-8 text-sm font-medium border-0 bg-transparent px-2 focus-visible:ring-0 shadow-none"
        />

        {/* 文件夹选择 */}
        <Select
          value={folderId || "none"}
          onValueChange={(val) => setFolderId(val === "none" ? null : val)}
        >
          <SelectTrigger className="w-32 h-8 text-xs">
            <SelectValue>
              {folderId
                ? folders.find((f) => f.id === folderId)?.name || "选择文件夹"
                : "无文件夹"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">无文件夹</SelectItem>
            {folders.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* 发布到门户 */}
        <button
          type="button"
          onClick={handleTogglePublished}
          className={cn(
            "flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors",
            published
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-muted"
          )}
          title={
            published
              ? "已在 www.eafon.net 公开展示，点击撤回"
              : "发布到 www.eafon.net 门户"
          }
        >
          <GlobeIcon className="h-3.5 w-3.5" />
          {published ? "已发布" : "发布"}
        </button>

        {/* 保存状态 */}
        <span className="text-xs text-muted-foreground shrink-0">
          {saving ? (
            <span className="flex items-center gap-1">
              <SaveIcon className="h-3 w-3 animate-pulse" />
              保存中...
            </span>
          ) : lastSaved ? (
            `已保存 ${lastSaved.toLocaleTimeString("zh-CN", {
              hour: "2-digit",
              minute: "2-digit",
            })}`
          ) : null}
        </span>

        {/* AI 格式化 */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={handleAiFormat}
          disabled={aiFormatting}
          title="AI 智能格式化"
        >
          {aiFormatting ? (
            <Loader2Icon className="h-4 w-4 animate-spin" />
          ) : (
            <SparklesIcon className="h-4 w-4" />
          )}
        </Button>

        {/* 撤销 AI 格式化 */}
        {aiUndoContent !== null && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={handleAiUndo}
            title="撤销 AI 格式化"
          >
            <Undo2Icon className="h-4 w-4" />
          </Button>
        )}

        {/* 导出菜单 */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <DownloadIcon className="h-4 w-4" />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleExport("md")}>
              <FileDownIcon className="h-3.5 w-3.5 mr-2" />
              导出 Markdown
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleExport("pdf")}>
              <FileDownIcon className="h-3.5 w-3.5 mr-2" />
              导出 PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* 删除 */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive hover:text-destructive"
          onClick={() => setDeleteDialogOpen(true)}
        >
          <Trash2Icon className="h-4 w-4" />
        </Button>
      </div>

      {/* 编辑器主体 */}
      <div className="flex-1 overflow-hidden relative" data-color-mode={resolvedTheme ?? "dark"}>
        {/* AI 格式化 loading 遮罩 */}
        {aiFormatting && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="h-5 w-5 animate-spin" />
              AI 格式化中...
            </div>
          </div>
        )}
        <MDEditor
          value={content}
          onChange={(val) => setContent(val || "")}
          height="100%"
          preview="live"
          visibleDragbar={false}
          onPaste={async (e) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
              if (item.type.startsWith("image/")) {
                e.preventDefault();
                const file = item.getAsFile();
                if (file) {
                  const url = await handleImageUpload(file);
                  if (url) {
                    setContent((prev) => prev + `\n![image](${url})\n`);
                  }
                }
              }
            }
          }}
        />
      </div>

      {/* 标签区域 */}
      <div className="px-4 py-2 border-t border-border bg-background shrink-0">
        <TagSelector
          selectedTags={selectedTags}
          allTags={allTags}
          onTagsChange={handleTagsChange}
        />
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="删除笔记"
        description="确定要删除这篇笔记吗？删除后可在回收站中恢复。"
        confirmLabel="删除"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}

// 将树形文件夹列表扁平化
function flattenFolders(folders: Folder[], prefix = ""): Folder[] {
  const result: Folder[] = [];
  for (const f of folders) {
    result.push({ ...f, name: prefix + f.name });
    if ((f as unknown as { children?: Folder[] }).children) {
      result.push(
        ...flattenFolders(
          (f as unknown as { children: Folder[] }).children,
          prefix + f.name + " / "
        )
      );
    }
  }
  return result;
}
