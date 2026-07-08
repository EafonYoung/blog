import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/notes/[id] - 获取单篇笔记详情
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/notes/[id]">
) {
  const { id } = await ctx.params;

  const note = await prisma.note.findUnique({
    where: { id },
    include: {
      folder: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
      images: true,
    },
  });

  if (!note) {
    return Response.json({ error: "笔记不存在" }, { status: 404 });
  }

  return Response.json(note);
}

// PUT /api/notes/[id] - 更新笔记
export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/notes/[id]">
) {
  const { id } = await ctx.params;
  const body = await request.json();
  const { title, content, folderId, published } = body;

  const existing = await prisma.note.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "笔记不存在" }, { status: 404 });
  }

  const data: {
    title?: string;
    content?: string;
    folderId?: string | null;
    published?: boolean;
    publishedAt?: Date | null;
  } = {};

  if (title !== undefined) data.title = title.trim();
  if (content !== undefined) data.content = content;
  if (folderId !== undefined) data.folderId = folderId || null;

  if (published !== undefined) {
    data.published = Boolean(published);
    if (published && !existing.publishedAt) {
      data.publishedAt = new Date();
    }
  }

  const note = await prisma.note.update({
    where: { id },
    data,
    include: {
      folder: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
    },
  });

  return Response.json(note);
}

// DELETE /api/notes/[id] - 软删除笔记
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/notes/[id]">
) {
  const { id } = await ctx.params;

  const existing = await prisma.note.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "笔记不存在" }, { status: 404 });
  }

  await prisma.note.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return Response.json({ success: true });
}
