import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// PUT /api/notes/[id]/tags - 更新笔记标签
export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/notes/[id]/tags">
) {
  const { id } = await ctx.params;
  const body = await request.json();
  const { tagNames } = body as { tagNames: string[] };

  if (!Array.isArray(tagNames)) {
    return Response.json({ error: "标签格式错误" }, { status: 400 });
  }

  const note = await prisma.note.findUnique({ where: { id } });
  if (!note) {
    return Response.json({ error: "笔记不存在" }, { status: 404 });
  }

  // 确保所有标签存在（不存在则创建）
  const tags = await Promise.all(
    tagNames.map((name: string) =>
      prisma.tag.upsert({
        where: { name: name.trim() },
        update: {},
        create: { name: name.trim() },
      })
    )
  );

  // 删除旧标签关联
  await prisma.noteTag.deleteMany({
    where: { noteId: id },
  });

  // 创建新标签关联
  if (tags.length > 0) {
    await prisma.noteTag.createMany({
      data: tags.map((tag: { id: string }) => ({
        noteId: id,
        tagId: tag.id,
      })),
    });
  }

  // 返回更新后的笔记
  const updated = await prisma.note.findUnique({
    where: { id },
    include: {
      tags: { include: { tag: true } },
    },
  });

  return Response.json(updated);
}
