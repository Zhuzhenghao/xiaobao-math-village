@echo off
chcp 65001 >nul
title 小宝的数学村
cd /d "%~dp0.."

echo ==========================================
echo        欢迎来到《小宝的数学村》！
echo ==========================================
echo.

if not exist "dist\index.html" (
  echo 正在准备游戏文件，请稍等几秒...
  call npm run build
)

echo 正在启动游戏并自动打开浏览器...
echo.
echo 【提示】
echo  1. 电脑浏览器会自动弹出游戏页面。
echo  2. 平板/手机连同一个 Wi-Fi，在浏览器输入下面显示的 Network 地址也能玩。
echo  3. 玩的时候请不要关掉这个窗口，玩完直接关掉即可。
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:4173"
call npm run preview -- --host --port 4173
pause
