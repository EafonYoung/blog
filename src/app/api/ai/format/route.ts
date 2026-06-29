import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const SYSTEM_PROMPT = `你是一个专业的文本整理助手。用户会给你一段格式杂乱的文本内容，你需要将其整理成结构清晰、可读性强的 Markdown 文档。

整理规则：
1. 保留原文所有信息，不增删内容
2. 使用合适的 Markdown 语法：标题（#）、列表（- / 1.）、代码块（\`\`\`）、引用（>）、粗体（**）、表格等
3. 根据内容逻辑添加合理的标题层级
4. 流程性内容按从上至下的顺序保持原样
5. 代码片段用正确的语言标记代码块
6. 确保输出是合法的 Markdown 格式

只输出整理后的 Markdown 内容，不要添加任何额外说明。`;

export async function POST(request: NextRequest) {
  const setting = await prisma.aiSetting.findUnique({ where: { id: 1 } });
  if (!setting) {
    return NextResponse.json(
      { error: "未配置 AI 服务，请先到设置页面配置" },
      { status: 400 }
    );
  }

  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== "string") {
    return NextResponse.json(
      { error: "缺少 content 参数" },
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
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { error: `AI 服务请求失败: ${response.status}`, detail: errorText },
        { status: 502 }
      );
    }

    const data = await response.json();
    const result = data.choices?.[0]?.message?.content;

    if (!result) {
      return NextResponse.json(
        { error: "AI 服务返回为空" },
        { status: 502 }
      );
    }

    return NextResponse.json({ result });
  } catch (err) {
    return NextResponse.json(
      { error: `网络错误: ${err instanceof Error ? err.message : "未知错误"}` },
      { status: 500 }
    );
  }
}
