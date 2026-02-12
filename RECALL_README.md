# 🤖 AI Interview Bot with Recall.ai

> Production-ready meeting bot that automatically joins Google Meet interviews, records sessions, transcribes conversations, and analyzes candidate performance.

## 🌟 Features

- ✅ **Automatic Meeting Join**: Bot joins Google Meet on your behalf
- ✅ **Recording**: Captures audio and video of entire interview
- ✅ **Real-time Transcription**: Speaker-identified transcripts
- ✅ **AI Analysis**: Automatic candidate evaluation and scoring
- ✅ **PDF Reports**: Professional interview reports with insights
- ✅ **Webhook Integration**: Real-time status updates
- ✅ **Dashboard Monitoring**: Track all active interviews
- ✅ **Scalable Architecture**: Handle multiple concurrent interviews

## 📋 Prerequisites

- Node.js 16+ and npm
- MongoDB 4.4+
- Recall.ai account ([Sign up](https://recall.ai))
- Google Meet access
- Supabase account (for storage)

## 🚀 Quick Start

### 1. Clone and Install
```bash
cd "NewKnowledge Manager"
npm install
```

### 2. Configure Environment
Add to `.env`:
```env
# Recall.ai Configuration
RECALL_API_KEY=your_recall_api_key_here
RECALL_WEBHOOK_URL=https://yourdomain.com/api/v1/recall/webhook

# Existing configurations...
MONGO_URI=mongodb://localhost:27017/knowledge_manager
JWT_SECRET=your_jwt_secret
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key
```

### 3. Start Server
```bash
npm run dev
```

### 4. Test Integration
```bash
node test-recall-integration.js
```

## 📚 Documentation

- **[Complete Integration Guide](./RECALL_AI_INTEGRATION.md)** - Full documentation
- **[Quick Start Guide](./RECALL_QUICKSTART.md)** - Get started in 5 minutes
- **[Implementation Summary](./RECALL_IMPLEMENTATION_SUMMARY.md)** - What's included

## 🎯 Usage

### Schedule an Interview

**Using API:**
```bash
curl -X POST http://localhost:3000/api/v1/interview-scheduler/schedule \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "meetingUrl": "https://meet.google.com/abc-defg-hij",
    "candidateEmail": "candidate@example.com",
    "jobDescription": "Senior Software Engineer",
    "questions": [
      "Tell me about your experience with Node.js",
      "Describe a challenging project you worked on"
    ]
  }'
```

**Using Frontend:**
```javascript
import InterviewScheduler from './components/InterviewScheduler';

function App() {
  return <InterviewScheduler />;
}
```

### Monitor Bot Status

**Using API:**
```bash
curl http://localhost:3000/api/v1/recall/bot_123/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Using Frontend:**
```javascript
import BotMonitor from './components/BotMonitor';

function App() {
  return <BotMonitor botId="bot_123" />;
}
```

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────┐
│                     Frontend (React)                      │
│  ┌─────────────────────┐  ┌──────────────────────┐      │
│  │ InterviewScheduler  │  │    BotMonitor        │      │
│  └─────────────────────┘  └──────────────────────┘      │
└────────────────────┬─────────────────┬───────────────────┘
                     │                 │
                     ▼                 ▼
┌──────────────────────────────────────────────────────────┐
│                  Backend (Express.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Routes     │→ │ Controllers  │→ │   Services   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└────────┬──────────────────┬──────────────────┬──────────┘
         │                  │                  │
         ▼                  ▼                  ▼
    ┌─────────┐      ┌──────────┐      ┌──────────┐
    │ MongoDB │      │Recall.ai │      │ Supabase │
    │         │      │   API    │      │ Storage  │
    └─────────┘      └──────────┘      └──────────┘
```

## 📁 Project Structure

```
src/
├── config/
│   └── recall.config.js          # Recall.ai configuration
├── controllers/
│   ├── recallBot.controller.js   # Bot API endpoints
│   └── interviewScheduler.controller.js
├── models/
│   └── recallBot.models.js       # Bot database schema
├── routes/
│   ├── recallBot.routes.js       # Bot routes
│   └── interviewScheduler.routes.js
└── services/
    ├── recall.service.js         # Recall.ai API client
    └── interviewBot.service.js   # Bot orchestration

frontend/src/components/
├── InterviewScheduler.jsx        # Schedule UI
└── BotMonitor.jsx                # Monitor UI
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/interview-scheduler/schedule` | Schedule interview with bot |
| GET | `/api/v1/recall/:botId/status` | Get bot status |
| POST | `/api/v1/recall/:botId/end` | End interview early |
| GET | `/api/v1/recall/:botId/recording` | Get recording URLs |
| GET | `/api/v1/recall/:botId/transcript` | Get transcript |
| GET | `/api/v1/recall/list` | List all bots |
| POST | `/api/v1/recall/webhook` | Webhook handler |

## 🔄 Workflow

1. **Schedule** → Create interview and bot
2. **Join** → Bot automatically joins Google Meet
3. **Record** → Capture audio, video, and transcript
4. **Analyze** → AI evaluates candidate performance
5. **Report** → Generate and deliver PDF report
6. **Notify** → Email results to stakeholders

## 🎨 Frontend Components

### InterviewScheduler
Schedule new interviews with bot integration.

```jsx
<InterviewScheduler />
```

Features:
- Meeting URL input
- Candidate details
- Job description
- Custom questions
- Schedule time picker

### BotMonitor
Real-time bot status monitoring.

```jsx
<BotMonitor botId="bot_123" />
```

Features:
- Live status updates
- Recording downloads
- Transcript view
- Analysis results
- End interview button

## 🔐 Security

- ✅ JWT authentication on all endpoints
- ✅ API keys in environment variables
- ✅ Input validation and sanitization
- ✅ HTTPS for webhooks
- ✅ Rate limiting support
- ✅ CORS configuration
- ✅ Error message sanitization

## 🧪 Testing

### Run Integration Tests
```bash
node test-recall-integration.js
```

### Manual Testing
1. Schedule a test interview
2. Join Google Meet with test account
3. Verify bot joins automatically
4. Check recording and transcript
5. Review analysis results

## 📊 Monitoring

### Check Active Bots
```bash
curl http://localhost:3000/api/v1/recall/list?status=in_meeting \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Database Queries
```javascript
// MongoDB
db.recallbots.find({ status: 'in_meeting' })
db.recallbots.countDocuments({ status: 'completed' })
```

## 🐛 Troubleshooting

### Bot Not Joining
- Verify meeting URL format
- Check bot not in waiting room
- Ensure meeting has started

### No Webhook Events
- Verify webhook URL is public
- Check ngrok tunnel (dev)
- Review server logs

### Recording Failed
- Check Recall.ai quota
- Verify meeting permissions
- Review bot dashboard

## 💰 Cost Estimation

Recall.ai pricing (approximate):
- Bot creation: $0.10
- Recording: $0.02/minute
- Transcription: Included
- Storage: $0.01/GB

**Example:** 30-minute interview ≈ $0.70

## 🚀 Deployment

### Production Setup
```bash
# Set environment
export NODE_ENV=production
export RECALL_API_KEY=prod_key
export RECALL_WEBHOOK_URL=https://api.yourdomain.com/webhook

# Start with PM2
pm2 start server.js --name interview-bot
pm2 save
```

### Webhook Configuration
1. Deploy backend with HTTPS
2. Update webhook URL in Recall.ai dashboard
3. Test webhook delivery
4. Monitor webhook logs

## 📈 Scaling

- Use Redis for session management
- Implement job queue for processing
- Add load balancer for multiple instances
- Use CDN for static assets
- Optimize database queries with indexes

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

- **Documentation**: See `/docs` folder
- **Issues**: GitHub Issues
- **Recall.ai Support**: support@recall.ai
- **Email**: your-email@example.com

## 🎉 Acknowledgments

- [Recall.ai](https://recall.ai) - Meeting bot platform
- [OpenAI](https://openai.com) - AI analysis
- [Supabase](https://supabase.com) - Storage solution

---

**Built with ❤️ for automated interview management**
