# DevHub 技术栈架构文档

## 1. 项目概览

DevHub 是一个面向个人使用的全栈开发者工具站，提供技术笔记管理、开发效率工具和书签收藏三大核心功能。项目基于 Next.js App Router 构建，采用前后端一体化架构，通过 Docker 容器化部署到自托管 Ubuntu 服务器。

---

## 2. 技术栈总览

| 层级       | 技术                                | 版本        |
| ---------- | ----------------------------------- | ----------- |
| 框架       | Next.js (App Router + Turbopack)    | 16.2.9      |
| UI 库      | React                               | 19.2.4      |
| 类型系统   | TypeScript                          | ^5          |
| 样式方案   | Tailwind CSS + shadcn/ui            | ^4 / ^4.11  |
| 组件原语   | @base-ui/react                      | ^1.6.0      |
| 图标       | lucide-react                        | ^1.21.0     |
| 主题管理   | next-themes                         | ^0.4.6      |
| ORM        | Prisma                              | ^7.8.0      |
| 数据库     | PostgreSQL                          | 16          |
| 驱动适配   | @prisma/adapter-pg + pg             | ^7.8 / ^8.22|
| Markdown   | react-md-editor + react-markdown    | ^4.1 / ^10  |
| 代码高亮   | rehype-highlight                    | ^7.0.2      |
| PDF 导出   | Puppeteer                           | ^25.2.1     |
| 通知       | sonner                              | ^2.0.7      |
| 容器化     | Docker + Docker Compose             | —           |
| 反向代理   | Nginx                               | 1.27-alpine |
| 证书管理   | Certbot (Let's Encrypt)             | latest      |
| 构建运行时 | Node.js (Alpine)                    | 20          |

---

## 3. 系统架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        客户端 (Browser)                          │
│   React 组件 + Tailwind CSS + next-themes (亮色/暗色切换)       │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTPS (HTTP/2)
┌──────────────────────────▼──────────────────────────────────────┐
│                    Nginx 反向代理 (容器)                          │
│   • HTTP → HTTPS 301 重定向                                     │
│   • SSL/TLS 终止 (Let's Encrypt 证书)                           │
│   • 安全头 (X-Frame-Options, X-Content-Type-Options 等)         │
│   • WebSocket 升级支持                                           │
│   • Certbot ACME 验证路径透传                                    │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP :3000
┌──────────────────────────▼──────────────────────────────────────┐
│                  Next.js 应用 (容器)                              │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    App Router 页面层                          │ │
│  │  /             → 仪表盘首页                                  │ │
│  │  /notes        → 笔记列表 (文件夹树 + 搜索)                  │ │
│  │  /notes/[id]   → 笔记编辑 (Markdown 编辑器 + 预览)           │ │
│  │  /tools        → 工具集合入口                                 │ │
│  │  /tools/json   → JSON 格式化 (纯前端)                        │ │
│  │  /tools/url    → URL 编码/解码 (纯前端)                      │ │
│  │  /tools/hash   → 哈希 & Base64 (纯前端)                      │ │
│  │  /bookmarks    → 书签管理                                     │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    Route Handlers (API 层)                    │ │
│  │  /api/folders          → 文件夹 CRUD                         │ │
│  │  /api/notes            → 笔记 CRUD + 软删除/恢复             │ │
│  │  /api/notes/[id]/tags  → 笔记标签关联                         │ │
│  │  /api/notes/[id]/export→ 笔记导出 (MD / PDF)                 │ │
│  │  /api/tags             → 标签 CRUD                            │ │
│  │  /api/bookmarks        → 书签 CRUD                            │ │
│  │  /api/bookmark-categories → 书签分类 CRUD                     │ │
│  │  /api/upload/image     → 图片上传                             │ │
│  │  /api/uploads/[file]   → 图片访问                             │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    数据访问层                                  │ │
│  │  Prisma ORM → @prisma/adapter-pg → pg 驱动                   │ │
│  └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────────┘
                           │ TCP :5432
┌──────────────────────────▼──────────────────────────────────────┐
│                  PostgreSQL 16 (容器)                             │
│   7 张核心表：folders, notes, tags, note_tags,                   │
│   images, bookmark_categories, bookmarks                         │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. 前端架构

### 4.1 渲染策略

| 页面类型     | 渲染方式          | 说明                                          |
| ------------ | ----------------- | --------------------------------------------- |
| 工具页       | 纯客户端 (CSR)    | JSON 格式化、URL 编解码、哈希计算均在浏览器完成 |
| 笔记/书签页  | SSR + 客户端交互  | 初始数据由 Server Component 获取，交互由 Client Component 处理 |
| 布局         | Server Component  | 全局 Layout 包含侧边栏、主题切换、顶栏        |

### 4.2 组件体系

```
src/components/
├── app-sidebar.tsx          # 全局侧边栏 (可收缩, hover 展开, Tooltip)
├── theme-provider.tsx       # next-themes ThemeProvider 封装
├── theme-toggle.tsx         # 主题切换按钮 (亮色/暗色/跟随系统)
├── toaster.tsx              # 全局通知弹窗 (sonner)
├── notes/
│   ├── folder-tree.tsx      # 文件夹树形结构
│   ├── note-list.tsx        # 笔记列表
│   ├── tag-selector.tsx     # 标签选择器
│   └── dialogs.tsx          # 笔记相关弹窗 (新建/删除/移动)
└── ui/                      # shadcn/ui 基础组件
    ├── badge.tsx            # 徽章
    ├── button.tsx           # 按钮
    ├── card.tsx             # 卡片
    ├── dialog.tsx           # 对话框
    ├── dropdown-menu.tsx    # 下拉菜单
    ├── input.tsx            # 输入框
    ├── label.tsx            # 标签
    ├── scroll-area.tsx      # 滚动区域
    ├── select.tsx           # 选择器
    ├── separator.tsx        # 分隔线
    ├── sheet.tsx            # 抽屉面板
    ├── tabs.tsx             # 标签页
    ├── textarea.tsx         # 多行文本
    └── tooltip.tsx          # 提示气泡
```

**组件原语层**：shadcn/ui 基于 `@base-ui/react` 提供无障碍交互原语（Dialog、Dropdown、Select、Tooltip 等），通过 `render` prop（非 Radix 的 `asChild`）实现多态组件渲染。

### 4.3 样式体系

```
Tailwind CSS v4 + shadcn/ui CSS Variables
│
├── globals.css              # 全局样式入口
│   ├── @import "tailwindcss"
│   ├── @import "tw-animate-css"     # 动画
│   ├── @import "shadcn/tailwind.css"# shadcn 主题变量映射
│   └── CSS Variables (oklch 色彩空间)
│       ├── :root            # 亮色主题变量
│       └── .dark            # 暗色主题变量
│
└── 主题色彩设计
    ├── primary        → 蓝色调 (oklch hue 250)，主操作色
    ├── sidebar-accent → 淡蓝色调，侧边栏激活态
    ├── 工具卡片分色   → sky / emerald / violet 各自独立淡彩
    └── 其余           → 中性灰阶 (background, foreground, muted, border)
```

**主题切换流程**：
1. `next-themes` 在 `<html>` 元素上切换 `.dark` class
2. Tailwind CSS 通过 `@custom-variant dark (&:is(.dark *))` 匹配暗色变量
3. 支持三种模式：亮色 / 暗色 / 跟随系统 (`prefers-color-scheme`)

### 4.4 字体方案

通过 `next/font` 加载 Geist 字体族，实现零布局偏移 (CLS=0)：

| 变量                | 字体        | 用途         |
| ------------------- | ----------- | ------------ |
| `--font-sans`       | Geist       | 正文、UI 文本 |
| `--font-geist-mono` | Geist Mono  | 代码块、等宽内容 |

---

## 5. 后端架构

### 5.1 API 路由设计

所有 API 采用 Next.js Route Handlers 实现，RESTful 风格：

| 端点                            | 方法          | 功能                  |
| ------------------------------- | ------------- | --------------------- |
| `/api/folders`                  | GET, POST     | 获取文件夹树 / 创建   |
| `/api/folders/[id]`             | PATCH, DELETE  | 重命名 / 删除         |
| `/api/notes`                    | GET, POST     | 笔记列表(分页) / 创建 |
| `/api/notes/[id]`               | GET, PATCH, DELETE | 详情 / 编辑 / 软删除 |
| `/api/notes/[id]/restore`       | POST          | 从回收站恢复           |
| `/api/notes/[id]/tags`          | PUT           | 更新笔记标签           |
| `/api/notes/[id]/export`        | GET           | 导出 MD 或 PDF         |
| `/api/tags`                     | GET, POST     | 标签列表 / 创建        |
| `/api/bookmarks`                | GET, POST     | 书签列表 / 创建        |
| `/api/bookmarks/[id]`           | PATCH, DELETE  | 编辑 / 删除           |
| `/api/bookmark-categories`      | GET, POST     | 分类列表 / 创建        |
| `/api/bookmark-categories/[id]` | PATCH, DELETE  | 编辑 / 删除           |
| `/api/upload/image`             | POST          | 图片上传               |
| `/api/uploads/[filename]`       | GET           | 图片文件访问           |

### 5.2 数据访问层

```
src/lib/db.ts (Prisma Client 单例)
  └── prisma.config.ts (配置)
        ├── 加载 .env + .env.local (dotenv override)
        ├── schema: prisma/schema.prisma
        ├── migrations: prisma/migrations/
        └── datasource: DATABASE_URL 环境变量
```

**Prisma 7.x 特殊配置**：使用 `@prisma/adapter-pg` 适配器连接 PostgreSQL，而非 Prisma 内置驱动。在 `next.config.ts` 中需要将 `puppeteer`、`@prisma/adapter-pg`、`pg` 加入 `serverExternalPackages` 以避免 Turbopack 打包冲突。

### 5.3 数据库 Schema

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   folders   │────<│    notes    │>────│ note_tags   │
│             │     │             │     │             │
│ id (UUID)   │     │ id (UUID)   │     │ noteId (FK) │
│ name        │     │ title       │     │ tagId (FK)  │
│ parentId(FK)│     │ content     │     └──────┬──────┘
│ createdAt   │     │ folderId(FK)│            │
│ updatedAt   │     │ deletedAt   │     ┌──────▼──────┐
└─────────────┘     │ createdAt   │     │    tags     │
      │             │ updatedAt   │     │             │
      │ 自引用      └──────┬──────┘     │ id (UUID)   │
      │ (嵌套文件夹) │      │            │ name        │
                     │      │            └─────────────┘
              ┌──────▼──────┐
              │   images    │
              │             │
              │ id (UUID)   │
              │ noteId (FK) │
              │ filename    │
              │ path        │
              │ createdAt   │
              └─────────────┘

┌──────────────────────┐     ┌─────────────────┐
│ bookmark_categories  │────<│   bookmarks     │
│                      │     │                 │
│ id (UUID)            │     │ id (UUID)       │
│ name                 │     │ name            │
│ order                │     │ url             │
│ createdAt            │     │ categoryId (FK) │
└──────────────────────┘     │ icon            │
                             │ createdAt       │
                             │ updatedAt       │
                             └─────────────────┘
```

---

## 6. 部署架构

### 6.1 容器拓扑

```
┌────────────────────────────────────────────────────────┐
│                   Docker Compose 编排                    │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ blog-nginx   │  │  blog-app    │  │blog-postgres │  │
│  │ nginx:1.27   │─>│  Node.js 20  │─>│ PostgreSQL 16│  │
│  │ :80, :443    │  │  :3000       │  │  :5432       │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                          │
│  ┌──────────────┐                                       │
│  │ blog-certbot │  证书自动续签 (每 12 小时)             │
│  │ certbot      │                                       │
│  └──────────────┘                                       │
│                                                          │
│  网络: blog-network (bridge)                             │
└────────────────────────────────────────────────────────┘
```

### 6.2 构建流程 (三阶段 Dockerfile)

```
阶段 1: deps        → 安装依赖 (自动识别 npm/yarn/pnpm)
阶段 2: builder     → prisma generate + next build
阶段 3: runner      → 最小化生产镜像 (standalone output)
                       非 root 用户 (nextjs:nodejs) 运行
```

### 6.3 持久化存储

```
/data/project/blog/           # 服务器持久化根目录
├── postgres/                 # PostgreSQL 数据文件
├── uploads/                  # 笔记图片上传
└── certbot/
    ├── conf/                 # Let's Encrypt 证书
    └── www/                  # ACME 验证目录
```

### 6.4 启动依赖顺序

```
postgres (健康检查通过) → app → nginx
certbot (独立运行，无依赖)
```

---

## 7. 开发环境

### 7.1 本地开发

| 项目       | 配置                                              |
| ---------- | ------------------------------------------------- |
| 运行时     | Node.js 20+ (fnm 管理)                           |
| 包管理器   | pnpm 11.x                                        |
| 数据库     | 内网 PostgreSQL (Docker 容器 `deploy/dev-db/`)    |
| 环境变量   | `.env.local` (Next.js 自动加载，不提交 Git)       |
| 开发服务器 | `pnpm dev` → Turbopack 热更新，端口 3000          |

### 7.2 目录结构

```
blog/
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── layout.tsx           # 全局布局 (侧边栏 + 主题 + 顶栏)
│   │   ├── page.tsx             # 仪表盘首页
│   │   ├── globals.css          # 全局样式 + 主题变量
│   │   ├── notes/               # 笔记页面
│   │   │   ├── page.tsx         # 笔记列表
│   │   │   └── [id]/page.tsx   # 笔记编辑
│   │   ├── tools/               # 工具页面
│   │   │   ├── page.tsx         # 工具入口
│   │   │   ├── json/page.tsx   # JSON 格式化
│   │   │   ├── url/page.tsx    # URL 编码/解码
│   │   │   └── hash/page.tsx   # 哈希 & Base64
│   │   ├── bookmarks/page.tsx   # 书签管理
│   │   └── api/                 # Route Handlers
│   │       ├── folders/         # 文件夹 API
│   │       ├── notes/           # 笔记 API (含导出/恢复/标签)
│   │       ├── tags/            # 标签 API
│   │       ├── bookmarks/       # 书签 API
│   │       ├── bookmark-categories/ # 书签分类 API
│   │       └── upload/          # 图片上传 API
│   ├── components/              # React 组件
│   │   ├── app-sidebar.tsx      # 可收缩侧边栏 (hover 展开)
│   │   ├── theme-provider.tsx   # 主题 Provider
│   │   ├── theme-toggle.tsx     # 主题切换
│   │   ├── toaster.tsx          # 通知组件
│   │   ├── notes/               # 笔记专用组件
│   │   └── ui/                  # shadcn/ui 基础组件
│   ├── lib/
│   │   ├── db.ts                # Prisma Client 单例
│   │   └── utils.ts             # 工具函数 (cn = clsx + twMerge)
│   └── generated/prisma/        # Prisma 生成的类型安全客户端
├── prisma/
│   ├── schema.prisma            # 数据库模型定义 (7 个表)
│   └── migrations/              # 数据库迁移文件
├── prisma.config.ts             # Prisma 配置 (dotenv 加载)
├── next.config.ts               # Next.js 配置 (serverExternalPackages)
├── deploy/                      # 生产部署文件
│   ├── docker-compose.yml       # 4 容器编排
│   ├── Dockerfile               # 三阶段构建
│   ├── init.sh                  # 初始化脚本
│   └── nginx/                   # Nginx 配置
├── docs/
│   └── proposal.md              # 需求文档
└── .env.local                   # 本地环境变量 (Git 忽略)
```

---

## 8. 关键技术方案

### 8.1 Markdown 编辑与预览

- **编辑器**：`@uiw/react-md-editor` — 左侧编辑区 + 右侧实时预览
- **渲染器**：`react-markdown` + `remark-gfm`（支持表格、任务列表等 GFM 扩展）
- **代码高亮**：`rehype-highlight` 为代码块提供语法着色

### 8.2 笔记导出

- **Markdown 导出**：直接返回 `content` 字段原文，设置 `Content-Disposition` 响应头
- **PDF 导出**：使用 Puppeteer (Headless Chrome) 将 Markdown 渲染后的 HTML 转为 PDF，通过 `serverExternalPackages` 排除 Turbopack 打包

### 8.3 哈希计算

- **SHA-1 / SHA-256 / SHA-512**：使用浏览器原生 Web Crypto API (`crypto.subtle.digest`)
- **MD5**：使用 `js-md5` 库（Web Crypto 不支持 MD5）
- **Base64**：使用 `btoa()` / `atob()` 原生函数

### 8.4 侧边栏交互

- 默认收缩至 64px，仅显示图标
- `onMouseEnter` / `onMouseLeave` 事件控制展开/收缩
- 收缩状态下通过 Tooltip 显示导航项文字
- CSS `transition-all duration-300` 实现平滑动画

### 8.5 图片存储

- 上传的图片保存到 `/data/project/blog/uploads/`（生产环境通过 Docker volume 挂载）
- 通过 `/api/uploads/[filename]` Route Handler 提供图片访问
- 图片元数据（文件名、路径）存储在 `images` 表中，关联笔记
