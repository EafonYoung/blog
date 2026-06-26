import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

// POST /api/notes/[id]/restore - 恢复已删除笔记
export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/notes/[id]/restore">
) {
  const { id } = await ctx.params;

  const note = await prisma.note.findUnique({ where: { id } });
  if (!note) {
    return Response.json({ error: "笔记不存在" }, { status: 404 });
  }

  if (!note.deletedAt) {
    return Response.json({ error: "笔记未被删除" }, { status: 400 });
  }

  const restored = await prisma.note.update({
    where: { id },
    data: { deletedAt: null },
  });

  return Response.json(restored);
}
