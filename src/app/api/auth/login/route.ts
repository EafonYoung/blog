import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import {
  SESSION_COOKIE,
  createSessionToken,
  getSessionCookieOptions,
} from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const username = body.username?.trim();
  const password = body.password;

  if (!username || !password) {
    return NextResponse.json({ error: "请输入用户名和密码" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "用户名或密码错误" }, { status: 401 });
  }

  const token = await createSessionToken({
    userId: user.id,
    username: user.username,
  });

  const response = NextResponse.json({
    user: { id: user.id, username: user.username },
  });
  response.cookies.set(
    SESSION_COOKIE,
    token,
    getSessionCookieOptions(process.env.NODE_ENV === "production")
  );
  return response;
}
