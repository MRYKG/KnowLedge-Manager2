import axios from 'axios';
import { recallConfig } from '../config/recall.config.js';
import ApiError from '../utils/ApiError.js';

class RecallService {
  constructor() {
    this.client = axios.create({
      baseURL: recallConfig.baseUrl,
      headers: {
        'Authorization': `Token ${recallConfig.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    console.log('Recall.ai client initialized with API key:', recallConfig.apiKey ? 'Present' : 'MISSING');
  }
// by me
  // async createBot(meetingUrl, botName = null, questions = [], audioUrls = []) {
  //   try {
  //     const questionsParam = questions.length > 0 ? questions.join('|') : '';
  //     const audioUrlsParam = audioUrls.length > 0 ? encodeURIComponent(JSON.stringify(audioUrls)) : '';
  //     const botId = Date.now();
  //     const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
      
  //     // Validate that backend URL is not localhost
  //     if (backendUrl.includes('localhost') || backendUrl.includes('127.0.0.1')) {
  //       throw new ApiError(400, 'BACKEND_URL must be a publicly accessible URL (not localhost). Use ngrok or deploy your backend.');
  //     }
  //     const webpageUrl = `${recallConfig.botWebpageUrl.replace('interview-bot.html', 'interview-bot-dynamic.html')}?audioUrls=${audioUrlsParam}&botId=${botId}&backend=${encodeURIComponent(backendUrl)}`;

  // Sudhanshu
  async createBot(meetingUrl, botName = null, questions = [], audioUrls = []) {
    try {
      const questionsParam = questions.length > 0 ? questions.join('|') : '';
      const audioUrlsParam = audioUrls.length > 0 ? encodeURIComponent(JSON.stringify(audioUrls)) : '';
      const botId = Date.now();
   //  const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
        const webpageUrl = `${recallConfig.botWebpageUrl.replace('interview-bot.html', 'interview-bot-dynamic.html')}?audioUrls=${audioUrlsParam}&botId=${botId}`;  
      const response = await this.client.post('/bot', {
        meeting_url: meetingUrl,
        bot_name: botName || recallConfig.bot.name,
        recording_config: {
          transcript: {
            provider: {
              meeting_captions: {}
            }
          }
        },
        output_media: {
          camera: {
            kind: 'webpage',
            config: {
              url: webpageUrl,
              headers: {
                'ngrok-skip-browser-warning': 'true'
              }
            }
          }
        }
      });

      console.log('Bot created with dynamic webpage:', webpageUrl);
      return response.data;
    } catch (error) {
      console.error('Recall.ai API Error:', error.response?.data);
      throw new ApiError(500, `Failed to create bot: ${error.response?.data?.message || error.message}`);
    }
  }

  async sendAudio(botId, audioUrl) {
    try {
      const response = await this.client.post(`/bot/${botId}/send_audio`, {
        audio_url: audioUrl
      });
      return response.data;
    } catch (error) {
      throw new ApiError(500, `Failed to send audio: ${error.response?.data?.message || error.message}`);
    }
  }

  async getBotStatus(botId) {
    try {
      const response = await this.client.get(`/bot/${botId}`);
      return response.data;
    } catch (error) {
      throw new ApiError(500, `Failed to get bot status: ${error.response?.data?.message || error.message}`);
    }
  }

  async leaveBot(botId) {
    try {
      const response = await this.client.post(`/bot/${botId}/leave`);
      return response.data;
    } catch (error) {
      throw new ApiError(500, `Failed to leave meeting: ${error.response?.data?.message || error.message}`);
    }
  }

  async getRecording(botId) {
    try {
      const response = await this.client.get(`/bot/${botId}/video`);
      return response.data;
    } catch (error) {
      throw new ApiError(500, `Failed to get recording: ${error.response?.data?.message || error.message}`);
    }
  }

  async getTranscript(botId) {
    try {
      const response = await this.client.get(`/bot/${botId}/transcript`);
      return response.data;
    } catch (error) {
      throw new ApiError(500, `Failed to get transcript: ${error.response?.data?.message || error.message}`);
    }
  }

  async listBots(filters = {}) {
    try {
      const response = await this.client.get('/bot', { params: filters });
      return response.data;
    } catch (error) {
      throw new ApiError(500, `Failed to list bots: ${error.response?.data?.message || error.message}`);
    }
  }
}

export default new RecallService();
