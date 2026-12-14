@echo off
title INKATiB - Presentation Landing
cd /d "%~dp0"
echo Starting INKATiB Presentation on http://127.0.0.1:4180 ...
start "" http://127.0.0.1:4180
node server.mjs
pause
