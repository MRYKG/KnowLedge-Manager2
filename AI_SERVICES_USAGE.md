# AI Services Usage in Your Project

## OpenAI Usage (3 Places)

### 1. **Text-to-Speech (TTS)** - Voice Generation
**File:** `src/routes/speech.routes.js`
**Endpoint:** `POST /api/v1/speech/synthesize`
**Purpose:** Converts AI interviewer's text questions into natural-sounding speech
**Model:** `tts-1-hd` with `nova` voice
**API:** `https://api.openai.com/v1/audio/speech`
**Cost:** ~$15 per 1M characters

```javascript
// Converts text to audio for AI interviewer voice
const response = await axios.post('https://api.openai.com/v1/audio/speech', {
  model: 'tts-1-hd',
  voice: 'nova',
  input: text,
  speed: 1.0
});
```

### 2. **Speech-to-Text (STT)** - Transcription
**File:** `src/routes/speech.routes.js`
**Endpoint:** `POST /api/v1/speech/transcribe`
**Purpose:** Converts audio recordings to text (backup/alternative to browser SpeechRecognition)
**Model:** `whisper-1`
**API:** `https://api.openai.com/v1/audio/transcriptions`
**Cost:** $0.006 per minute

```javascript
// Transcribes audio files to text
const response = await axios.post('https://api.openai.com/v1/audio/transcriptions', formData, {
  headers: {
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
  }
});
```

### 3. **Interview Scoring/Analysis**
**File:** `src/services/interviewScoring.services.js`
**Purpose:** Analyzes interview transcripts and generates communication scores
**Model:** Configurable (default: GPT-4 or GPT-3.5)
**API:** `https://api.openai.com/v1/chat/completions`
**Used:** After interview completion to score performance

```javascript
const openai = new OpenAI({ apiKey });
const response = await openai.chat.completions.create({
  model: model || 'gpt-4',
  messages: [/* scoring prompt */]
});
```

---

## Google Gemini AI Usage (1 Place)

### **Interview Question Generation**
**File:** `src/services/aiInterview.service.js`
**Function:** `generateNextQuestion()`
**Purpose:** Generates unique interview questions during the live AI interview
**Model:** `gemini-2.5-flash`
**API:** Google Generative AI
**Cost:** Free tier available, then pay-as-you-go

```javascript
const genAI = new GoogleGenerativeAI(config.GOOGLE_GENAI_API_KEY);
const model = genAI.getGenerativeModel({ 
  model: "gemini-2.5-flash",
  generationConfig: {
    temperature: 1.0,
    topP: 0.95,
    topK: 64,
    maxOutputTokens: 100,
  }
});

const result = await model.generateContent(prompt);
const question = result.response.text();
```

---

## Summary Table

| Service | Provider | Purpose | File | Cost |
|---------|----------|---------|------|------|
| **TTS (Voice)** | OpenAI | AI interviewer speaks | `speech.routes.js` | $15/1M chars |
| **STT (Transcription)** | OpenAI | Audio to text | `speech.routes.js` | $0.006/min |
| **Interview Scoring** | OpenAI | Analyze performance | `interviewScoring.services.js` | Varies by model |
| **Question Generation** | Google Gemini | Generate interview questions | `aiInterview.service.js` | Free tier available |

---

## Why Two Different AI Services?

### OpenAI is used for:
- **Audio processing** (TTS/STT) - OpenAI has the best audio models (Whisper, TTS)
- **Interview scoring** - GPT-4 provides detailed analysis and structured output

### Google Gemini is used for:
- **Question generation** - Faster, cheaper, and good enough for generating questions
- **Cost optimization** - Gemini Flash is free/cheaper than GPT-4 for simple tasks

---

## Environment Variables Required

```env
# OpenAI (for TTS, STT, Scoring)
OPENAI_API_KEY=sk-proj-...

# Google Gemini (for Question Generation)
GOOGLE_GENAI_API_KEY=AIzaSy...
```

---

## Can You Switch?

### Replace Gemini with OpenAI for Questions?
✅ Yes, but it will cost more. Change in `aiInterview.service.js`:
```javascript
// Replace GoogleGenerativeAI with OpenAI
import OpenAI from 'openai';
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
```

### Replace OpenAI TTS with Google?
❌ Not recommended - OpenAI's TTS quality is superior

### Use browser SpeechRecognition instead of OpenAI STT?
✅ Already doing this! The frontend uses browser's built-in speech recognition (free)
