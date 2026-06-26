import { prisma } from "@/lib/db";

// GET /api/tags - 获取所有标签
export async function GET() {
  const tags = await prisma.tag.findMany({
    include: {
      _count: { select: { notes: true } },
    },
    orderBy: { name: "asc" },
  });

  return Response.json(tags);
}
