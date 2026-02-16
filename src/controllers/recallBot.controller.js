import recallService from '../services/recall.service.js';
import RecallBot from '../models/recallBot.models.js';
import {Interview} from '../models/interview.models.js';
import  asyncHandler  from '../utils/asyncHandler.js';
import  ApiResponse  from '../utils/ApiResponse.js';
import  ApiError  from '../utils/ApiError.js';

export const createInterviewBot = asyncHandler(async (req, res) => {
  const { meetingUrl, interviewId, candidateEmail, metadata } = req.body;

  if (!meetingUrl || !candidateEmail) {
    throw new ApiError(400, 'Meeting URL and candidate email are required');
  }

  const interview = interviewId ? await Interview.findById(interviewId) : null;

  const botData = await recallService.createBot(meetingUrl, {
    interviewId,
    candidateEmail,
    ...metadata
  });

  const recallBot = await RecallBot.create({
    botId: botData.id,
    meetingUrl,
    interviewId,
    candidateEmail,
    status: 'created',
    botData,
    metadata
  });

  res.status(201).json(new ApiResponse(201, recallBot, 'Interview bot created successfully'));
});

export const getBotStatus = asyncHandler(async (req, res) => {
  const { botId } = req.params;

  const recallBot = await RecallBot.findOne({ botId });
  if (!recallBot) {
    throw new ApiError(404, 'Bot not found');
  }

  const status = await recallService.getBotStatus(botId);
  
  recallBot.status = status.status_changes?.[status.status_changes.length - 1]?.code || recallBot.status;
  recallBot.botData = status;
  await recallBot.save();

  res.status(200).json(new ApiResponse(200, recallBot, 'Bot status retrieved'));
});

export const endInterview = asyncHandler(async (req, res) => {
  const { botId } = req.params;

  const recallBot = await RecallBot.findOne({ botId });
  if (!recallBot) {
    throw new ApiError(404, 'Bot not found');
  }

  await recallService.leaveBot(botId);
  
  recallBot.status = 'leaving';
  await recallBot.save();

  res.status(200).json(new ApiResponse(200, recallBot, 'Bot leaving meeting'));
});

export const getRecording = asyncHandler(async (req, res) => {
  const { botId } = req.params;

  const recallBot = await RecallBot.findOne({ botId });
  if (!recallBot) {
    throw new ApiError(404, 'Bot not found');
  }

  const recording = await recallService.getRecording(botId);
  
  recallBot.recording = {
    videoUrl: recording.video_url,
    audioUrl: recording.audio_url,
    duration: recording.duration
  };
  await recallBot.save();

  res.status(200).json(new ApiResponse(200, recording, 'Recording retrieved'));
});

export const getTranscript = asyncHandler(async (req, res) => {
  const { botId } = req.params;

  const recallBot = await RecallBot.findOne({ botId });
  if (!recallBot) {
    throw new ApiError(404, 'Bot not found');
  }

  const transcript = await recallService.getTranscript(botId);
  
  recallBot.transcript = {
    raw: JSON.stringify(transcript),
    formatted: transcript.words || [],
    speakers: transcript.speakers || []
  };
  await recallBot.save();

  res.status(200).json(new ApiResponse(200, transcript, 'Transcript retrieved'));
});

export const handleWebhook = asyncHandler(async (req, res) => {
  const { event, data } = req.body;

  const recallBot = await RecallBot.findOne({ botId: data.bot_id });
  if (!recallBot) {
    return res.status(200).json({ received: true });
  }

  switch (event) {
    case 'bot.status_change':
      recallBot.status = data.status?.code || recallBot.status;
      recallBot.botData = data;
      break;
    case 'bot.recording_ready':
      recallBot.recording = {
        videoUrl: data.video_url,
        audioUrl: data.audio_url,
        duration: data.duration
      };
      break;
    case 'bot.transcript_ready':
      recallBot.transcript = {
        raw: JSON.stringify(data),
        formatted: data.words || [],
        speakers: data.speakers || []
      };
      break;
    case 'bot.error':
      recallBot.status = 'failed';
      recallBot.error = data.error;
      break;
  }

  await recallBot.save();
  res.status(200).json({ received: true });
});

export const listBots = asyncHandler(async (req, res) => {
  const { status, interviewId } = req.query;
  
  const filter = {};
  if (status) filter.status = status;
  if (interviewId) filter.interviewId = interviewId;

  const bots = await RecallBot.find(filter).sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, bots, 'Bots retrieved'));
});
