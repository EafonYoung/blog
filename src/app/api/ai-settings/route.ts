import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// 获取 AI 配置（apiKey 脱敏）
export async function GET() {
  const setting = await prisma.aiSetting.findUnique({ where: { id: 1 } });
  if (!setting) {
    return NextResponse.json({ configured: false });
  }
  return NextResponse.json({
    configured: true,
    provider: setting.provider,
    baseUrl: setting.baseUrl,
    model: setting.model,
    apiKeyPreview: setting.apiKey.slice(0, 4) + "****",
  });
}

// 保存/更新 AI 配置
export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { provider, apiKey, baseUrl, model } = body;

  if (!provider || !apiKey || !baseUrl || !model) {
    return NextResponse.json(
      { error: "所有字段均为必填" },
      { status: 400 }
    );
  }

  const setting = await prisma.aiSetting.upsert({
    where: { id: 1 },
    update: { provider, apiKey, baseUrl, model },
    create: { id: 1, provider, apiKey, baseUrl, model },
  });

  return NextResponse.json({ success: true, provider: setting.provider });
}
