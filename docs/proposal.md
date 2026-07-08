# 个人开发者网站 — 需求提案文档

## 1. 项目概述

一个面向个人使用的开发者工具网站，主要提供三大功能：**技术笔记管理**（含 AI 智能格式化）、**开发效率小工具**、**常用网站收录**。网站仅个人使用，无需用户注册/登录系统。

---

## 2. 技术选型

| 项目       | 选型                          | 说明                                     |
| ---------- | ----------------------------- | ---------------------------------------- |
| 前端框架   | Next.js (App Router)          | React 全栈框架，支持 SSR/SSG             |
| UI 组件库  | shadcn/ui + Tailwind CSS      | 现代化组件，原生支持暗色主题，高度可定制 |
| 数据库     | PostgreSQL                    | 通过 Prisma ORM 操作                     |
| 编辑器     | Markdown 编辑器               | 左侧编辑、右侧实时预览                   |
| 主题       | 亮色 / 暗色双主题             | 支持手动切换                             |
| 部署方式   | 自托管服务器                  | Docker 容器化部署                        |

---

## 3. 功能模块

### 3.1 技术笔记

#### 3.1.1 核心功能

- **Markdown 编辑**：使用 Markdown 语法撰写笔记，左侧编辑器 + 右侧实时预览
- **代码片段**：支持在笔记中插入多语言代码块，具备语法高亮
- **图片插入**：支持上传图片，图片存储在服务器本地目录中
- **文件夹目录**：笔记可按文件夹层级组织（支持嵌套文件夹）
- **标签系统**：每篇笔记可打多个标签，支持按标签筛选
- **全文搜索**：支持按标题、正文内容、标签进行搜索
- **笔记导出**：支持将笔记导出为 Markdown (.md) 文件和 PDF 文件

#### 3.1.2 笔记操作

- 新建笔记（选择或创建文件夹）
- 编辑笔记（Markdown 编辑 + 实时预览）
- 删除笔记（软删除，可回收）
- 移动笔记（更改所属文件夹）
- 添加/移除标签
- **发布到门户**：笔记编辑器工具栏提供「发布」开关，控制是否在 www.eafon.net 公开展示

#### 3.1.4 门户发布规则

- 默认 `published = false`，笔记仅存在于 DevHub 后台
- 开启发布后，`published = true`；首次发布时写入 `publishedAt`
- 撤回发布时 `published = false`，`publishedAt` 保留记录
- 笔记列表对已发布笔记显示「已发布」标识
- www 门户仅读取 `published = true` 且未软删除的笔记

#### 3.1.5 数据模型（笔记）

```
Folder {
  id: UUID
  name: String
  parentId: UUID? (自引用，支持嵌套)
  createdAt: DateTime
  updatedAt: DateTime
}

Note {
  id: UUID
  title: String
  content: Text (Markdown 原文)
  folderId: UUID -> Folder
  published: Boolean (是否发布到 www.eafon.net，默认 false)
  publishedAt: DateTime? (首次发布时间，撤回后保留)
  createdAt: DateTime
  updatedAt: DateTime
  deletedAt: DateTime? (软删除)
}

Tag {
  id: UUID
  name: String (唯一)
}

NoteTag {
  noteId: UUID -> Note
  tagId: UUID -> Tag
}

Image {
  id: UUID
  noteId: UUID -> Note
  filename: String
  path: String (服务器存储路径)
  createdAt: DateTime
}
```

---

### 3.2 AI 智能格式化

笔记编辑器内置 AI 格式化功能，用户可将格式杂乱的文本自动整理为结构清晰的 Markdown 文档。大模型由用户自行接入，支持国内主流 LLM 提供商。

#### 3.2.1 核心功能

- **格式化范围**：支持选中文本局部格式化，也支持一键格式化整篇笔记
- **预览确认**：格式化结果以双栏预览（左侧原文 / 右侧结果）方式呈现，用户确认后再替换
- **提供商切换**：通过设置页配置，支持多个国内主流 LLM 提供商

