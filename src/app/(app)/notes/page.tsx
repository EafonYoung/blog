"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FolderTree } from "@/components/notes/folder-tree";
import { NoteList } from "@/components/notes/note-list";
import { cn } from "@/lib/utils";
import { PanelLeftCloseIcon, PanelLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  children?: Folder[];
  _count?: { notes: number };
}

interface Note {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  folder: { id: string; name: string } | null;
  tags: { tag: { id: string; name: string } }[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export default function NotesPage() {
  const router = useRouter();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  // 加载文件夹
  const fetchFolders = useCallback(async () => {
    const res = await fetch("/api/folders");
    const data = await res.json();
    setFolders(data);
  }, []);

  // 加载笔记
  const fetchNotes = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedFolderId) params.set("folderId", selectedFolderId);
    if (showDeleted) params.set("includeDeleted", "true");
    const res = await fetch(`/api/notes?${params}`);
    const data = await res.json();
    setNotes(data);
    setLoading(false);
  }, [selectedFolderId, showDeleted]);

  useEffect(() => {
    fetchFolders();
    fetchNotes();
  }, [fetchFolders, fetchNotes]);

  // 创建文件夹
  const handleCreateFolder = async (name: string, parentId: string | null) => {
    await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, parentId }),
    });
    toast.success("文件夹已创建");
    fetchFolders();
  };

  // 重命名文件夹
  const handleRenameFolder = async (id: string, name: string) => {
    await fetch(`/api/folders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    fetchFolders();
  };

  // 删除文件夹
  const handleDeleteFolder = async (id: string) => {
    await fetch(`/api/folders/${id}`, { method: "DELETE" });
    if (selectedFolderId === id) setSelectedFolderId(null);
    toast.success("文件夹已删除");
    fetchFolders();
    fetchNotes();
  };

  // 创建笔记
  const handleCreateNote = async (folderId: string | null) => {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "无标题笔记", folderId }),
    });
    const note = await res.json();
    router.push(`/notes/${note.id}`);
  };

  // 删除笔记
  const handleDeleteNote = async (id: string) => {
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    toast.success("笔记已移至回收站");
    fetchNotes();
    fetchFolders();
  };

  // 恢复笔记
  const handleRestoreNote = async (id: string) => {
    await fetch(`/api/notes/${id}/restore`, { method: "POST" });
    toast.success("笔记已恢复");
    fetchNotes();
    fetchFolders();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground text-sm">加载中...</div>
      </div>
    );
  }

  return (
    <div className="flex h-full -m-6">
      {/* 文件夹侧边栏 */}
      <div
        className={cn(
          "shrink-0 border-r border-border bg-sidebar transition-all duration-300 overflow-hidden",
          sidebarOpen ? "w-60" : "w-0"
        )}
      >
        <FolderTree
          folders={folders}
          selectedFolderId={selectedFolderId}
          onSelect={setSelectedFolderId}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onDeleteFolder={handleDeleteFolder}
        />
      </div>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 侧边栏切换 */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? (
              <PanelLeftCloseIcon className="h-4 w-4" />
            ) : (
              <PanelLeftIcon className="h-4 w-4" />
            )}
          </Button>
          <h1 className="text-sm font-medium">
            {selectedFolderId
              ? folders.find((f) => f.id === selectedFolderId)?.name || "文件夹"
              : "全部笔记"}
          </h1>
        </div>

        {/* 笔记列表 */}
        <div className="flex-1 overflow-hidden">
          <NoteList
            notes={notes}
            selectedFolderId={selectedFolderId}
            onCreateNote={handleCreateNote}
            onDeleteNote={handleDeleteNote}
            onRestoreNote={handleRestoreNote}
            showDeleted={showDeleted}
            onToggleShowDeleted={() => setShowDeleted(!showDeleted)}
          />
        </div>
      </div>
    </div>
  );
}
