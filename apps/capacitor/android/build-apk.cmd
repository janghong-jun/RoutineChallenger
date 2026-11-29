@echo off
cd /d "%~dp0..\..\.."
node scripts\build-apk.mjs
if errorlevel 1 exit /b %errorlevel%