#### 3.2.2 支持的模型提供商

所有提供商均使用 OpenAI 兼容 API 格式（`/v1/chat/completions`），无需适配层。

| 提供商       | Base URL                                              | 默认模型          |
| ------------ | ----------------------------------------------------- | ----------------- |
| DeepSeek     | `https://api.deepseek.com/v1`                         | `deepseek-chat`   |
| 通义千问     | `https://dashscope.aliyuncs.com/compatible-mode/v1`   | `qwen-plus`       |
| Kimi         | `https://api.moonshot.cn/v1`                          | `moonshot-v1-8k`  |
| 豆包         | `https://ark.cn-beijing.volces.com/api/v3`            | `doubao-pro-32k`  |
| MiniMax      | `https://api.minimax.chat/v1`                         | `abab6.5s-chat`   |
| GLM (智谱)   | `https://open.bigmodel.cn/api/paas/v4`                | `glm-4-flash`     |

#### 3.2.3 接入配置

- 配置入口：侧边栏底部「设置」页面
- 配置存储：数据库单行记录（切换提供商时重新填写）
- 配置字段：提供商、API Key（加密存储）、Base URL、模型名称
- 连通性测试：保存后可点击「测试连通性」验证 API 是否可用
- API Key 安全：前端展示脱敏（仅显示前 4 位 + ****），API 调用在服务端完成

#### 3.2.4 数据模型（AI 配置）

```
AiSetting {
  id: Int (固定为 1，单行配置)
  provider: String (提供商标识: deepseek / qwen / kimi / doubao / minimax / glm)
  apiKey: String
  baseUrl: String
  model: String
  updatedAt: DateTime
}
```

---

### 3.3 开发效率小工具

所有工具均为纯前端实现，无需后端参与。

#### 3.2.1 JSON 格式化

- 输入 JSON 文本，自动格式化/压缩
- 语法错误提示
- 支持自定义缩进（2空格 / 4空格 / Tab）

#### 3.2.2 URL 编码 / 解码

- 输入文本，进行 URL Encode 或 Decode
- 显示转换结果，一键复制

#### 3.2.3 哈希与 Base64

- **MD5**：计算文本的 MD5 哈希值
- **SHA-1**：计算文本的 SHA-1 哈希值
- **SHA-256**：计算文本的 SHA-256 哈希值
- **SHA-512**：计算文本的 SHA-512 哈希值
- **Base64 编码 / 解码**：文本与 Base64 互转

---

### 3.4 常用网站收录（书签管理）

#### 3.4.1 核心功能

- **快速新建**：点击「+ 新建」按钮 → 输入网址 + 名称 → 保存
- **分类管理**：书签可放入自定义分类中（如「开发」「设计」「学习」等）
- **展示方式**：卡片式或列表式展示，显示网站名称、网址、分类
- **自动 favicon**：通过 Google Favicon API 自动抓取并显示目标网站图标
- **编辑/删除**：支持修改书签信息和删除书签

#### 3.4.2 数据模型（书签）

```
BookmarkCategory {
  id: UUID
  name: String
  order: Int (排序)
  createdAt: DateTime
}

Bookmark {
  id: UUID
  name: String (网站名称)
  url: String (网址)
  categoryId: UUID? -> BookmarkCategory (可选分类)
  icon: String? (网站图标 URL，可自动抓取)
  createdAt: DateTime
  updatedAt: DateTime
}
```

---

## 4. 页面结构

```
/                    → 首页（导航入口 / 最近笔记 / 快捷工具）
/notes               → 笔记列表（文件夹树 + 笔记列表 + 搜索）
/notes/[id]          → 笔记详情 / 编辑页
/tools               → 工具集合页（入口卡片）
/tools/json          → JSON 格式化工具
/tools/url           → URL 编码/解码工具
/tools/hash          → 哈希 & Base64 工具
/bookmarks           → 书签管理页
/settings            → 设置页（门户配置 + AI 配置管理）
```

