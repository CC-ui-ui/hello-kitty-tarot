# Cloudflare Worker — 豆包 AI 代理

解决浏览器直连火山方舟时的 **CORS** 问题；可选将 API Key 存在 Worker 环境变量，避免暴露在浏览器。

## 前置条件

1. [Cloudflare 账号](https://dash.cloudflare.com/)（免费即可）
2. Node.js 18+

## 部署步骤

```bash
cd tarot-kitty/worker
npm install -g wrangler   # 或 npx wrangler
wrangler login

# 模式 A：Key 存在 Worker（推荐）
wrangler secret put ARK_API_KEY
wrangler secret put ARK_MODEL_ID    # 例如 ep-20241114133215-xxxxx

# 限制允许的前端域名（逗号分隔，留空则允许任意 Origin）
wrangler secret put ALLOWED_ORIGINS
# 示例：https://yourname.github.io,http://127.0.0.1:8080

wrangler deploy
```

部署成功后终端会输出 URL，例如：

```
https://kitty-tarot-doubao-proxy.your-subdomain.workers.dev
```

## 前端配置

打开网站 → **豆包 AI 设置**：

| 字段 | 模式 A（Worker 存 Key） | 模式 B（浏览器 BYOK） |
|------|-------------------------|------------------------|
| API 地址 | Worker URL | Worker URL |
| API Key | 留空 | 填写 ARK_API_KEY |
| 接入点 ID | 可留空（Worker 已配置）或填写 | 必填 ep-xxx |

## 本地开发

```bash
wrangler dev
# 本地代理 http://127.0.0.1:8787
```

## 环境变量

| 变量 | 必填 | 说明 |
|------|------|------|
| `ARK_API_KEY` | 模式 A 必填 | 火山方舟 API Key |
| `ARK_MODEL_ID` | 可选 | 默认推理接入点 |
| `ALLOWED_ORIGINS` | 建议 | 允许跨域的前端 Origin 列表 |
| `ARK_UPSTREAM` | 否 | 默认北京方舟 chat/completions 地址 |
