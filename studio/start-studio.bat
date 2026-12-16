@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 小Lin说封面工坊 (12模板 x 4画幅 双引擎工作台)...
if not exist "node_modules" (
  echo 首次运行，正在安装依赖...
  call npm install
)
start "" http://localhost:5178
call npm run dev
