# Hello Kitty Tarot — GitHub Pages 一键部署脚本
# 用法: 在 PowerShell 中运行:
#   cd C:\Users\31411\boss-zhipin-filter\tarot-kitty
#   powershell -ExecutionPolicy Bypass -File scripts\deploy-github.ps1

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

function Find-Git {
    $candidates = @(
        "git",
        "$env:USERPROFILE\.workbuddy\vendor\PortableGit\cmd\git.exe",
        "$env:ProgramFiles\Git\cmd\git.exe",
        "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe",
        "$env:LOCALAPPDATA\Programs\MinGit\cmd\git.exe",
        "$env:LOCALAPPDATA\Programs\PortableGit\cmd\git.exe"
    )
    foreach ($c in $candidates) {
        if ($c -eq "git") {
            $cmd = Get-Command git -ErrorAction SilentlyContinue
            if ($cmd) { return $cmd.Source }
        } elseif (Test-Path $c) {
            return $c
        }
    }
    return $null
}

function Find-Gh {
    $candidates = @(
        "gh",
        "$env:ProgramFiles\GitHub CLI\gh.exe",
        "$env:LOCALAPPDATA\Programs\GitHub CLI\gh.exe"
    )
    foreach ($c in $candidates) {
        if ($c -eq "gh") {
            $cmd = Get-Command gh -ErrorAction SilentlyContinue
            if ($cmd) { return $cmd.Source }
        } elseif (Test-Path $c) {
            return $c
        }
    }
    return $null
}

$git = Find-Git
if (-not $git) {
    Write-Host "未找到 Git。请先安装:" -ForegroundColor Red
    Write-Host "  winget install Git.Git"
    Write-Host "  winget install GitHub.cli"
    exit 1
}
Write-Host "Git: $git" -ForegroundColor Green

$gh = Find-Gh

# 初始化仓库
if (-not (Test-Path ".git")) {
    & $git init -b main
    & $git config user.email "deploy@local"
    & $git config user.name "Deploy Script"
}

& $git add -A
$status = & $git status --porcelain
if ($status) {
    & $git commit -m "Deploy Hello Kitty Tarot to GitHub Pages"
    Write-Host "已提交本地更改" -ForegroundColor Green
} else {
    Write-Host "没有新的更改需要提交" -ForegroundColor Yellow
}

# 创建远程仓库并推送
$repoName = "hello-kitty-tarot"
if ($gh) {
    Write-Host "GitHub CLI: $gh" -ForegroundColor Green
    $auth = & $gh auth status 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "请先登录 GitHub:" -ForegroundColor Yellow
        Write-Host "  gh auth login"
        exit 1
    }
    $exists = & $gh repo view $repoName 2>$null
    if ($LASTEXITCODE -ne 0) {
        & $gh repo create $repoName --public --source=. --remote=origin --push
    } else {
        $remote = & $git remote get-url origin 2>$null
        if (-not $remote) {
            $user = (& $gh api user -q .login)
            & $git remote add origin "https://github.com/$user/$repoName.git"
        }
        & $git push -u origin main
    }
    $user = (& $gh api user -q .login)
    Write-Host ""
    Write-Host "部署完成!" -ForegroundColor Green
    Write-Host "仓库: https://github.com/$user/$repoName"
    Write-Host ""
    Write-Host "请在 GitHub 仓库 Settings -> Pages -> Build and deployment"
    Write-Host "选择 Source: GitHub Actions"
    Write-Host "推送 main 分支后会自动发布 public/ 目录"
} else {
    Write-Host ""
    Write-Host "未找到 GitHub CLI (gh)。请手动完成:" -ForegroundColor Yellow
    Write-Host "1. 在 https://github.com/new 创建仓库 $repoName"
    Write-Host "2. 运行:"
    Write-Host "   git remote add origin https://github.com/你的用户名/$repoName.git"
    Write-Host "   git push -u origin main"
    Write-Host "3. Settings -> Pages -> Source 选 GitHub Actions"
}
