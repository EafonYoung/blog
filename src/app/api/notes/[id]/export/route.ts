import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import puppeteer from "puppeteer";

// GET /api/notes/[id]/export - 导出笔记（?format=md 或 ?format=pdf）
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/notes/[id]/export">
) {
  const { id } = await ctx.params;
  const format = request.nextUrl.searchParams.get("format") || "md";

  const note = await prisma.note.findUnique({
    where: { id },
    include: {
      tags: { include: { tag: true } },
    },
  });

  if (!note) {
    return Response.json({ error: "笔记不存在" }, { status: 404 });
  }

  if (format === "md") {
    const mdContent = `# ${note.title}\n\n${note.content}`;
    return new Response(mdContent, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(note.title)}.md"`,
      },
    });
  }

  if (format === "pdf") {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${note.title}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 40px; line-height: 1.6; }
          h1 { color: #333; border-bottom: 1px solid #eee; padding-bottom: 10px; }
          pre { background: #f5f5f5; padding: 16px; border-radius: 6px; overflow-x: auto; }
          code { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; font-size: 0.9em; }
          pre code { background: none; padding: 0; }
          img { max-width: 100%; }
        </style>
      </head>
      <body>
        <h1>${note.title}</h1>
        <div>${note.content}</div>
      </body>
      </html>
    `;

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({
      format: "A4",
      margin: { top: "20mm", bottom: "20mm", left: "15mm", right: "15mm" },
    });
    await browser.close();

    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(note.title)}.pdf"`,
      },
    });
  }

  return Response.json({ error: "不支持的导出格式" }, { status: 400 });
}
