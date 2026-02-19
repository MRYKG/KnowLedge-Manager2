import dotenv from 'dotenv';

dotenv.config();
console.log(process.env.BOT_WEBPAGE_URL, 'BOT_WEBPAGE_URL from env');
console.log('RECALL_API_KEY loaded:', process.env.RECALL_API_KEY ? 'YES (length: ' + process.env.RECALL_API_KEY.length + ')' : 'NO - MISSING!');

export const recallConfig = {
  apiKey: process.env.RECALL_API_KEY,
  baseUrl: 'https://ap-northeast-1.recall.ai/api/v1',
  webhookUrl: process.env.RECALL_WEBHOOK_URL || `${process.env.BACKEND_URL}/api/v1/recall/webhook`,
  botWebpageUrl: process.env.BOT_WEBPAGE_URL || 'https://interproportional-asynchronously-peggy.ngrok-free.dev/interview-bot.html',
  bot: {
    name: process.env.BOT_NAME || 'Interview Assistant',
    maxDuration: parseInt(process.env.INTERVIEW_DURATION_MINUTES || '30') * 60,
    recording: {
      audio: true,
      video: true,
      transcription: true
    }
  }
};
