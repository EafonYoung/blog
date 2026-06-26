"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import dynamic from "next/dynamic";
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
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);

  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const contentRef = useRef(content);
  const titleRef = useRef(title);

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
            <SelectValue placeholder="选择文件夹" />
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
      <div className="flex-1 overflow-hidden" data-color-mode="auto">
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
