import express from 'express';
import {
  createInterviewBot,
  getBotStatus,
  endInterview,
  getRecording,
  getTranscript,
  handleWebhook,
  listBots
} from '../controllers/recallBot.controller.js';
import authMiddleware from '../middlewares/auth.middlewares.js';



const router = express.Router();

router.post('/create', authMiddleware, createInterviewBot);
router.get('/list', authMiddleware, listBots);
router.get('/:botId/status', authMiddleware, getBotStatus);
router.post('/:botId/end', authMiddleware, endInterview);
router.get('/:botId/recording', authMiddleware, getRecording);
router.get('/:botId/transcript', authMiddleware, getTranscript);
router.post('/webhook', handleWebhook);

export default router;
