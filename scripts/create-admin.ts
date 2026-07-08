import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";

config();
config({ path: ".env.local", override: true });

const username = process.argv[2];
const password = process.argv[3];

if (!username || !password) {
  console.error("用法: npm run create-admin -- <用户名> <密码>");
  process.exit(1);
}

if (password.length < 8) {
  console.error("密码长度至少 8 位");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL 未配置");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.error(`用户 "${username}" 已存在`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.create({
    data: { username, passwordHash },
  });

  console.log(`管理员 "${username}" 创建成功`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
