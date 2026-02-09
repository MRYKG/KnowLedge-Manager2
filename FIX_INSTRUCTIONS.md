# AI Interview Error Fix Instructions

## Root Causes Identified:

### 1. **CRITICAL: Invalid/Expired OpenAI API Key**
- The OpenAI API key in `.env` is expired or invalid
- This causes 500 errors on `/api/v1/speech/synthesize` endpoint
- **SOLUTION**: Get a new valid OpenAI API key from https://platform.openai.com/api-keys

### 2. **Google GenAI API Incorrect Usage**
- Wrong import and method calls
- **FIXED**: Changed from `GoogleGenAI` to `GoogleGenerativeAI` and corrected method calls

### 3. **SpeechRecognition "already started" Error**
- React StrictMode causes double-mounting
- **FIXED**: Added check to prevent starting recognition if already running

## Steps to Fix:

### Step 1: Update OpenAI API Key (REQUIRED)
1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Update `.env` file:
```env
OPENAI_API_KEY=your_new_valid_key_here
```
4. Make sure you have credits in your OpenAI account

### Step 2: Restart Backend Server
```bash
# Stop the current server (Ctrl+C)
# Then restart:
npm start
# or
node server.js
```

### Step 3: Clear Browser Cache
- Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
- Or clear browser cache completely

### Step 4: Test the Interview
1. Navigate to AI Interview page
2. Grant camera/microphone permissions
3. Start interview
4. Check browser console - errors should be gone

## What Was Fixed in Code:

### File: `src/services/aiInterview.service.js`
- ✅ Fixed Google GenAI import and initialization
- ✅ Fixed model.generateContent() method call

### File: `frontend/src/hooks/useConversation.js`
- ✅ Fixed SpeechRecognition to check if already running before starting

### File: `src/routes/speech.routes.js`
- ✅ Added better error logging for OpenAI API issues

## Expected Behavior After Fix:
- ✅ No 500 errors on speech synthesis
- ✅ No 500 errors on AI interviewer turn
- ✅ No "already started" SpeechRecognition errors
- ✅ AI should speak questions properly
- ✅ Speech recognition should work smoothly

## If Still Getting Errors:

1. **Check backend console logs** - Look for specific error messages
2. **Verify OpenAI API key** - Test it with a simple curl command:
```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer YOUR_API_KEY"
```
3. **Check OpenAI account credits** - Make sure you have available credits
4. **Verify Google GenAI API key** - Make sure `GOOGLE_GENAI_API_KEY` in `.env` is valid
