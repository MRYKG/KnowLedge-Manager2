# 🤖 AI Interview Bot - Complete Implementation Plan

## 📋 PROJECT OVERVIEW

**Goal**: Build a production-ready AI bot that joins Google Meet, conducts professional interviews, and generates automated evaluation reports.

**Timeline**: 8-12 working days
**Status**: Ready to start
**Last Updated**: 2025-01-31

---

## 🎯 CORE REQUIREMENTS

### What the Bot Must Do:
1. ✅ Join Google Meet automatically (bypass waiting room)
2. ✅ Conduct professional interviews with natural conversation
3. ✅ Ask relevant questions based on job role/context
4. ✅ Listen to candidate responses in real-time
5. ✅ Ask intelligent follow-up questions
6. ✅ Handle interruptions and edge cases gracefully
7. ✅ Generate comprehensive evaluation reports
8. ✅ Score candidates objectively (0-10 scale)
9. ✅ Provide actionable feedback and coaching tips
10. ✅ Support multiple concurrent interviews

---

## 🏗️ ARCHITECTURE OVERVIEW

```
┌─────────────────────────────────────────────────────────────┐
│                     INTERVIEW BOT SYSTEM                     │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   Frontend   │───▶│   Backend    │───▶│  Puppeteer   │
│  Dashboard   │    │   API        │    │    Bot       │
└──────────────┘    └──────────────┘    └──────────────┘
                           │                     │
                           │                     ▼
                           │            ┌──────────────┐
                           │            │ Google Meet  │
                           │            │   Session    │
                           │            └──────────────┘
                           │                     │
                           │                     ▼
                           │            ┌──────────────┐
                           │            │ Audio Stream │
                           │            │  (WebSocket) │
                           │            └──────────────┘
                           │                     │
                           ▼                     ▼
                    ┌──────────────────────────────┐
                    │   Gemini Live API (AI Brain) │
                    │  - Listens to candidate      │
                    │  - Generates questions       │
                    │  - Responds naturally        │
                    └──────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────────┐
                    │   Post-Interview Evaluation  │
                    │  - Score communication       │
                    │  - Generate report           │
                    │  - Send email                │
                    └──────────────────────────────┘
```

---

## 📂 PROJECT STRUCTURE

```
NewKnowledge Manager/
├── src/
│   ├── services/
│   │   ├── meetingBot.services.js       [NEW] Phase 1 - Bot join logic
│   │   ├── audioStream.services.js      [NEW] Phase 2 - Audio capture
│   │   ├── geminiLive.services.js       [NEW] Phase 3 - AI integration
│   │   ├── audioPlayback.services.js    [NEW] Phase 4 - Audio output
│   │   ├── interviewScoring.services.js [EXISTS] Phase 5 - Evaluation ✅
│   │   └── botInterview.services.js     [NEW] Phase 5 - Bot-specific logic
│   │
│   ├── controllers/
│   │   └── meetingBot.controllers.js    [NEW] All API endpoints
│   │
│   ├── routes/
│   │   └── meetingBot.routes.js         [NEW] Bot API routes
│   │
│   ├── models/
│   │   └── botInterview.models.js       [NEW] MongoDB schema
│   │
│   ├── utils/
│   │   ├── puppeteerConfig.js           [NEW] Browser setup
│   │   ├── audioProcessor.js            [NEW] FFmpeg processing
│   │   ├── conversationManager.js       [NEW] Context management
│   │   ├── audioWorklet.js              [NEW] Audio playback
│   │   └── vadDetector.js               [NEW] Voice activity detection
│   │
│   ├── websocket/
│   │   └── audioSocket.js               [NEW] WebSocket server
│   │
│   └── prompts/
│       ├── interviewerPrompt.js         [NEW] AI interviewer instructions
│       └── questionBank.js              [NEW] Interview questions
│
├── frontend/src/
│   ├── pages/
│   │   └── BotDashboard.jsx             [NEW] Bot management UI
│   │
│   └── components/
│       ├── BotControl.jsx               [NEW] Start/stop bot
│       └── BotStatus.jsx                [NEW] Real-time status
│
├── docs/
│   └── AI_INTERVIEW_BOT_IMPLEMENTATION_PLAN.md [THIS FILE]
│
└── .env (add new variables)
```

