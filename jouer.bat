@echo off
title BismilShot
cd /d "%~dp0jeu"
where node >nul 2>nul || (echo Il faut Node.js pour lancer le jeu : https://nodejs.org & pause & exit /b)
node serveur.mjs --ouvrir
pause