---

## 5. 非功能性需求

| 项目       | 要求                                                   |
| ---------- | ------------------------------------------------------ |
| 响应式     | 支持桌面端和移动端浏览（以桌面端为主）                 |
| 主题       | 亮色 / 暗色双主题，手动切换                           |
| 性能       | 页面首屏加载 < 2s，工具页面即时响应                    |
| 部署       | Docker 容器化，支持 docker-compose 一键启动            |
| 安全       | 图片上传限制文件类型和大小，防止恶意文件               |

---

## 6. 已确认补充需求

| 项目               | 决策                                                           |
| ------------------ | -------------------------------------------------------------- |
| UI 组件库          | shadcn/ui + Tailwind CSS                                       |
| 书签 favicon       | 自动抓取（通过 Google Favicon API 或类似服务）                 |
| 笔记导出           | 支持导出为 Markdown (.md) 和 PDF (.pdf) 文件                   |
| 首页布局           | 综合仪表盘：展示最近更新的笔记、工具快捷入口、常用书签         |
| AI 智能格式化   | 支持国内 6 大 LLM（DeepSeek/千问/Kimi/豆包/MiniMax/GLM），通过设置页自行接入，配置存数据库 |
| 门户联动           | 配套 www.eafon.net 个人门户，笔记可发布到门户公开展示                         |
| 门户首页文案       | 设置页可编辑 `hero.title` / `hero.subtitle`，存 `SiteConfig` 表，www 只读展示 |

---

## 9. 门户联动（www.eafon.net）

blog（DevHub）作为内容管理后台，www 作为面向公众的只读展示站点。两者共用 PostgreSQL 数据库。

### 9.1 笔记发布到门户

| 项 | 说明 |
| --- | --- |
| 入口 | 笔记编辑页工具栏「发布」按钮（地球图标） |
| API | `PUT /api/notes/[id]`，body 含 `{ published: boolean }` |
| 列表标识 | 笔记列表标题旁显示「已发布」徽章 |
| 门户过滤 | www 仅查询 `published = true AND deletedAt IS NULL` |

### 9.2 门户首页文案（SiteConfig）

| 配置键 | 说明 | 默认值 |
| --- | --- | --- |
| `hero.title` | www 首页大标题 | `Eafon` |
| `hero.subtitle` | www 首页副标题 | `技术笔记与开发实践` |

- **配置入口**：设置页 →「门户站点（www.eafon.net）」卡片
- **API**：`GET /api/site-config`、`PUT /api/site-config`
- **存储**：`site_config` 表（key-value）
- **消费方**：www 项目只读查询，ISR 缓存刷新

### 9.3 数据模型（SiteConfig）

```
SiteConfig {
  id: Int (自增)
  key: String (唯一，如 hero.title)
  value: Text
  updatedAt: DateTime
}
```

---

## 7. 部署架构

### 7.1 环境信息

| 项目             | 说明                                                   |
| ---------------- | ------------------------------------------------------ |
| 服务器操作系统 | Ubuntu（已安装 Docker 29）                             |
| 容器编排       | Docker Compose                                         |
| 反向代理       | Nginx 1.27（容器化）                                    |
| HTTPS 证书     | Let's Encrypt（Certbot 容器自动申请和续签）              |
| 域名           | 已拥有，需手动配置 A 记录指向服务器 IP                  |
| 数据持久化路径 | `/data/project/blog/`                                  |

### 7.2 容器组成

```
blog-postgres    → PostgreSQL 16 数据库（健康检查确保就绪后启动应用）
blog-app         → Next.js 应用（多阶段构建，最小化镜像体积）
blog-nginx       → Nginx 反向代理（HTTP 自动重定向 HTTPS）
blog-certbot     → Certbot 证书自动续签（每 12 小时检查一次）
```

