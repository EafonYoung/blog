import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/folders - 获取所有文件夹（树形结构）
export async function GET() {
  const folders = await prisma.folder.findMany({
    include: {
      children: true,
      _count: { select: { notes: { where: { deletedAt: null } } } },
    },
    orderBy: { name: "asc" },
  });

  return Response.json(folders);
}

// POST /api/folders - 创建文件夹
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, parentId } = body;

  if (!name?.trim()) {
    return Response.json({ error: "文件夹名称不能为空" }, { status: 400 });
  }

  const folder = await prisma.folder.create({
    data: {
      name: name.trim(),
      parentId: parentId || null,
    },
  });

  return Response.json(folder, { status: 201 });
}
