@echo off
echo ============================================
echo   PJ Games - Android APK Builder
echo ============================================
echo.

set JAVA_HOME=C:\Program Files\Microsoft\jdk-21.0.11.10-hotspot
set ANDROID_HOME=C:\Android\Sdk
set PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\platform-tools;%PATH%

echo [1/3] Building web app...
cd /d "%~dp0ps-games"
call npm run build
if errorlevel 1 goto error

echo.
echo [2/3] Syncing to Android...
call npx cap sync android
if errorlevel 1 goto error

echo.
echo [3/3] Building APK...
cd android
call gradlew.bat assembleDebug
if errorlevel 1 goto error

echo.
echo ============================================
echo   SUCCESS!
echo   APK location:
echo   ps-games\android\app\build\outputs\apk\debug\app-debug.apk
echo ============================================
cd ..
explorer "app\build\outputs\apk\debug"
goto end

:error
echo.
echo BUILD FAILED! Check errors above.
pause

:end
pause
