import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const PORTAL_KEYS = ["hero.title", "hero.subtitle"] as const;

const DEFAULTS: Record<(typeof PORTAL_KEYS)[number], string> = {
  "hero.title": "Eafon",
  "hero.subtitle": "技术笔记与开发实践",
};

// GET /api/site-config - 获取门户站点配置
export async function GET() {
  const rows = await prisma.siteConfig.findMany({
    where: { key: { in: [...PORTAL_KEYS] } },
  });

  const config: Record<string, string> = { ...DEFAULTS };
  for (const row of rows) {
    config[row.key] = row.value;
  }

  return NextResponse.json({ config });
}

// PUT /api/site-config - 更新门户站点配置
export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { config } = body as { config?: Record<string, string> };

  if (!config || typeof config !== "object") {
    return NextResponse.json({ error: "配置格式错误" }, { status: 400 });
  }

  const updates = Object.entries(config).filter(([key]) =>
    PORTAL_KEYS.includes(key as (typeof PORTAL_KEYS)[number])
  );

  if (updates.length === 0) {
    return NextResponse.json({ error: "没有可更新的配置项" }, { status: 400 });
  }

  for (const [key, value] of updates) {
    if (typeof value !== "string" || !value.trim()) {
      return NextResponse.json(
        { error: `${key} 不能为空` },
        { status: 400 }
      );
    }

    await prisma.siteConfig.upsert({
      where: { key },
      update: { value: value.trim() },
      create: { key, value: value.trim() },
    });
  }

  return NextResponse.json({ success: true });
}
