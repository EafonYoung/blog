import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/bookmark-categories - 获取所有书签分类
export async function GET() {
  const categories = await prisma.bookmarkCategory.findMany({
    include: {
      _count: { select: { bookmarks: true } },
    },
    orderBy: { order: "asc" },
  });

  return Response.json(categories);
}

// POST /api/bookmark-categories - 创建书签分类
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name } = body;

  if (!name?.trim()) {
    return Response.json({ error: "分类名称不能为空" }, { status: 400 });
  }

  // 获取当前最大 order 值
  const maxOrder = await prisma.bookmarkCategory.aggregate({
    _max: { order: true },
  });

  const category = await prisma.bookmarkCategory.create({
    data: {
      name: name.trim(),
      order: (maxOrder._max.order ?? 0) + 1,
    },
  });

  return Response.json(category, { status: 201 });
}

// PUT /api/bookmark-categories - 批量更新分类排序
export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { orders } = body as { orders: { id: string; order: number }[] };

  if (!Array.isArray(orders)) {
    return Response.json({ error: "排序数据格式错误" }, { status: 400 });
  }

  await prisma.$transaction(
    orders.map((item) =>
      prisma.bookmarkCategory.update({
        where: { id: item.id },
        data: { order: item.order },
      })
    )
  );

  return Response.json({ success: true });
}
