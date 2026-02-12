import interviewBotService from '../services/interviewBot.service.js';
import { Interview } from '../models/interview.models.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';

export const scheduleInterviewWithBot = asyncHandler(async (req, res) => {
  const { meetingUrl, candidateEmail, candidateName, jobDescription, questions, scheduledTime } = req.body;

  if (!meetingUrl || !candidateEmail) {
    throw new ApiError(400, 'Meeting URL and candidate email are required');
  }

  const interview = await Interview.create({
    userId: req.user._id,
    candidateName: candidateName || candidateEmail,
    interviewDate: scheduledTime || new Date(),
    fileName: `recall_bot_${Date.now()}`,
    fileHash: `recall_${Date.now()}_${candidateEmail}`,
    position: jobDescription || 'Unknown Position',
    status: 'pending',
    isAIInterview: true
  });

  const recallBot = await interviewBotService.scheduleInterview({
    meetingUrl,
    candidateEmail,
    interviewId: interview._id,
    jobDescription,
    questions
  });

  res.status(201).json(new ApiResponse(201, {
    interview,
    bot: recallBot,
    webpageUrl: `${process.env.BOT_WEBPAGE_URL}?questions=${encodeURIComponent((questions || []).join('|'))}&botId=${recallBot.botId}`,
    instructions: 'Bot will join the meeting and automatically conduct the interview using an interactive webpage.'
  }, 'Interactive interview bot scheduled successfully.'));
});

export const getInterviewStatus = asyncHandler(async (req, res) => {
  const { interviewId } = req.params;

  const interview = await Interview.findById(interviewId);
  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  const RecallBot = (await import('../models/recallBot.models.js')).default;
  const bot = await RecallBot.findOne({ interviewId });

  res.status(200).json(new ApiResponse(200, {
    interview,
    bot
  }, 'Interview status retrieved'));
});

export const processInterviewResults = asyncHandler(async (req, res) => {
  const { botId } = req.params;

  const result = await interviewBotService.processCompletedInterview(botId);

  res.status(200).json(new ApiResponse(200, result, 'Interview processed successfully'));
});