---

## 📅 IMPLEMENTATION PHASES

### **PHASE 1: Bot Join & Meeting Access** (Day 1-2)
**Goal**: Bot successfully joins Google Meet calls

#### Tasks:
- [ ] Set up Puppeteer with stealth mode
- [ ] Implement Google OAuth authentication
- [ ] Create meeting URL parser
- [ ] Handle waiting room bypass
- [ ] Enable mic/camera permissions
- [ ] Implement reconnection logic
- [ ] Add error handling

#### Files to Create:
```javascript
src/services/meetingBot.services.js
src/utils/puppeteerConfig.js
src/controllers/meetingBot.controllers.js
src/routes/meetingBot.routes.js
```

#### API Endpoints:
```
POST /api/v1/meeting-bot/start
  Body: { meetingUrl, candidateName, jobRole, interviewType }
  Response: { botId, status, message }

GET /api/v1/meeting-bot/status/:botId
  Response: { status, currentPhase, timeElapsed }

POST /api/v1/meeting-bot/stop/:botId
  Response: { status, recordingUrl, duration }
```

#### Environment Variables:
```env
BOT_EMAIL=interviewer.bot@yourdomain.com
BOT_PASSWORD=secure_bot_password
BOT_NAME=Interview Assistant
PUPPETEER_HEADLESS=false  # Set to true in production
```

#### Success Criteria:
- ✅ Bot joins meeting within 10 seconds
- ✅ Bypasses waiting room automatically
- ✅ Mic and camera enabled
- ✅ 99% success rate
- ✅ Handles network errors gracefully

---

### **PHASE 2: Audio Capture & Streaming** (Day 3-4)
**Goal**: Capture clean audio from meeting and stream via WebSocket

#### Tasks:
- [ ] Set up WebSocket server (Socket.io)
- [ ] Capture audio using Chrome DevTools Protocol
- [ ] Convert audio to PCM format (FFmpeg)
- [ ] Implement audio buffering
- [ ] Handle audio synchronization
- [ ] Add audio quality monitoring

#### Files to Create:
```javascript
src/services/audioStream.services.js
src/utils/audioProcessor.js
src/websocket/audioSocket.js
```

#### WebSocket Events:
```javascript
// Client → Server
'audio-chunk'     // Raw audio data
'audio-start'     // Start streaming
'audio-stop'      // Stop streaming

// Server → Client
'audio-ready'     // Ready to receive
'audio-error'     // Error occurred
'audio-quality'   // Quality metrics
```

#### Environment Variables:
```env
WEBSOCKET_PORT=3001
WEBSOCKET_PATH=/audio-stream
AUDIO_SAMPLE_RATE=16000
AUDIO_CHANNELS=1
AUDIO_BITRATE=128k
```

#### Success Criteria:
- ✅ Clean audio capture (no distortion)
- ✅ Low latency (<100ms)
- ✅ Stable WebSocket connection
- ✅ Handles network interruptions
- ✅ Audio quality monitoring

---

### **PHASE 3: AI Brain (Gemini Live API)** (Day 5-6)
**Goal**: AI conducts intelligent, natural interviews

#### Tasks:
- [ ] Integrate Gemini Multimodal Live API
- [ ] Create interviewer system prompt
- [ ] Implement conversation context management
- [ ] Build question flow logic
- [ ] Add follow-up question generation
- [ ] Handle conversation errors
- [ ] Implement conversation memory

#### Files to Create:
```javascript
src/services/geminiLive.services.js
src/utils/conversationManager.js
src/prompts/interviewerPrompt.js
src/prompts/questionBank.js
```

