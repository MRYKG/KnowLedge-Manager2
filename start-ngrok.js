import ngrok from 'ngrok';
import dotenv from 'dotenv';
import { exec } from 'child_process';

dotenv.config();

const port = process.env.BOT_WEBPAGE_PORT || 3001;

const killNgrok = () => {
  return new Promise((resolve) => {
    exec('taskkill /F /IM ngrok.exe', () => {
      setTimeout(resolve, 2000);
    });
  });
};

(async () => {
  try {
    console.log('🔄 Cleaning up existing ngrok processes...');
    await killNgrok();
    
    console.log(`🔄 Starting fresh ngrok tunnel for port ${port}...`);
    
    const url = await ngrok.connect({
      addr: port,
      bind_tls: true
    });

    console.log('✅ Ngrok tunnel started successfully!');
    console.log('📡 Public URL:', url);
    console.log(`🔗 Bot webpage: ${url}/interview-bot.html`);
    console.log('\n📝 Update your .env file:');
    console.log(`BOT_WEBPAGE_URL=${url}/interview-bot.html`);
    console.log('\nPress Ctrl+C to stop the tunnel');
  } catch (error) {
    console.error('❌ Failed to start ngrok:', error.message);
    console.error('\n💡 Try manually:');
    console.error('1. Close all ngrok windows');
    console.error('2. Run: taskkill /F /IM ngrok.exe');
    console.error('3. Run: npm run ngrok');
    process.exit(1);
  }
})();

process.on('SIGINT', async () => {
  console.log('\n\n🛑 Stopping ngrok tunnel...');
  await ngrok.disconnect();
  await ngrok.kill();
  console.log('✅ Tunnel stopped');
  process.exit(0);
});
