import express from 'express';
import {
  scheduleInterviewWithBot,
  getInterviewStatus,
  processInterviewResults
} from '../controllers/interviewScheduler.controller.js';
import authMiddleware from '../middlewares/auth.middlewares.js';


const router = express.Router();

router.post('/schedule', authMiddleware, scheduleInterviewWithBot);
router.get('/:interviewId/status', authMiddleware, getInterviewStatus);
router.post('/:botId/process', authMiddleware, processInterviewResults);

export default router;
