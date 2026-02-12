# Recall.ai Meeting Bot Integration - Production Ready

## Overview
This implementation uses Recall.ai to automatically join Google Meet interviews on behalf of users, record sessions, transcribe conversations, and analyze candidate performance.

## Architecture

### Core Components

1. **Recall Service** (`src/services/recall.service.js`)
   - Direct API integration with Recall.ai
   - Bot lifecycle management (create, monitor, leave)
   - Recording and transcript retrieval

2. **Interview Bot Service** (`src/services/interviewBot.service.js`)
   - Orchestrates complete interview workflow
   - Monitors bot status in real-time
   - Processes recordings and generates reports

3. **Database Models** (`src/models/recallBot.models.js`)
   - Stores bot session data
   - Tracks interview progress
   - Links to interview records

4. **API Controllers** (`src/controllers/recallBot.controller.js`)
   - RESTful endpoints for bot operations
   - Webhook handler for Recall.ai events

## Setup Instructions

### 1. Get Recall.ai API Key
```bash
# Sign up at https://recall.ai
# Navigate to API Settings
# Generate API key
```

### 2. Update Environment Variables
```env
RECALL_API_KEY=your_recall_api_key_here
RECALL_WEBHOOK_URL=https://yourdomain.com/api/v1/recall/webhook
```

### 3. Install Dependencies
```bash
npm install axios
```

### 4. Configure Webhooks
Set up webhook URL in Recall.ai dashboard:
- URL: `https://yourdomain.com/api/v1/recall/webhook`
- Events: bot.status_change, bot.recording_ready, bot.transcript_ready, bot.error

## API Endpoints

### Schedule Interview with Bot
```http
POST /api/v1/interview-scheduler/schedule
Authorization: Bearer <token>
Content-Type: application/json

{
  "meetingUrl": "https://meet.google.com/abc-defg-hij",
  "candidateEmail": "candidate@example.com",
  "jobDescription": "Senior Software Engineer",
  "questions": [
    "Tell me about your experience with Node.js",
    "Describe a challenging project you worked on"
  ],
  "scheduledTime": "2024-01-15T10:00:00Z"
}
```

### Get Bot Status
```http
GET /api/v1/recall/:botId/status
Authorization: Bearer <token>
```

### End Interview
```http
POST /api/v1/recall/:botId/end
Authorization: Bearer <token>
```

### Get Recording
```http
GET /api/v1/recall/:botId/recording
Authorization: Bearer <token>
```

### Get Transcript
```http
GET /api/v1/recall/:botId/transcript
Authorization: Bearer <token>
```

### List All Bots
```http
GET /api/v1/recall/list?status=in_meeting
Authorization: Bearer <token>
```

## Workflow

### 1. Schedule Interview
```javascript
// Frontend creates interview and bot
const response = await fetch('/api/v1/interview-scheduler/schedule', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    meetingUrl: 'https://meet.google.com/xxx-yyyy-zzz',
    candidateEmail: 'candidate@example.com',
    jobDescription: 'Full Stack Developer',
    questions: ['Question 1', 'Question 2']
  })
});
```

### 2. Bot Joins Meeting
- Recall.ai bot automatically joins at scheduled time
- Status updates via webhooks
- Real-time monitoring every 30 seconds

### 3. Recording & Transcription
- Bot records audio/video
- Real-time transcription with speaker identification
- Automatic storage in database

### 4. Post-Interview Processing
- Transcript analysis using AI
- Candidate scoring
- PDF report generation
- Upload to Supabase storage

### 5. Results Delivery
- Email notification with report
- Dashboard updates
- Interview status: completed

## Bot Status Flow

```
created → joining → in_meeting → recording → leaving → completed
                                                    ↓
                                                 failed
```

## Webhook Events

### bot.status_change
```json
{
  "event": "bot.status_change",
  "data": {
    "bot_id": "bot_123",
    "status": {
      "code": "in_meeting"
    }
  }
}
```

### bot.recording_ready
```json
{
  "event": "bot.recording_ready",
  "data": {
    "bot_id": "bot_123",
    "video_url": "https://...",
    "audio_url": "https://...",
    "duration": 1800
  }
}
```

### bot.transcript_ready
```json
{
  "event": "bot.transcript_ready",
  "data": {
    "bot_id": "bot_123",
    "words": [...],
    "speakers": [...]
  }
}
```

## Error Handling

### Common Errors
1. **Invalid Meeting URL**: Validate Google Meet URL format
2. **Bot Creation Failed**: Check API key and quota
3. **Meeting Not Started**: Bot waits in waiting room (5 min timeout)
4. **Recording Failed**: Verify meeting permissions

### Retry Logic
```javascript
// Automatic retry for transient failures
const maxRetries = 3;
let attempt = 0;

while (attempt < maxRetries) {
  try {
    await recallService.createBot(meetingUrl);
    break;
  } catch (error) {
    attempt++;
    if (attempt === maxRetries) throw error;
    await sleep(5000 * attempt);
  }
}
```

## Security Best Practices

1. **API Key Protection**
   - Store in environment variables
   - Never commit to version control
   - Rotate regularly

2. **Webhook Verification**
   - Validate webhook signatures
   - Use HTTPS only
   - Implement rate limiting

3. **Data Privacy**
   - Encrypt recordings at rest
   - Secure transcript storage
   - GDPR compliance

4. **Access Control**
   - JWT authentication required
   - Role-based permissions
   - Audit logging

## Monitoring & Logging

### Key Metrics
- Bot creation success rate
- Average interview duration
- Transcription accuracy
- Processing time

### Logging
```javascript
// Log all bot operations
console.log(`[RecallBot] Created bot ${botId} for interview ${interviewId}`);
console.log(`[RecallBot] Status: ${status} at ${timestamp}`);
console.log(`[RecallBot] Processing completed in ${duration}ms`);
```

## Cost Optimization

1. **Recording Settings**
   - Use audio-only when video not needed
   - Optimize recording quality
   - Set maximum duration limits

2. **Transcription**
   - Use meeting captions (free)
   - Batch processing for analysis
   - Cache results

3. **Storage**
   - Compress recordings
   - Archive old interviews
   - Delete after retention period

## Testing

### Unit Tests
```javascript
// Test bot creation
describe('RecallService', () => {
  it('should create bot successfully', async () => {
    const bot = await recallService.createBot(meetingUrl);
    expect(bot.id).toBeDefined();
  });
});
```

### Integration Tests
```javascript
// Test complete workflow
describe('Interview Workflow', () => {
  it('should complete full interview cycle', async () => {
    const interview = await scheduleInterview(data);
    // Wait for completion
    const result = await waitForCompletion(interview.botId);
    expect(result.status).toBe('completed');
  });
});
```

## Troubleshooting

### Bot Not Joining
- Verify meeting URL is valid
- Check bot is not in waiting room
- Ensure meeting has started

### No Recording
- Verify recording permissions
- Check storage quota
- Review bot logs

### Transcript Missing
- Ensure transcription enabled
- Check audio quality
- Verify speaker detection

## Production Checklist

- [ ] Recall.ai API key configured
- [ ] Webhook URL publicly accessible
- [ ] Database indexes created
- [ ] Error monitoring setup
- [ ] Backup strategy implemented
- [ ] Rate limiting configured
- [ ] SSL/TLS enabled
- [ ] Logging configured
- [ ] Cost alerts setup
- [ ] Documentation updated

## Support

For issues or questions:
- Recall.ai Docs: https://docs.recall.ai
- API Status: https://status.recall.ai
- Support: support@recall.ai
