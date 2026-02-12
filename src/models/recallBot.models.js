import mongoose from 'mongoose';

const recallBotSchema = new mongoose.Schema({
  botId: { type: String, required: true, unique: true },
  meetingUrl: { type: String, required: true },
  interviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Interview' },
  candidateEmail: { type: String, required: true },
  status: {
    type: String,
    enum: ['created', 'joining', 'in_meeting', 'recording', 'leaving', 'completed', 'failed'],
    default: 'created'
  },
  botData: { type: mongoose.Schema.Types.Mixed },
  recording: {
    videoUrl: String,
    audioUrl: String,
    duration: Number
  },
  transcript: {
    raw: String,
    formatted: Array,
    speakers: Array
  },
  analysis: {
    score: Number,
    feedback: String,
    reportUrl: String
  },
  error: String,
  metadata: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// recallBotSchema.index({ botId: 1 });
// recallBotSchema.index({ interviewId: 1 });
// recallBotSchema.index({ status: 1 });

export default mongoose.model('RecallBot', recallBotSchema);
