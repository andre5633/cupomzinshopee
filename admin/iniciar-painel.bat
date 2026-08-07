@echo off
title Painel Cupomzin Shopee
cd /d "%~dp0.."
echo Iniciando o painel de links do Cupomzin Shopee...
echo (feche esta janela para desligar o painel)
echo.
node admin\server.js
echo.
echo O painel foi encerrado ou nao conseguiu iniciar (veja o erro acima).
pause
