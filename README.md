# 教材文库

中文教材数字馆，基于 Nuxt 4 构建，支持小学、初中、高中、大学教材的在线阅读与下载。

## 环境要求

- Node.js 20.12+（扫描脚本使用 `process.loadEnvFile`）
- pnpm

## 配置

复制环境变量示例并修改：

```bash
cp .env.example .env
```

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `NUXT_BOOKS_DIR` | 本地 ChinaTextbook 教材目录（PDF 根目录） | `I:\textbook\ChinaTextbook` |
| `NUXT_DATA_DIR` | 索引与封面输出目录，相对于启动时的工作目录 | `.data` |
| `NUXT_PUBLIC_SITE_URL` | 站点公网地址，用于 canonical、sitemap、robots、Open Graph | `https://textbook.qiuyun.dev` |
| `NUXT_PUBLIC_UMAMI_SCRIPT_URL` | Umami 脚本地址，留空则不启用统计 | 空 |
| `NUXT_PUBLIC_UMAMI_WEBSITE_ID` | Umami 站点 ID | 空 |
| `SCAN_CONCURRENCY` | 扫描脚本并发数 | `8` |

> 开发配置 `DEV_PORT`、`DEV_HOST`、`DEV_ALLOWED_HOSTS`、`DEVTOOLS_ENABLED` 仅影响 `pnpm dev`，修改后需重启。

## 本地开发

```bash
pnpm install
pnpm dev
```

`pnpm dev` 前会自动执行 `scripts/scan-books.mjs` 生成教材索引；也可单独执行：

```bash
pnpm scan                  # 增量扫描，生成 .data/catalog.json、封面与章节目录
node scripts/scan-books.mjs --force     # 忽略缓存，全量重新生成
node scripts/scan-books.mjs --no-covers # 跳过封面生成
```

扫描脚本会自动读取项目根目录的 `.env`；如果 shell 中已设置同名环境变量，则以 shell 环境变量为准。

## 打包

生产构建前需确保 `.data/catalog.json` 已生成（`pnpm build` 不会自动扫描）：

```bash
pnpm install --frozen-lockfile
pnpm scan
pnpm build
```

构建产物位于 `.output/`，包含可直接运行的服务端代码与静态资源。

## 部署

生产环境需要以下三类文件/目录：

- `.output/`：构建产物
- `.data/`：扫描生成的 `catalog.json`、`covers/`、`outlines/`
- 教材 PDF 目录（由 `NUXT_BOOKS_DIR` 指定，可放在任意位置，需对运行用户可读）

> 生产服务**不会自动读取 `.env`**，必须通过系统环境变量、容器或进程管理器注入。`NUXT_DATA_DIR` 为相对路径时基于启动进程的工作目录解析，建议使用绝对路径或在项目根目录启动。

### 直接运行

```bash
NUXT_BOOKS_DIR=/data/ChinaTextbook \
NUXT_DATA_DIR=/srv/china-textbook/.data \
NUXT_PUBLIC_SITE_URL=https://textbook.qiuyun.dev \
PORT=3001 HOST=0.0.0.0 \
node .output/server/index.mjs
```

Windows PowerShell：

```powershell
$env:NUXT_BOOKS_DIR = 'D:\Data\servers\textbook\ChinaTextbook'
$env:NUXT_DATA_DIR = 'D:\Codes\trea_projects\china-textbook-nuxt\.data'
$env:PORT = '3001'
$env:HOST = '0.0.0.0'
node .output\server\index.mjs
```

### 反向代理（Nginx 示例）

```nginx
server {
    listen 80;
    server_name textbook.qiuyun.dev;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;   # 教材 PDF 流式输出
    }
}
```

### 更新部署

```bash
git pull
pnpm install --frozen-lockfile
pnpm scan      # 教材有增删时执行，更新 catalog.json 与封面
pnpm build
# 重启 node .output/server/index.mjs 进程
```

`catalog.json` 会在文件修改时间变化时自动重新读取，无需重启服务即可感知新索引。