### 7.3 目录结构

```
deploy/
├── docker-compose.yml            # 服务编排配置
├── Dockerfile                    # Next.js 多阶段构建文件
├── init.sh                       # 首次部署初始化脚本
├── .env.example                  # 环境变量模板
└── nginx/
    ├── nginx.conf                # Nginx 主配置
    └── conf.d/
        └── app.conf.template     # 站点配置模板（自动替换域名变量）
```

### 7.4 持久化数据目录

```
/data/project/blog/
├── postgres/        # PostgreSQL 数据文件
├── uploads/         # 笔记上传的图片
└── certbot/
    ├── conf/        # Let's Encrypt 证书文件
    └── www/         # Certbot ACME 验证目录
```

### 7.5 部署流程

```bash
# 1. 复制环境变量模板并填写配置
cp deploy/.env.example deploy/.env
vim deploy/.env   # 填写域名、数据库密码、邮箱

# 2. 确保域名 A 记录已指向服务器 IP

# 3. 执行初始化脚本（自动创建目录、申请证书、启动服务、执行数据库迁移）
cd deploy && bash init.sh
```

---

## 8. 开发环境配置

### 8.1 开发环境信息

| 项目           | 说明                                                   |
| -------------- | ------------------------------------------------------ |
| 开发机操作系统 | macOS                                                   |
| 运行时         | Node.js 20+、npm/pnpm                                  |
| 数据库         | 内网已有的 PostgreSQL 实例（已有空库 `blog`）       |
| 环境变量文件 | 项目根目录 `.env.local`（Next.js 专用，自动加载，不提交到 Git） |

### 8.2 数据库连接配置

在项目根目录创建 `.env.local` 文件，配置 `DATABASE_URL`：

**场景 A：PostgreSQL 运行在本机**

```env
# .env.local
DATABASE_URL="postgresql://<用户名>:<密码>@localhost:5432/blog"
```

**场景 B：PostgreSQL 运行在内网其他机器**

```env
# .env.local
DATABASE_URL="postgresql://<用户名>:<密码>@<内网IP>:5432/blog"
```

参数说明：

| 参数       | 示例             | 说明                             |
| ---------- | ---------------- | -------------------------------- |
| `<用户名>` | `postgres`       | PostgreSQL 用户名                 |
| `<密码>`   | `mypassword`     | PostgreSQL 密码                   |
| `<内网IP>` | `192.168.1.100`  | 数据库所在机器的内网 IP（本机则填 localhost） |
| `5432`     | `5432`           | PostgreSQL 默认端口，如修改请替换 |
| `blog`     | `blog`           | 数据库名称                       |

### 8.3 环境变量文件说明

Next.js 会自动加载以下文件，优先级从高到低：

```
.env.local          ← 本地开发专用，优先级最高，不提交到 Git
.env.development    ← 开发环境默认配置（可选）
.env                ← 通用配置（可选）
```

> **注意**：`.env.local` 应已加入 `.gitignore`，不会被提交到代码仓库。每个人的本地数据库地址和密码不同，各自维护自己的 `.env.local` 即可。

### 8.4 本地开发启动流程

```bash
# 1. 安装依赖
npm install

# 2. 创建本地环境变量文件
cp .env.example .env.local
# 编辑 .env.local，填写 DATABASE_URL

# 3. 执行数据库迁移（创建表结构）
npx prisma migrate dev

# 4. 启动开发服务器
npm run dev
```

### 8.5 `.env.example` 模板（开发环境）

项目根目录提供 `.env.example`，包含所有必需的环境变量及注释：

```env
# 数据库连接（必填）
DATABASE_URL="postgresql://postgres:password@localhost:5432/blog"

# 网站地址（可选，开发时默认为 localhost）
NEXT_PUBLIC_SITE_URL="http://localhost:3000"

# 图片上传目录（可选，开发时默认为项目内 uploads 目录）
UPLOAD_DIR="./uploads"
```
