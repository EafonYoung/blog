"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  PlusIcon,
  SearchIcon,
  FileTextIcon,
  Trash2Icon,
  RotateCcwIcon,
  MoreHorizontalIcon,
  FilesIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NoteItem {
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

interface NoteListProps {
  notes: NoteItem[];
  selectedFolderId: string | null;
  onCreateNote: (folderId: string | null) => void;
  onDeleteNote: (id: string) => void;
  onRestoreNote: (id: string) => void;
  showDeleted?: boolean;
  onToggleShowDeleted?: () => void;
}

export function NoteList({
  notes,
  selectedFolderId,
  onCreateNote,
  onDeleteNote,
  onRestoreNote,
  showDeleted = false,
  onToggleShowDeleted,
}: NoteListProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  // 前端二次搜索过滤
  const filteredNotes = notes.filter((note) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query) ||
      note.tags.some((t) => t.tag.name.toLowerCase().includes(query))
    );
  });

  return (
    <div className="flex flex-col h-full">
      {/* 搜索和操作栏 */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索笔记..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
        </div>
        {!showDeleted && (
          <Button
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => onCreateNote(selectedFolderId)}
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span className="text-xs">新建</span>
          </Button>
        )}
      </div>

      {/* 视图切换标签 */}
      <div className="flex items-center gap-1 px-4 py-2 border-b border-border">
        <button
          onClick={() => showDeleted && onToggleShowDeleted?.()}
          className={cn(
            "text-xs px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5",
            !showDeleted
              ? "bg-primary/10 text-primary font-medium"
              : "hover:bg-muted text-muted-foreground"
          )}
        >
          <FilesIcon className="h-3.5 w-3.5" />
          笔记
        </button>
        <button
          onClick={() => !showDeleted && onToggleShowDeleted?.()}
          className={cn(
            "text-xs px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5",
            showDeleted
              ? "bg-destructive/10 text-destructive font-medium"
              : "hover:bg-muted text-muted-foreground"
          )}
        >
          <Trash2Icon className="h-3.5 w-3.5" />
          回收站
        </button>
      </div>

      {/* 笔记列表 */}
      <div className="flex-1 overflow-auto">
        {filteredNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3 py-12">
            {showDeleted ? (
              <Trash2Icon className="h-12 w-12 opacity-30" />
            ) : (
              <FileTextIcon className="h-12 w-12 opacity-30" />
            )}
            <p className="text-sm">
              {searchQuery
                ? "未找到匹配的笔记"
                : showDeleted
                  ? "回收站为空"
                  : "暂无笔记"}
            </p>
            {!searchQuery && !showDeleted && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCreateNote(selectedFolderId)}
              >
                <PlusIcon className="h-3.5 w-3.5 mr-1.5" />
                创建第一篇笔记
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onClick={() => !note.deletedAt && router.push(`/notes/${note.id}`)}
                onDelete={() => onDeleteNote(note.id)}
                onRestore={() => onRestoreNote(note.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface NoteCardProps {
  note: NoteItem;
  onClick: () => void;
  onDelete: () => void;
  onRestore: () => void;
}

function NoteCard({ note, onClick, onDelete, onRestore }: NoteCardProps) {
  const excerpt = note.content
    .replace(/[#*`~\[\]()>]/g, "")
    .slice(0, 100)
    .trim();

  const updatedAt = new Date(note.updatedAt).toLocaleDateString("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const isDeleted = !!note.deletedAt;

  return (
    <div
      className={cn(
        "group flex items-start gap-3 px-4 py-3 transition-colors",
        isDeleted
          ? "opacity-70 cursor-default"
          : "cursor-pointer hover:bg-muted/50"
      )}
      onClick={!isDeleted ? onClick : undefined}
    >
      {isDeleted ? (
        <Trash2Icon className="h-4 w-4 mt-0.5 shrink-0 text-destructive/60" />
      ) : (
        <FileTextIcon className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className={cn("text-sm font-medium truncate", isDeleted && "line-through text-muted-foreground")}>
            {note.title}
          </h3>
          {!isDeleted && note.published && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 shrink-0 text-primary border-primary/30">
              已发布
            </Badge>
          )}
          {!isDeleted && note.folder && (
            <span className="text-xs text-muted-foreground shrink-0">
              {note.folder.name}
            </span>
          )}
        </div>
        {excerpt && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
            {excerpt}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-xs text-muted-foreground">{updatedAt}</span>
          {!isDeleted && note.tags.length > 0 && (
            <div className="flex gap-1 flex-wrap">
              {note.tags.slice(0, 3).map((t) => (
                <Badge key={t.tag.id} variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                  {t.tag.name}
                </Badge>
              ))}
              {note.tags.length > 3 && (
                <span className="text-[10px] text-muted-foreground">
                  +{note.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 操作按钮 */}
      {isDeleted ? (
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={(e) => {
              e.stopPropagation();
              onRestore();
            }}
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            恢复
          </Button>
        </div>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                className="shrink-0 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-muted-foreground/10"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontalIcon className="h-3.5 w-3.5" />
              </button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              variant="destructive"
              onClick={(e) => {
                e?.stopPropagation();
                onDelete();
              }}
            >
              <Trash2Icon className="h-3.5 w-3.5 mr-2" />
              删除
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

