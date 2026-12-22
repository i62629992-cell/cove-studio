@echo off
chcp 65001 >nul
cd /d "%~dp0"
git -C .. pull
call npm install
call npm run update
pause
