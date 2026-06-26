import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// PUT /api/bookmark-categories/[id] - 更新分类
export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const body = await request.json();
  const { name } = body;

  if (name !== undefined && !name?.trim()) {
    return Response.json({ error: "分类名称不能为空" }, { status: 400 });
  }

  const category = await prisma.bookmarkCategory.update({
    where: { id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
    },
  });

  return Response.json(category);
}

// DELETE /api/bookmark-categories/[id] - 删除分类（书签保留，分类置空）
export async function DELETE(
  _request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;

  // 将该分类下的书签的 categoryId 置为 null
  await prisma.bookmark.updateMany({
    where: { categoryId: id },
    data: { categoryId: null },
  });

  await prisma.bookmarkCategory.delete({
    where: { id },
  });

  return Response.json({ success: true });
}
