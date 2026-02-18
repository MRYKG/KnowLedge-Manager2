import mongoose from "mongoose";

const botInterviewSchema = new mongoose.Schema({
  botId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  meetingUrl: {
    type: String,
    required: true
  },
  candidateName: {
    type: String,
    required: true
  },
  candidateEmail: {
    type: String
  },
  jobRole: {
    type: String,
    required: true
  },
  interviewType: {
    type: String,
    enum: ['technical', 'behavioral', 'hr', 'mixed'],
    default: 'mixed'
  },
  status: {
    type: String,
    enum: ['scheduled', 'joining', 'in-progress', 'completed', 'failed', 'cancelled'],
    default: 'scheduled'
  },
  startTime: {
    type: Date
  },
  endTime: {
    type: Date
  },
  duration: {
    type: Number // in seconds
  },
  browserSessionId: {
    type: String
  },
  audioRecordingUrl: {
    type: String
  },
  transcriptText: {
    type: String
  },
  conversationLog: [{
    speaker: {
      type: String,
      enum: ['bot', 'candidate']
    },
    text: String,
    timestamp: Date,
    audioUrl: String
  }],
  evaluation: {
    overall_score: Number,
    communication_skills: mongoose.Schema.Types.Mixed,
    technical_assessment: mongoose.Schema.Types.Mixed,
    strengths: [String],
    weaknesses: [String],
    recommendation: String
  },
  errorLog: [{
    timestamp: Date,
    error: String,
    phase: String
  }],
  metadata: {
    retryAttempts: {
      type: Number,
      default: 0
    },
    lastError: String,
    browserVersion: String,
    networkQuality: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
botInterviewSchema.index({ status: 1, createdAt: -1 });
botInterviewSchema.index({ candidateName: 1 });
botInterviewSchema.index({ createdBy: 1, createdAt: -1 });

export const BotInterview = mongoose.model('BotInterview', botInterviewSchema);
