"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputDialog, ConfirmDialog } from "./dialogs";
import {
  FolderIcon,
  FolderOpenIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  PlusIcon,
  MoreHorizontalIcon,
  FileTextIcon,
} from "lucide-react";

interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  children?: FolderNode[];
  _count?: { notes: number };
}

interface FolderTreeProps {
  folders: FolderNode[];
  selectedFolderId: string | null;
  onSelect: (folderId: string | null) => void;
  onCreateFolder: (name: string, parentId: string | null) => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
}

export function FolderTree({
  folders,
  selectedFolderId,
  onSelect,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderTreeProps) {
  const tree = buildTree(folders);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createParentId, setCreateParentId] = useState<string | null>(null);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-sm font-medium text-muted-foreground">文件夹</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => {
            setCreateParentId(null);
            setCreateDialogOpen(true);
          }}
        >
          <PlusIcon className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto py-1">
        <button
          onClick={() => onSelect(null)}
          className={cn(
            "flex items-center gap-2 w-full px-3 py-1.5 text-sm rounded-md mx-auto",
            selectedFolderId === null
              ? "bg-primary/10 text-primary"
              : "hover:bg-muted"
          )}
        >
          <FileTextIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">全部笔记</span>
        </button>

        {tree.map((folder) => (
          <FolderItem
            key={folder.id}
            folder={folder}
            level={0}
            selectedFolderId={selectedFolderId}
            onSelect={onSelect}
            onCreateFolder={(name, parentId) => {
              setCreateParentId(parentId);
              setCreateDialogOpen(true);
            }}
            onCreateFolderDirect={(name, parentId) => {
              onCreateFolder(name, parentId);
            }}
            onRenameFolder={onRenameFolder}
            onDeleteFolder={onDeleteFolder}
          />
        ))}
      </div>

      <InputDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        title={createParentId ? "新建子文件夹" : "新建文件夹"}
        placeholder="文件夹名称"
        confirmLabel="创建"
        onConfirm={(name) => onCreateFolder(name, createParentId)}
      />
    </div>
  );
}

interface FolderItemProps {
  folder: FolderNode;
  level: number;
  selectedFolderId: string | null;
  onSelect: (folderId: string | null) => void;
  onCreateFolder: (name: string, parentId: string | null) => void;
  onCreateFolderDirect: (name: string, parentId: string | null) => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
}

function FolderItem({
  folder,
  level,
  selectedFolderId,
  onSelect,
  onCreateFolder,
  onCreateFolderDirect,
  onRenameFolder,
  onDeleteFolder,
}: FolderItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(folder.name);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const hasChildren = folder.children && folder.children.length > 0;
  const isSelected = selectedFolderId === folder.id;

  const handleRename = () => {
    if (editName.trim() && editName !== folder.name) {
      onRenameFolder(folder.id, editName.trim());
    }
    setEditing(false);
  };

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 py-1 pr-2 rounded-md group cursor-pointer",
          isSelected ? "bg-primary/10 text-primary" : "hover:bg-muted"
        )}
        style={{ paddingLeft: `${12 + level * 16}px` }}
      >
        <button
          onClick={() => setExpanded(!expanded)}
          className="shrink-0 p-0.5 rounded hover:bg-muted-foreground/10"
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDownIcon className="h-3.5 w-3.5" />
            ) : (
              <ChevronRightIcon className="h-3.5 w-3.5" />
            )
          ) : (
            <span className="w-3.5 h-3.5" />
          )}
        </button>

        <div
          className="flex items-center gap-1.5 flex-1 min-w-0"
          onClick={() => onSelect(folder.id)}
        >
          {expanded ? (
            <FolderOpenIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <FolderIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          {editing ? (
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleRename();
                if (e.key === "Escape") setEditing(false);
              }}
              className="h-5 text-xs px-1 py-0"
              autoFocus
            />
          ) : (
            <span className="text-sm truncate flex-1">{folder.name}</span>
          )}
          {folder._count && (
            <span className="text-xs text-muted-foreground shrink-0">
              {folder._count.notes}
            </span>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button className="shrink-0 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-muted-foreground/10">
                <MoreHorizontalIcon className="h-3.5 w-3.5" />
              </button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => onCreateFolder("", folder.id)}
            >
              <PlusIcon className="h-3.5 w-3.5 mr-2" />
              新建子文件夹
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setEditing(true);
                setEditName(folder.name);
              }}
            >
              重命名
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setDeleteDialogOpen(true)}
            >
              删除
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {expanded && hasChildren && (
        <div>
          {folder.children!.map((child) => (
            <FolderItem
              key={child.id}
              folder={child}
              level={level + 1}
              selectedFolderId={selectedFolderId}
              onSelect={onSelect}
              onCreateFolder={onCreateFolder}
              onCreateFolderDirect={onCreateFolderDirect}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="删除文件夹"
        description={`确定删除文件夹"${folder.name}"吗？其中的笔记将被移至回收站。`}
        confirmLabel="删除"
        variant="destructive"
        onConfirm={() => onDeleteFolder(folder.id)}
      />
    </div>
  );
}

function buildTree(folders: FolderNode[]): FolderNode[] {
  const map = new Map<string, FolderNode>();
  const roots: FolderNode[] = [];

  folders.forEach((f) => map.set(f.id, { ...f, children: [] }));

  folders.forEach((f) => {
    const node = map.get(f.id)!;
    if (f.parentId && map.has(f.parentId)) {
      map.get(f.parentId)!.children!.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}
