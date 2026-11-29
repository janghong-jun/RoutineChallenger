@echo off
cd /d "%~dp0"
if not defined JAVA_HOME (
  if exist "C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot" (
    set "JAVA_HOME=C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"
  )
)
call gradlew.bat assembleRelease
if errorlevel 1 exit /b %errorlevel%
echo.
echo APK: %~dp0app\build\outputs\apk\release\app-release-unsigned.apk