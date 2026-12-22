@echo off
chcp 65001 >nul
cd /d "%~dp0"
call npm install --no-fund --no-audit
call npm run setup
pause
