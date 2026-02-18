# Quick Start Guide - Recall.ai Meeting Bot

## Prerequisites
- Node.js 16+
- MongoDB running
- Recall.ai account with API key
- Google Meet access

## Installation

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Add to `.env`:
```env
RECALL_API_KEY=your_recall_api_key_here
RECALL_WEBHOOK_URL=https://yourdomain.com/api/v1/recall/webhook
```

### 3. Start Server
```bash
npm run dev
```

## Usage

### Schedule an Interview

**API Request:**
```bash
curl -X POST http://localhost:3000/api/v1/interview-scheduler/schedule \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "meetingUrl": "https://meet.google.com/abc-defg-hij",
    "candidateEmail": "candidate@example.com",
    "jobDescription": "Senior Software Engineer",
    "questions": [
      "Tell me about your experience",
      "Describe a challenging project"
    ]
  }'
```

**Response:**
```json
{
  "statusCode": 201,
  "data": {
    "interview": {
      "_id": "interview_id",
      "candidateEmail": "candidate@example.com",
      "status": "scheduled"
    },
    "bot": {
      "botId": "bot_123",
      "status": "created",
      "meetingUrl": "https://meet.google.com/abc-defg-hij"
    }
  },
  "message": "Interview scheduled with bot"
}
```

### Check Bot Status
```bash
curl http://localhost:3000/api/v1/recall/bot_123/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### End Interview Early
```bash
curl -X POST http://localhost:3000/api/v1/recall/bot_123/end \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get Recording
```bash
curl http://localhost:3000/api/v1/recall/bot_123/recording \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get Transcript
```bash
curl http://localhost:3000/api/v1/recall/bot_123/transcript \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Frontend Integration

### 1. Add Components
Copy these files to your frontend:
- `frontend/src/components/InterviewScheduler.jsx`
- `frontend/src/components/BotMonitor.jsx`

### 2. Add Routes
```javascript
import InterviewScheduler from './components/InterviewScheduler';
import BotMonitor from './components/BotMonitor';

// In your router
<Route path="/schedule-interview" element={<InterviewScheduler />} />
<Route path="/bot/:botId" element={<BotMonitor />} />
```

### 3. Configure API URL
Add to `frontend/.env`:
```env
VITE_API_URL=http://localhost:3000
```

## Webhook Setup

### For Local Development (using ngrok)
```bash
# Install ngrok
npm install -g ngrok

# Start tunnel
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Update .env:
RECALL_WEBHOOK_URL=https://abc123.ngrok.io/api/v1/recall/webhook
```

### For Production
1. Deploy your backend to a server with HTTPS
2. Update webhook URL in Recall.ai dashboard
3. Verify webhook is receiving events

## Testing

### Test Bot Creation
```javascript
// test-bot.js
import recallService from './src/services/recall.service.js';

const testBot = async () => {
  try {
    const bot = await recallService.createBot(
      'https://meet.google.com/test-meeting',
      { test: true }
    );
    console.log('Bot created:', bot.id);
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testBot();
```

Run: `node test-bot.js`

## Workflow Example

### Complete Interview Flow

1. **Schedule Interview**
   ```javascript
   POST /api/v1/interview-scheduler/schedule
   // Returns: { interview, bot }
   ```

2. **Bot Joins Meeting** (automatic)
   - Status: `created` → `joining` → `in_meeting`
   - Webhook notifications sent

3. **Interview Conducted**
   - Bot records audio/video
   - Real-time transcription
   - Status: `recording`

4. **Interview Ends**
   - Candidate leaves or manual end
   - Status: `leaving` → `completed`

5. **Processing** (automatic)
   - Transcript analysis
   - Candidate scoring
   - PDF report generation
   - Email notification

6. **Results Available**
   ```javascript
   GET /api/v1/recall/:botId/recording
   GET /api/v1/recall/:botId/transcript
   ```

## Monitoring

### Check Active Bots
```bash
curl http://localhost:3000/api/v1/recall/list?status=in_meeting \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Database Queries
```javascript
// MongoDB shell
db.recallbots.find({ status: 'in_meeting' })
db.recallbots.countDocuments({ status: 'completed' })
```

## Troubleshooting

### Bot Not Joining
- Verify meeting URL is correct
- Check bot is not stuck in waiting room
- Ensure meeting has started

### No Webhook Events
- Verify webhook URL is publicly accessible
- Check ngrok tunnel is running (dev)
- Review server logs for errors

### Recording Failed
- Check Recall.ai quota
- Verify meeting permissions
- Review bot logs in dashboard

## Cost Estimation

Recall.ai Pricing (approximate):
- Bot creation: $0.10
- Recording (per minute): $0.02
- Transcription: Included
- Storage: $0.01/GB

Example: 30-minute interview = ~$0.70

## Next Steps

1. ✅ Set up Recall.ai account
2. ✅ Configure environment variables
3. ✅ Test bot creation
4. ✅ Set up webhooks
5. ✅ Schedule test interview
6. ✅ Monitor bot status
7. ✅ Review results

## Support Resources

- Recall.ai Docs: https://docs.recall.ai
- API Reference: https://docs.recall.ai/api-reference
- Status Page: https://status.recall.ai
- Support: support@recall.ai

## Production Deployment

### Environment Variables
```env
NODE_ENV=production
RECALL_API_KEY=prod_key_here
RECALL_WEBHOOK_URL=https://api.yourdomain.com/api/v1/recall/webhook
MONGO_URI=mongodb://prod-server/db
```

### PM2 Configuration
```bash
pm2 start server.js --name "interview-bot"
pm2 save
pm2 startup
```

### Nginx Configuration
```nginx
location /api/v1/recall/webhook {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
}
```

## Security Checklist

- [ ] API keys in environment variables
- [ ] HTTPS enabled
- [ ] Webhook signature verification
- [ ] Rate limiting configured
- [ ] JWT authentication enabled
- [ ] CORS properly configured
- [ ] Input validation implemented
- [ ] Error messages sanitized
- [ ] Logging configured
- [ ] Monitoring alerts set up
