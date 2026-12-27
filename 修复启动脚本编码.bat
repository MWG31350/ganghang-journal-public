@echo off
setlocal
set "TARGET=%~dp0启动期刊更新工具.bat"
if not exist "%TARGET%" (
    echo [错误] 没有找到 启动期刊更新工具.bat
    echo 请把本文件放到它的同一文件夹里，再双击运行。
    pause
    exit /b 1
)
echo 正在修复启动脚本的编码，请稍候...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=$env:TARGET; $t=[IO.File]::ReadAllText($p,[Text.Encoding]::UTF8); $a=[char]13+[char]10; $b=[char]10; $t=$t.Replace($a,$b).Replace($b,$a); [IO.File]::WriteAllText($p,$t,[Text.Encoding]::Default)"
if errorlevel 1 (
    echo [失败] 修复没有完成，请把本窗口截图发给 Kimi。
) else (
    echo [完成] 启动脚本编码已修复。
    echo 现在请双击 启动期刊更新工具.bat 启动工具。
)
pause
