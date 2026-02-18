import recallService from './recall.service.js';
import RecallBot from '../models/recallBot.models.js';
import { Interview } from '../models/interview.models.js';
import { ApiError } from '../utils/ApiError.js';

class HybridBotService {
  async scheduleInterview(interviewData) {
    const { meetingUrl, candidateEmail, interviewId, jobDescription, questions } = interviewData;

    // Create Recall.ai bot for recording
    const botData = await recallService.createBot(meetingUrl, `Interview Bot - ${candidateEmail}`);

    const recallBot = await RecallBot.create({
      botId: botData.id,
      meetingUrl,
      interviewId,
      candidateEmail,
      status: "created",
      botData,
      metadata: { jobDescription, questions, mode: 'recording_only' },
    });

    this.monitorBot(botData.id);

    return recallBot;
  }

  async monitorBot(botId) {
    const maxAttempts = 120;
    let attempts = 0;

    const checkStatus = async () => {
      try {
        const status = await recallService.getBotStatus(botId);
        const currentStatus = status.status_changes?.[status.status_changes.length - 1]?.code;

        await RecallBot.findOneAndUpdate(
          { botId },
          { status: currentStatus, botData: status }
        );

        console.log(`[Bot ${botId}] Status: ${currentStatus}`);

        if (currentStatus === "in_call") {
          console.log(`[Bot ${botId}] Bot is in meeting - recording started`);
        }

        if (currentStatus === "done") {
          console.log(`[Bot ${botId}] Interview completed, processing...`);
          await this.processCompletedInterview(botId);
          return;
        }

        if (currentStatus === "fatal") {
          console.error(`[Bot ${botId}] Fatal error occurred`);
          await RecallBot.findOneAndUpdate({ botId }, { status: "failed", error: "Fatal error" });
          return;
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(checkStatus, 30000);
        }
      } catch (error) {
        console.error(`[Bot ${botId}] Monitoring error:`, error.message);
      }
    };

    checkStatus();
  }

  async processCompletedInterview(botId) {
    // Import from interviewBot.service.js
    const interviewBotService = (await import('./interviewBot.service.js')).default;
    return await interviewBotService.processCompletedInterview(botId);
  }
}

export default new HybridBotService();
