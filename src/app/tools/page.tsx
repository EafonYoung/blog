import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Braces, Link2, Hash } from "lucide-react";

const tools = [
  {
    href: "/tools/json",
    title: "JSON 格式化",
    description: "格式化、压缩 JSON 文本，支持自定义缩进，语法错误提示",
    icon: Braces,
    iconBg: "bg-sky-100 dark:bg-sky-900/30",
    iconColor: "text-sky-600 dark:text-sky-400",
    cardTint: "hover:border-sky-300 dark:hover:border-sky-700",
  },
  {
    href: "/tools/url",
    title: "URL 编码 / 解码",
    description: "对文本进行 URL Encode 或 Decode，一键复制结果",
    icon: Link2,
    iconBg: "bg-emerald-100 dark:bg-emerald-900/30",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    cardTint: "hover:border-emerald-300 dark:hover:border-emerald-700",
  },
  {
    href: "/tools/hash",
    title: "哈希 & Base64",
    description: "MD5、SHA-1、SHA-256、SHA-512 哈希计算，Base64 编码/解码",
    icon: Hash,
    iconBg: "bg-violet-100 dark:bg-violet-900/30",
    iconColor: "text-violet-600 dark:text-violet-400",
    cardTint: "hover:border-violet-300 dark:hover:border-violet-700",
  },
];

export default function ToolsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">开发工具</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link key={tool.href} href={tool.href}>
              <Card
                className={`h-full transition-all hover:shadow-md cursor-pointer ${tool.cardTint}`}
              >
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${tool.iconBg} ${tool.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{tool.title}</CardTitle>
                  </div>
                  <CardDescription>{tool.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
