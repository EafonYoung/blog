import { NextRequest } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

// POST /api/upload/image - 上传图片
export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const noteId = formData.get("noteId") as string | null;

  if (!file) {
    return Response.json({ error: "未选择文件" }, { status: 400 });
  }

  // 限制文件类型
  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return Response.json(
      { error: "不支持的文件类型，仅支持 JPG/PNG/GIF/WebP" },
      { status: 400 }
    );
  }

  // 限制文件大小 (5MB)
  const maxSize = 5 * 1024 * 1024;
  if (file.size > maxSize) {
    return Response.json({ error: "文件大小超过 5MB 限制" }, { status: 400 });
  }

  // 获取上传目录
  const uploadDir = process.env.UPLOAD_DIR || "./uploads";
  const absoluteUploadDir = join(/*turbopackIgnore: true*/ process.cwd(), uploadDir);

  // 确保目录存在
  await mkdir(absoluteUploadDir, { recursive: true });

  // 生成唯一文件名
  const ext = file.name.split(".").pop() || "png";
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = join(absoluteUploadDir, uniqueName);

  // 写入文件
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  await writeFile(filePath, buffer);

  // 返回图片 URL
  const imageUrl = `/api/uploads/${uniqueName}`;

  // 如果有 noteId，记录到数据库
  if (noteId) {
    const { prisma } = await import("@/lib/db");
    await prisma.image.create({
      data: {
        noteId,
        filename: file.name,
        path: uniqueName,
      },
    });
  }

  return Response.json({ url: imageUrl, filename: uniqueName });
}