#### Interviewer Prompt Structure:
```javascript
{
  role: "You are a professional technical interviewer",
  personality: "Friendly, professional, encouraging",
  objectives: [
    "Assess technical skills",
    "Evaluate communication",
    "Ask follow-up questions",
    "Keep conversation natural"
  ],
  constraints: [
    "30-minute interview duration",
    "Ask 8-10 questions",
    "Allow candidate to finish speaking",
    "Be encouraging and supportive"
  ]
}
```

#### Environment Variables:
```env
GEMINI_LIVE_API_KEY=your_gemini_live_api_key
GEMINI_MODEL=gemini-2.0-flash-exp
INTERVIEW_DURATION_MINUTES=30
MAX_QUESTIONS=10
```

#### Success Criteria:
- ✅ Natural conversation flow
- ✅ Relevant follow-up questions
- ✅ Proper turn-taking
- ✅ Context awareness
- ✅ Professional tone maintained

---

### **PHASE 4: Audio Feedback Loop** (Day 7-8)
**Goal**: AI voice plays back into Google Meet naturally

#### Tasks:
- [ ] Create virtual audio device in browser
- [ ] Implement AudioWorklets for playback
- [ ] Route AI audio to Google Meet
- [ ] Implement Voice Activity Detection (VAD)
- [ ] Handle turn-taking logic
- [ ] Synchronize audio timing
- [ ] Prevent audio feedback loops

#### Files to Create:
```javascript
src/services/audioPlayback.services.js
src/utils/audioWorklet.js
src/utils/vadDetector.js
```

#### Audio Flow:
```
Gemini Response (Audio) 
    ↓
AudioWorklet Processing
    ↓
Virtual Audio Device
    ↓
Google Meet Microphone Input
    ↓
Candidate Hears AI Voice
```

#### Success Criteria:
- ✅ Clear AI voice in meeting
- ✅ No audio feedback/echo
- ✅ Natural conversation pace
- ✅ Proper turn-taking
- ✅ Low latency (<200ms)

---

### **PHASE 5: Post-Interview Evaluation** (Day 9)
**Goal**: Generate comprehensive evaluation reports

#### Tasks:
- [ ] Record full interview audio
- [ ] Save conversation transcript
- [ ] Use existing `scoreInterviewFromAudio()` ✅
- [ ] Create bot-specific evaluation logic
- [ ] Generate JSON report
- [ ] Save to MongoDB
- [ ] Send email notification
- [ ] Generate PDF report (optional)

#### Files to Create/Modify:
```javascript
src/models/botInterview.models.js       [NEW]
src/services/botInterview.services.js   [NEW]
src/services/interviewScoring.services.js [MODIFY - add bot context]
```

#### Database Schema:
```javascript
BotInterview {
  botId: String,
  meetingUrl: String,
  candidateName: String,
  jobRole: String,
  interviewType: String,
  startTime: Date,
  endTime: Date,
  duration: Number,
  audioRecordingUrl: String,
  transcriptText: String,
  conversationLog: [{
    speaker: String,  // 'bot' or 'candidate'
    text: String,
    timestamp: Date,
    audioUrl: String
  }],
  evaluation: {
    overall_score: Number,
    communication_skills: Object,
    technical_assessment: Object,
    strengths: [String],
    weaknesses: [String],
    recommendation: String
  },
  status: String,  // 'scheduled', 'in-progress', 'completed', 'failed'
  createdBy: ObjectId,
  createdAt: Date
}
```

#### API Endpoints:
```
POST /api/v1/meeting-bot/evaluate/:botId
  Response: { evaluation, reportUrl, emailSent }

GET /api/v1/meeting-bot/report/:botId
  Response: { evaluation, transcript, audioUrl }

GET /api/v1/meeting-bot/recordings
  Query: { status, dateFrom, dateTo, candidateName }
  Response: { interviews: [...], total, page }
```

#### Success Criteria:
- ✅ Accurate evaluation scores
- ✅ Detailed feedback generated
- ✅ Report saved to database
- ✅ Email sent successfully
- ✅ Audio recording accessible

---

