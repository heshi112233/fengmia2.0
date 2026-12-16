@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ======================================================
echo   正在启动：鹤诗的封面制作工坊 (12模板 x 4画幅)
echo ======================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js (v18+) 后重试。
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo 首次启动，正在安装工作台依赖，请耐心等待...
  call npm.cmd install --no-audit --no-fund
  if errorlevel 1 (
    echo [错误] 依赖安装失败，请检查网络连接后重试。
    pause
    exit /b 1
  )
)

echo 正在启动本地服务，就绪后将自动打开浏览器...
call npx.cmd vite --host 127.0.0.1 --port 5178 --open
if errorlevel 1 (
  echo [错误] 工作台服务启动失败，请查看上方报错信息。
  pause
  exit /b 1
)
