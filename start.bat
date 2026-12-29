@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 AI Pulse (Apple 风格海内外 AI 动态雷达)...
start "" "http://127.0.0.1:3456"
node server.mjs
pause
