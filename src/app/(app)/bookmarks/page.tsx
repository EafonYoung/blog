"use client";

import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  PlusIcon,
  BookmarkIcon,
  FolderIcon,
  MoreHorizontalIcon,
  ExternalLinkIcon,
  Trash2Icon,
  PencilIcon,
  GripVerticalIcon,
  GlobeIcon,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  order: number;
  _count?: { bookmarks: number };
}

interface BookmarkItem {
  id: string;
  name: string;
  url: string;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  icon: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function BookmarksPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Dialog states
  const [createCategoryOpen, setCreateCategoryOpen] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [bookmarkDialogOpen, setBookmarkDialogOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<BookmarkItem | null>(null);
  const [bookmarkName, setBookmarkName] = useState("");
  const [bookmarkUrl, setBookmarkUrl] = useState("");
  const [bookmarkCategoryId, setBookmarkCategoryId] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    const res = await fetch("/api/bookmark-categories");
    setCategories(await res.json());
  }, []);

  const fetchBookmarks = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedCategoryId) params.set("categoryId", selectedCategoryId);
    const res = await fetch(`/api/bookmarks?${params}`);
    setBookmarks(await res.json());
    setLoading(false);
  }, [selectedCategoryId]);

  useEffect(() => {
    fetchCategories();
    fetchBookmarks();
  }, [fetchCategories, fetchBookmarks]);

  // 创建分类
  const handleCreateCategory = async () => {
    if (!categoryName.trim()) return;
    await fetch("/api/bookmark-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: categoryName.trim() }),
    });
    toast.success("分类已创建");
    setCategoryName("");
    setCreateCategoryOpen(false);
    fetchCategories();
  };

  // 删除分类
  const handleDeleteCategory = async (id: string) => {
    await fetch(`/api/bookmark-categories/${id}`, { method: "DELETE" });
    toast.success("分类已删除");
    if (selectedCategoryId === id) setSelectedCategoryId(null);
    fetchCategories();
    fetchBookmarks();
  };

  // 重命名分类
  const handleRenameCategory = async (id: string, name: string) => {
    await fetch(`/api/bookmark-categories/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    toast.success("分类已重命名");
    fetchCategories();
  };

  // 打开创建书签对话框
  const openCreateBookmark = () => {
    setEditingBookmark(null);
    setBookmarkName("");
    setBookmarkUrl("");
    setBookmarkCategoryId(selectedCategoryId);
    setBookmarkDialogOpen(true);
  };

  // 打开编辑书签对话框
  const openEditBookmark = (bm: BookmarkItem) => {
    setEditingBookmark(bm);
    setBookmarkName(bm.name);
    setBookmarkUrl(bm.url);
    setBookmarkCategoryId(bm.categoryId);
    setBookmarkDialogOpen(true);
  };

  // 保存书签（创建或编辑）
  const handleSaveBookmark = async () => {
    if (!bookmarkName.trim() || !bookmarkUrl.trim()) return;

    if (editingBookmark) {
      await fetch(`/api/bookmarks/${editingBookmark.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bookmarkName.trim(),
          url: bookmarkUrl.trim(),
          categoryId: bookmarkCategoryId,
        }),
      });
      toast.success("书签已更新");
    } else {
      await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bookmarkName.trim(),
          url: bookmarkUrl.trim(),
          categoryId: bookmarkCategoryId,
        }),
      });
      toast.success("书签已创建");
    }

    setBookmarkDialogOpen(false);
    fetchBookmarks();
    fetchCategories();
  };

  // 删除书签
  const handleDeleteBookmark = async (id: string) => {
    await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
    toast.success("书签已删除");
    fetchBookmarks();
    fetchCategories();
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
      {/* 分类侧边栏 */}
      <div className="w-52 shrink-0 border-r border-border bg-sidebar flex flex-col">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border">
          <span className="text-sm font-medium text-muted-foreground">分类</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => {
              setCategoryName("");
              setCreateCategoryOpen(true);
            }}
          >
            <PlusIcon className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex-1 overflow-auto py-1">
          <button
            onClick={() => setSelectedCategoryId(null)}
            className={cn(
              "flex items-center gap-2 w-full px-3 py-1.5 text-sm rounded-md",
              selectedCategoryId === null
                ? "bg-primary/10 text-primary"
                : "hover:bg-muted"
            )}
          >
            <BookmarkIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">全部书签</span>
          </button>

          {categories.map((cat) => (
            <CategoryItem
              key={cat.id}
              category={cat}
              isSelected={selectedCategoryId === cat.id}
              onSelect={() => setSelectedCategoryId(cat.id)}
              onRename={(name) => handleRenameCategory(cat.id, name)}
              onDelete={() => handleDeleteCategory(cat.id)}
            />
          ))}
        </div>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h1 className="text-sm font-medium">
            {selectedCategoryId
              ? categories.find((c) => c.id === selectedCategoryId)?.name || "分类"
              : "全部书签"}
          </h1>
          <Button size="sm" className="h-8 gap-1.5" onClick={openCreateBookmark}>
            <PlusIcon className="h-3.5 w-3.5" />
            <span className="text-xs">新建书签</span>
          </Button>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {bookmarks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
              <BookmarkIcon className="h-12 w-12 opacity-30" />
              <p className="text-sm">暂无书签</p>
              <Button variant="outline" size="sm" onClick={openCreateBookmark}>
                <PlusIcon className="h-3.5 w-3.5 mr-1.5" />
                添加第一个书签
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {bookmarks.map((bm) => (
                <BookmarkCard
                  key={bm.id}
                  bookmark={bm}
                  onEdit={() => openEditBookmark(bm)}
                  onDelete={() => handleDeleteBookmark(bm.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 创建分类对话框 */}
      <Dialog open={createCategoryOpen} onOpenChange={setCreateCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建分类</DialogTitle>
            <DialogDescription>为你的书签创建一个分类</DialogDescription>
          </DialogHeader>
          <Input
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            placeholder="分类名称"
            onKeyDown={(e) => e.key === "Enter" && handleCreateCategory()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateCategoryOpen(false)}>取消</Button>
            <Button onClick={handleCreateCategory} disabled={!categoryName.trim()}>创建</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 书签编辑对话框 */}
      <Dialog open={bookmarkDialogOpen} onOpenChange={setBookmarkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingBookmark ? "编辑书签" : "新建书签"}</DialogTitle>
            <DialogDescription>
              {editingBookmark ? "修改书签信息" : "添加一个新的常用网站"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">名称</Label>
              <Input
                value={bookmarkName}
                onChange={(e) => setBookmarkName(e.target.value)}
                placeholder="如：GitHub"
                autoFocus
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">网址</Label>
              <Input
                value={bookmarkUrl}
                onChange={(e) => setBookmarkUrl(e.target.value)}
                placeholder="https://github.com"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">分类</Label>
              <Select
                value={bookmarkCategoryId || "none"}
                onValueChange={(v) => setBookmarkCategoryId(v === "none" ? null : v)}
              >
                <SelectTrigger>
                  <SelectValue>
                    {bookmarkCategoryId
                      ? categories.find((c) => c.id === bookmarkCategoryId)?.name || "选择分类"
                      : "无分类"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">无分类</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookmarkDialogOpen(false)}>取消</Button>
            <Button onClick={handleSaveBookmark} disabled={!bookmarkName.trim() || !bookmarkUrl.trim()}>
              {editingBookmark ? "保存" : "创建"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// 分类项组件
function CategoryItem({
  category,
  isSelected,
  onSelect,
  onRename,
  onDelete,
}: {
  category: Category;
  isSelected: boolean;
  onSelect: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(category.name);

  const handleRename = () => {
    if (editName.trim() && editName !== category.name) {
      onRename(editName.trim());
    }
    setEditing(false);
  };

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 py-1 pr-2 rounded-md group cursor-pointer",
        isSelected ? "bg-primary/10 text-primary" : "hover:bg-muted"
      )}
      style={{ paddingLeft: "12px" }}
    >
      <div className="flex items-center gap-1.5 flex-1 min-w-0" onClick={onSelect}>
        <FolderIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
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
          <span className="text-sm truncate flex-1">{category.name}</span>
        )}
        {category._count && (
          <span className="text-xs text-muted-foreground shrink-0">
            {category._count.bookmarks}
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
          <DropdownMenuItem onClick={() => {
            setEditing(true);
            setEditName(category.name);
          }}>
            重命名
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            删除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// 书签卡片组件
function BookmarkCard({
  bookmark,
  onEdit,
  onDelete,
}: {
  bookmark: BookmarkItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group relative flex flex-col rounded-lg border border-border bg-card p-3 transition-all hover:shadow-md hover:border-primary/30">
      <div className="flex items-start gap-2.5">
        {bookmark.icon ? (
          <img
            src={bookmark.icon}
            alt=""
            className="h-5 w-5 shrink-0 rounded mt-0.5"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <GlobeIcon className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
        )}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium truncate">{bookmark.name}</h3>
          <p className="text-xs text-muted-foreground truncate mt-0.5">{bookmark.url}</p>
        </div>
      </div>

      {bookmark.category && (
        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 mt-2 w-fit">
          {bookmark.category.name}
        </Badge>
      )}

      {/* 操作按钮 */}
      <div className="absolute top-2 right-2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => window.open(bookmark.url, "_blank")}
        >
          <ExternalLinkIcon className="h-3 w-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onEdit}>
          <PencilIcon className="h-3 w-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={onDelete}>
          <Trash2Icon className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
