@echo off
cd /d "%~dp0"
call npm.cmd ci
if errorlevel 1 exit /b %errorlevel%
call npm.cmd run desktop:build
if errorlevel 1 exit /b %errorlevel%
echo Installer: release\Onion-Type-Setup.exe
