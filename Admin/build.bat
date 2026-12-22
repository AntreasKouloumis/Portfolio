@echo off
title Build Portfolio Admin
cd /d "%~dp0"
rem Builds Portfolio Admin.exe with the C# compiler that ships with Windows (.NET Framework 4.8), unless it is newer
rem than every file it is made from. Then starts it. "build.bat only" builds without starting.
set "EXE=Portfolio Admin.exe"
set "STALE="
if not exist "%EXE%" goto build
for %%f in (src\PortfolioAdmin.cs src\Look.cs assets\PortfolioAdmin.ico assets\icon.png build.bat) do call :check "%%f"
if not defined STALE goto run
:build
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo The C# compiler was not found. Turn on .NET Framework 4.8 in Windows Features.
  goto end
)
"%CSC%" /nologo /nowarn:649 /codepage:65001 /target:winexe /optimize+ /win32icon:assets\PortfolioAdmin.ico /resource:assets\icon.png,icon.png "/out:%EXE%" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll src\Look.cs src\PortfolioAdmin.cs
if errorlevel 1 (
  echo.
  echo The build failed. If Portfolio Admin is open, close it and try again. Otherwise see the messages above.
  goto end
)
:run
if /i "%~1"=="only" exit /b 0
start "" "%~dp0%EXE%"
exit /b 0
:check
rem xcopy /D counts a file only when it is newer than the exe; /L copies nothing
for /f %%n in ('xcopy /D /L /Y %1 "%EXE%"') do set "COUNT=%%n"
if not "%COUNT%"=="0" set "STALE=1"
exit /b 0
:end
echo.
pause
exit /b 1
