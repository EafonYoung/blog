import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// PUT /api/bookmarks/[id] - 更新书签
export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const body = await request.json();
  const { name, url, categoryId } = body;

  const existing = await prisma.bookmark.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "书签不存在" }, { status: 404 });
  }

  // 如果 URL 变了，重新获取 favicon
  let icon = existing.icon;
  if (url && url !== existing.url) {
    try {
      const parsedUrl = new URL(url);
      icon = `https://www.google.com/s2/favicons?domain=${parsedUrl.hostname}&sz=64`;
    } catch {
      icon = null;
    }
  }

  const bookmark = await prisma.bookmark.update({
    where: { id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
      ...(url !== undefined && { url: url.trim() }),
      ...(categoryId !== undefined && { categoryId: categoryId || null }),
      icon,
    },
    include: {
      category: { select: { id: true, name: true } },
    },
  });

  return Response.json(bookmark);
}

// DELETE /api/bookmarks/[id] - 删除书签
export async function DELETE(
  _request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;

  await prisma.bookmark.delete({
    where: { id },
  });

  return Response.json({ success: true });
}