### **PHASE 6: Integration & Testing** (Day 10-11)
**Goal**: Ensure production-ready stability

#### Tasks:
- [ ] End-to-end testing with real interviews
- [ ] Load testing (5-10 concurrent bots)
- [ ] Error handling for all edge cases
- [ ] Performance optimization
- [ ] Security hardening
- [ ] Logging & monitoring setup
- [ ] Documentation completion

#### Test Scenarios:
1. **Happy Path**: Bot joins → Conducts interview → Generates report
2. **Network Issues**: Handle disconnections, reconnections
3. **Candidate No-Show**: Timeout after 5 minutes
4. **Audio Issues**: Handle poor audio quality
5. **Concurrent Interviews**: Multiple bots running simultaneously
6. **Long Interviews**: 60+ minute interviews
7. **Interruptions**: Candidate leaves/rejoins meeting

#### Success Criteria:
- ✅ 99% uptime
- ✅ <2% error rate
- ✅ Handles 10 concurrent interviews
- ✅ All edge cases covered
- ✅ Complete documentation

---

### **PHASE 7: Production Deployment** (Day 12)
**Goal**: Deploy to production environment

#### Tasks:
- [ ] Create Docker container
- [ ] Set up environment variables
- [ ] Configure CI/CD pipeline
- [ ] Set up monitoring (Sentry, LogRocket)
- [ ] Configure auto-scaling
- [ ] Set up backup systems
- [ ] Create admin dashboard
- [ ] Write deployment documentation

#### Deployment Checklist:
```
□ Docker image built and tested
□ Environment variables configured
□ Database migrations run
□ SSL certificates installed
□ Monitoring tools configured
□ Backup systems active
□ Load balancer configured
□ DNS records updated
□ Health checks passing
□ Documentation complete
```

#### Success Criteria:
- ✅ Production deployment successful
- ✅ Monitoring active
- ✅ Auto-scaling configured
- ✅ Backup systems working
- ✅ Documentation complete

---

## 🔧 TECHNICAL STACK

### Backend:
- **Node.js** + **Express** (existing)
- **Puppeteer** (browser automation)
- **Socket.io** (WebSocket)
- **FFmpeg** (audio processing)
- **MongoDB** (database)
- **Gemini Live API** (AI brain)

### Frontend:
- **React** (existing)
- **Tailwind CSS** (existing)
- **Socket.io-client** (WebSocket)

### Infrastructure:
- **Docker** (containerization)
- **AWS/GCP** (hosting)
- **Supabase** (file storage)
- **Sentry** (error monitoring)

---

## 📦 DEPENDENCIES TO ADD

```json
{
  "dependencies": {
    "socket.io": "^4.8.1",
    "socket.io-client": "^4.8.1",
    "puppeteer-extra": "^3.3.6",
    "puppeteer-extra-plugin-stealth": "^2.11.2",
    "@ricky0123/vad-web": "^0.0.7",
    "ws": "^8.18.0"
  }
}
```

**Already Available** ✅:
- `puppeteer` - Browser automation
- `ffmpeg-static` - Audio processing
- `@google/genai` - Gemini API
- `fluent-ffmpeg` - FFmpeg wrapper

---

## 🔐 ENVIRONMENT VARIABLES

Add to `.env`:

