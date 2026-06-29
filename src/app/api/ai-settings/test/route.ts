import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// 测试 AI 配置连通性
export async function POST() {
  const setting = await prisma.aiSetting.findUnique({ where: { id: 1 } });
  if (!setting) {
    return NextResponse.json(
      { error: "未配置 AI 服务" },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(`${setting.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${setting.apiKey}`,
      },
      body: JSON.stringify({
        model: setting.model,
        messages: [{ role: "user", content: "Hello" }],
        max_tokens: 5,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { error: `API 请求失败: ${response.status}`, detail: errorText },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, message: "连接成功" });
  } catch (err) {
    return NextResponse.json(
      { error: `网络错误: ${err instanceof Error ? err.message : "未知错误"}` },
      { status: 500 }
    );
  }
}
