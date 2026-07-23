# Hello Kitty 塔罗占卜

以 Hello Kitty 粉色可爱风格为主题的在线塔罗牌占卜网站。

## 快速开始

**请从 `public/` 目录启动**（仅此目录对外提供 Web 服务）：

```bash
cd tarot-kitty/public
py -3 -m http.server 8080 --bind 127.0.0.1
# 访问 http://127.0.0.1:8080
```

> `--bind 127.0.0.1` 仅本机可访问，避免开发服暴露到局域网/公网。  
> 不要使用 `file://` 打开，图片和模块加载会异常。

### 同步卡牌到 public（处理完新图后执行）

```bash
cd tarot-kitty
py -3 scripts/prepare_public.py
```

## 项目结构

```
tarot-kitty/
├── public/                 # ★ Web 根目录（GitHub Pages 指向此目录）
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── images/cards/       # 79 张 WebP（部署资源）
├── scripts/                # 构建工具（不可通过 Web 访问）
│   ├── cards_manifest.json
│   ├── generate_tarot_data.py
│   ├── process_cards.py
│   └── prepare_public.py
├── images/
│   ├── cards_source/       # 原始 PNG（gitignore）
│   └── cards_report.json   # 处理报告（gitignore）
└── README.md
```

## 安全说明

| 项 | 做法 |
|----|------|
| 密钥 | 用户自行在浏览器设置页绑定，存 localStorage，**不入库** |
| 开发服 | 必须 `--bind 127.0.0.1` |
| 部署 | 只发布 `public/`，`scripts/` 不对外 |
| `.env` | 仅未来后端代理使用，见 `.env.example`，已 gitignore |

## 功能状态

| 功能 | 状态 |
|------|------|
| 欢迎页 + 主菜单 | ✅ |
| 78 张扇形抽牌 + 音效 | ✅ |
| 豆包 AI（用户自绑 Key） | ✅ |
| 内置牌义降级 | ✅ |
| 历史记录 / 暗黑模式 | ✅ |

## 配置豆包 AI

1. [火山方舟控制台](https://console.volcengine.com/ark/region:ark+cn-beijing/openManagement) 创建 API Key 与接入点 `ep-xxx`
2. 网站内「豆包 AI 设置」填入并测试
3. CORS 失败时部署 Cloudflare Workers 代理，代理地址填入 API 地址栏

## 开发命令

```bash
# 生成牌义数据 → public/js/tarot-data.js
py -3 scripts/generate_tarot_data.py

# 批量转 WebP → public/images/cards/
py -3 scripts/process_cards.py

# 从 images/cards 同步到 public（若使用旧输出路径）
py -3 scripts/prepare_public.py
```

## 部署 GitHub Pages

### 一键部署（推荐）

```powershell
cd tarot-kitty
powershell -ExecutionPolicy Bypass -File scripts\deploy-github.ps1
```

脚本会自动：初始化 Git 仓库 → 提交 → 创建 GitHub 远程仓库 → 推送 `main` 分支。

推送成功后，在 GitHub 仓库 **Settings → Pages → Build and deployment** 选择 **Source: GitHub Actions**。  
Workflow 已配置在 `.github/workflows/deploy-pages.yml`，会自动发布 `public/` 目录。

### 前置条件

1. 安装 Git 与 GitHub CLI：
   ```powershell
   winget install Git.Git
   winget install GitHub.cli
   gh auth login
   ```
2. 确保 `public/images/cards/` 已有 79 张 WebP（运行 `process_cards.py` 或 `prepare_public.py`）。
3. 本机需能访问 `github.com`（若网络不通，可先开 VPN 再运行部署脚本）。

### 手动部署

若无法使用脚本，可在 [github.com/new](https://github.com/new) 创建公开仓库 `hello-kitty-tarot`，上传项目后执行：

```bash
git init -b main
git add -A
git commit -m "Initial deploy"
git remote add origin https://github.com/你的用户名/hello-kitty-tarot.git
git push -u origin main
```
