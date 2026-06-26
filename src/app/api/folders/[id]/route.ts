import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// PUT /api/folders/[id] - 重命名/移动文件夹
export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/folders/[id]">
) {
  const { id } = await ctx.params;
  const body = await request.json();
  const { name, parentId } = body;

  if (name !== undefined && !name?.trim()) {
    return Response.json({ error: "文件夹名称不能为空" }, { status: 400 });
  }

  // 防止将文件夹移动到自身
  if (parentId === id) {
    return Response.json({ error: "不能将文件夹移动到自身" }, { status: 400 });
  }

  const folder = await prisma.folder.update({
    where: { id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
      ...(parentId !== undefined && { parentId: parentId || null }),
    },
  });

  return Response.json(folder);
}

// DELETE /api/folders/[id] - 删除文件夹（连同子笔记软删除）
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/folders/[id]">
) {
  const { id } = await ctx.params;

  // 获取文件夹及其所有子文件夹 ID
  const folderIds = await getFolderAndDescendantIds(id);

  // 软删除该文件夹树下的所有笔记
  await prisma.note.updateMany({
    where: { folderId: { in: folderIds } },
    data: { deletedAt: new Date() },
  });

  // 删除文件夹（从子到父）
  await prisma.folder.deleteMany({
    where: { id: { in: folderIds } },
  });

  return Response.json({ success: true });
}

// 递归获取文件夹及其所有后代 ID
async function getFolderAndDescendantIds(folderId: string): Promise<string[]> {
  const children = await prisma.folder.findMany({
    where: { parentId: folderId },
    select: { id: true },
  });

  const ids = [folderId];
  for (const child of children) {
    const descendantIds = await getFolderAndDescendantIds(child.id);
    ids.push(...descendantIds);
  }
  return ids;
}