```env
# ============================================
# MEETING BOT CONFIGURATION
# ============================================

# Bot Authentication
BOT_EMAIL=interviewer.bot@yourdomain.com
BOT_PASSWORD=your_secure_bot_password
BOT_NAME=Interview Assistant
BOT_DISPLAY_NAME=AI Interviewer

# Gemini Live API
GEMINI_LIVE_API_KEY=your_gemini_live_api_key
GEMINI_MODEL=gemini-2.0-flash-exp

# WebSocket Configuration
WEBSOCKET_PORT=3001
WEBSOCKET_PATH=/audio-stream
WEBSOCKET_CORS_ORIGIN=http://localhost:5173

# Audio Configuration
AUDIO_SAMPLE_RATE=16000
AUDIO_CHANNELS=1
AUDIO_BITRATE=128k
AUDIO_FORMAT=wav

# Interview Configuration
INTERVIEW_DURATION_MINUTES=30
MAX_QUESTIONS=10
QUESTION_TIMEOUT_SECONDS=120
WAITING_ROOM_TIMEOUT_MINUTES=5

# Puppeteer Configuration
PUPPETEER_HEADLESS=false  # Set to true in production
PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
PUPPETEER_ARGS=--no-sandbox,--disable-setuid-sandbox

# Bot Behavior
BOT_ENABLED=true
MAX_CONCURRENT_BOTS=10
BOT_RETRY_ATTEMPTS=3
BOT_RETRY_DELAY_MS=5000

# Monitoring
SENTRY_DSN=your_sentry_dsn
LOG_LEVEL=info
```

---

## 🌐 API ENDPOINTS

### Bot Management:
```
POST   /api/v1/meeting-bot/start
POST   /api/v1/meeting-bot/stop/:botId
GET    /api/v1/meeting-bot/status/:botId
DELETE /api/v1/meeting-bot/cancel/:botId
```

### Evaluation:
```
POST   /api/v1/meeting-bot/evaluate/:botId
GET    /api/v1/meeting-bot/report/:botId
GET    /api/v1/meeting-bot/report/:botId/pdf
```

### Recordings:
```
GET    /api/v1/meeting-bot/recordings
GET    /api/v1/meeting-bot/recording/:botId
DELETE /api/v1/meeting-bot/recording/:botId
```

### Analytics:
```
GET    /api/v1/meeting-bot/analytics
GET    /api/v1/meeting-bot/analytics/:botId
```

---

## 📊 SUCCESS METRICS

### Performance:
- ✅ Bot join success rate: >99%
- ✅ Audio quality: >95% clarity
- ✅ Response latency: <2 seconds
- ✅ Conversation coherence: >95%
- ✅ Evaluation accuracy: >90%

### Reliability:
- ✅ Uptime: >99.5%
- ✅ Error rate: <2%
- ✅ Concurrent interviews: 10+
- ✅ Recovery time: <30 seconds

### User Experience:
- ✅ Natural conversation flow
- ✅ Professional tone
- ✅ Relevant questions
- ✅ Accurate evaluation
- ✅ Fast report generation

---

## ⚠️ KNOWN CHALLENGES & SOLUTIONS

### Challenge 1: Google Meet Waiting Room
**Problem**: Bot stuck in waiting room
**Solution**: 
- Use bot account pre-approved by meeting organizer
- Implement auto-click "Ask to join" button
- Fallback: Notify admin if stuck >2 minutes

### Challenge 2: Audio Feedback Loop
**Problem**: Bot hears its own voice
**Solution**:
- Use separate audio input/output devices
- Implement echo cancellation
- Use Voice Activity Detection (VAD)

### Challenge 3: Network Latency
**Problem**: Delayed responses feel unnatural
**Solution**:
- Buffer audio in 100ms chunks
- Use Gemini streaming mode
- Implement predictive turn-taking

### Challenge 4: Conversation Context Loss
**Problem**: AI forgets earlier conversation
**Solution**:
- Maintain conversation history
- Use Gemini's context window (1M tokens)
- Implement conversation summarization

### Challenge 5: Concurrent Bot Scaling
**Problem**: Multiple bots overload server
**Solution**:
- Use Docker containers per bot
- Implement queue system
- Auto-scale based on load

---

## 🚀 DEPLOYMENT STRATEGY

### Development Environment:
```bash
# Local testing
npm run dev

# Start WebSocket server
npm run websocket

# Run bot in test mode
npm run bot:test
```

### Staging Environment:
```bash
# Build Docker image
docker build -t interview-bot:staging .

# Run container
docker run -p 3000:3000 -p 3001:3001 interview-bot:staging

# Test with real meetings
npm run bot:staging-test
```

