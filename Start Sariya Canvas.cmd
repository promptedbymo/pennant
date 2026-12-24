@echo off
title Sariya Canvas
cd /d "%~dp0"
start "" http://localhost:4710
py -3 serve.py 4710
pause
