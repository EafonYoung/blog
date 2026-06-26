import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/notes - 获取笔记列表（支持筛选）
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const folderId = searchParams.get("folderId");
  const tag = searchParams.get("tag");
  const search = searchParams.get("search");
  const includeDeleted = searchParams.get("includeDeleted") === "true";
  const limit = searchParams.get("limit");

  const where: Record<string, unknown> = {};

  // 软删除筛选
  if (!includeDeleted) {
    where.deletedAt = null;
  }

  // 文件夹筛选
  if (folderId) {
    where.folderId = folderId;
  }

  // 标签筛选
  if (tag) {
    where.tags = {
      some: {
        tag: { name: tag },
      },
    };
  }

  // 全文搜索（标题+内容）
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { content: { contains: search, mode: "insensitive" } },
    ];
  }

  const notes = await prisma.note.findMany({
    where,
    include: {
      folder: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { updatedAt: "desc" },
    ...(limit && { take: Number(limit) }),
  });

  return Response.json(notes);
}

// POST /api/notes - 创建笔记
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { title, content, folderId } = body;

  if (!title?.trim()) {
    return Response.json({ error: "笔记标题不能为空" }, { status: 400 });
  }

  const note = await prisma.note.create({
    data: {
      title: title.trim(),
      content: content || "",
      folderId: folderId || null,
    },
    include: {
      folder: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
    },
  });

  return Response.json(note, { status: 201 });
}