### Production Environment:
```bash
# Build production image
docker build -t interview-bot:prod .

# Deploy to AWS/GCP
kubectl apply -f k8s/deployment.yaml

# Monitor logs
kubectl logs -f deployment/interview-bot
```

---

## 📚 DOCUMENTATION TO CREATE

1. **API Documentation** (Swagger/OpenAPI)
2. **Bot Setup Guide** (for admins)
3. **Interview Configuration Guide** (question templates)
4. **Troubleshooting Guide** (common issues)
5. **Deployment Guide** (production setup)
6. **Security Best Practices**
7. **Monitoring & Alerts Setup**

---

## 🎯 NEXT STEPS

### Immediate Actions:
1. ✅ Review this plan
2. ✅ Confirm timeline (8 or 12 days)
3. ✅ Provide bot Google account credentials
4. ✅ Share interview question templates
5. ✅ Approve evaluation criteria

### Phase 1 Kickoff:
1. Create project structure
2. Set up Puppeteer configuration
3. Implement bot join logic
4. Test with real Google Meet links
5. Deploy Phase 1 for testing

---

## 📞 COMMUNICATION PLAN

### Daily Sync:
- **Time**: 15 minutes
- **Format**: Quick call or Slack
- **Topics**: Progress, blockers, next steps

### Phase Reviews:
- **Time**: 30 minutes
- **Format**: Demo + feedback
- **Frequency**: After each phase completion

### Weekly Status:
- **Time**: 1 hour
- **Format**: Detailed review
- **Topics**: Overall progress, risks, timeline

---

## ✅ ACCEPTANCE CRITERIA

### Phase 1 Complete When:
- [ ] Bot joins meeting successfully
- [ ] Bypasses waiting room
- [ ] Mic/camera enabled
- [ ] Error handling works
- [ ] API endpoints functional

### Phase 2 Complete When:
- [ ] Audio captured cleanly
- [ ] WebSocket streaming works
- [ ] Audio quality acceptable
- [ ] Buffering stable
- [ ] Monitoring active

### Phase 3 Complete When:
- [ ] AI conducts coherent interview
- [ ] Questions relevant
- [ ] Follow-ups intelligent
- [ ] Context maintained
- [ ] Professional tone

### Phase 4 Complete When:
- [ ] AI voice plays in meeting
- [ ] No audio feedback
- [ ] Natural conversation pace
- [ ] Turn-taking smooth
- [ ] Low latency

### Phase 5 Complete When:
- [ ] Evaluation report generated
- [ ] Scores accurate
- [ ] Feedback actionable
- [ ] Email sent
- [ ] Data saved

### Production Ready When:
- [ ] All phases complete
- [ ] Testing passed
- [ ] Documentation complete
- [ ] Monitoring active
- [ ] Deployed successfully

---

## 💰 COST ESTIMATE

### Development:
- **Implementation**: 8-12 days
- **Testing**: 2-3 days
- **Deployment**: 1 day

### Operational (per interview):
- **Gemini Live API**: $0.002-0.005/min
- **Audio processing**: Negligible
- **Storage**: $0.001
- **Total per 30-min interview**: ~$0.06-0.15

### Infrastructure (monthly):
- **Server**: $50-200 (AWS/GCP)
- **Storage**: $10-50 (Supabase)
- **Monitoring**: $20-50 (Sentry)
- **Total**: ~$80-300/month

---

## 🎉 FINAL NOTES

This is a **production-ready** implementation plan. Every phase is designed to be:
- ✅ **Testable**: Clear success criteria
- ✅ **Scalable**: Handles multiple concurrent bots
- ✅ **Maintainable**: Clean code structure
- ✅ **Documented**: Comprehensive guides
- ✅ **Monitored**: Full observability

**Ready to start? Let's build this! 🚀**

---

## 📝 VERSION HISTORY

- **v1.0** (2025-01-31): Initial plan created
- **Status**: Ready for implementation
- **Next Update**: After Phase 1 completion

---

**For questions or clarifications, refer to this document in new chat sessions.**
