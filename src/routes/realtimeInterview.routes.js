import express from 'express';
import realtimeInterviewService from '../services/realtimeInterview.service.js';
import RecallBot from '../models/recallBot.models.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';

const router = express.Router();

router.post('/next-question', asyncHandler(async (req, res) => {
  const { botId, conversationHistory } = req.body;

  const recallBot = await RecallBot.findOne({ botId });
  if (!recallBot) {
    return res.status(404).json({ error: 'Bot not found' });
  }

  const jobDescription = recallBot.metadata?.jobDescription || 'General position';
  
  const nextQuestion = await realtimeInterviewService.generateFollowUpQuestion(
    botId,
    conversationHistory,
    jobDescription
  );

  res.json(new ApiResponse(200, nextQuestion, 'Next question generated'));
}));

export default router;
