@echo off
echo ========================================
echo Starting Interview Bot with Ngrok
echo ========================================
echo.

echo Step 1: Starting Bot Webpage Server...
start "Bot Webpage Server" cmd /k "npm run bot-server"
timeout /t 3 /nobreak >nul

echo Step 2: Starting Ngrok Tunnel...
start "Ngrok Tunnel" cmd /k "ngrok http 3001"
timeout /t 5 /nobreak >nul

echo.
echo ========================================
echo IMPORTANT: Update your .env file
echo ========================================
echo.
echo 1. Check the Ngrok terminal for the HTTPS URL
echo 2. Copy the URL (e.g., https://abc123.ngrok-free.app)
echo 3. Update .env file:
echo    BOT_WEBPAGE_URL=https://abc123.ngrok-free.app/interview-bot.html
echo 4. Restart your main server: npm run dev
echo.
echo Press any key to continue...
pause >nul
