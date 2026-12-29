@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title 港航半月刊 - 本地期刊更新工具

echo ============================================================
echo   港航半月刊 - 本地期刊更新工具
echo   原稿只在本机处理，不会上传到外部服务
echo ============================================================
echo.

set "PYTHON="
where py >nul 2>&1
if not errorlevel 1 set "PYTHON=py -3"
if not defined PYTHON (
    where python >nul 2>&1
    if not errorlevel 1 set "PYTHON=python"
)
if not defined PYTHON goto no_python

%PYTHON% -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 11) else 1)" >nul 2>&1
if errorlevel 1 goto old_python

where node >nul 2>&1
if errorlevel 1 goto no_node
where npm >nul 2>&1
if errorlevel 1 goto no_node
node -e "const [M,m]=process.versions.node.split('.').map(Number);process.exit(M>22||(M===22&&m>=12)||(M===20&&m>=19)?0:1)" >nul 2>&1
if errorlevel 1 goto old_node

echo [1/3] 检查 DOCX / PDF 解析组件...
%PYTHON% -c "import docx, pdfplumber" >nul 2>&1
if errorlevel 1 (
    echo 首次使用需要安装解析组件，请保持网络连接...
    %PYTHON% -m pip install -r "scripts\requirements.txt"
    if errorlevel 1 goto pip_failed
)

echo [2/3] 检查静态网站构建组件...
if not exist "node_modules\" (
    echo 首次使用需要安装网站组件，请保持网络连接...
    call npm ci
    if errorlevel 1 goto npm_failed
)

echo [3/3] 启动本地工具...
echo 浏览器将自动打开 http://127.0.0.1:8765/
echo 使用期间请不要关闭本窗口。关闭本窗口即可停止工具。
echo.
%PYTHON% "updater\local_journal_updater.py"
if errorlevel 1 goto run_failed
goto stopped

:no_python
echo.
echo [无法启动] 未找到 Python。
echo 请安装 Python 3.12，并在安装界面勾选 Add python.exe to PATH。
echo 安装后关闭本窗口，重新双击本文件。
goto failed

:old_python
echo.
echo [无法启动] Python 版本过低，需要 Python 3.11 或更高版本，推荐 3.12。
echo 如果电脑安装了多个 Python，请通过 py -3 选择新版。
goto failed

:no_node
echo.
echo [无法启动] 未找到 Node.js 或 npm。
echo 请安装 Node.js 22 LTS，安装后重新打开本工具。
goto failed

:old_node
echo.
echo [无法启动] Node.js 版本不符合要求。请安装 Node.js 22 LTS。
goto failed

:pip_failed
echo.
echo [安装失败] DOCX / PDF 解析组件未能安装。
echo 请检查网络、代理和 Python 安装，然后重新运行本文件。
goto failed

:npm_failed
echo.
echo [安装失败] 网站构建组件未能安装。
echo 请检查网络后重试。若反复失败，可删除 node_modules 文件夹再运行本文件。
goto failed

:run_failed
echo.
echo [工具已停止] 请查看上方错误信息。
echo 若提示端口被占用，请关闭之前打开的工具窗口后重试。
goto failed

:stopped
echo.
echo 本地期刊更新工具已停止。

:failed
echo.
pause
endlocal
