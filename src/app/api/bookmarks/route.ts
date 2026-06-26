import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/bookmarks - 获取所有书签
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const categoryId = searchParams.get("categoryId");

  const where: Record<string, unknown> = {};
  if (categoryId) {
    where.categoryId = categoryId;
  }

  const bookmarks = await prisma.bookmark.findMany({
    where,
    include: {
      category: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return Response.json(bookmarks);
}

// POST /api/bookmarks - 创建书签
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, url, categoryId } = body;

  if (!name?.trim() || !url?.trim()) {
    return Response.json({ error: "名称和网址不能为空" }, { status: 400 });
  }

  // 自动获取 favicon
  let icon: string | null = null;
  try {
    const parsedUrl = new URL(url);
    icon = `https://www.google.com/s2/favicons?domain=${parsedUrl.hostname}&sz=64`;
  } catch {
    // URL 格式不正确，不设置 icon
  }

  const bookmark = await prisma.bookmark.create({
    data: {
      name: name.trim(),
      url: url.trim(),
      categoryId: categoryId || null,
      icon,
    },
    include: {
      category: { select: { id: true, name: true } },
    },
  });

  return Response.json(bookmark, { status: 201 });
}
