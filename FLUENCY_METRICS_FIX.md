# Fluency Metrics Fix - Repetition Control & Sentence Completion

## Problem
Repetition Control and Sentence Completion were showing 0/10 for all candidates.

## Root Causes Found

### 1. ❌ Database Schema Missing Fields
**File:** `src/models/interview.models.js`
**Issue:** The `language_quality` object didn't include `repetition_control` and `sentence_completion` fields.
**Status:** ✅ FIXED

### 2. ❌ Audio Analysis Prompt Missing Fields  
**File:** `src/services/interviewScoring.services.js`
**Issue:** The `getAudioAnalysisPrompt()` function's JSON template was missing these two fields in the `language_quality` object.
**Status:** ✅ FIXED

### 3. ❌ Audio Prompt Missing Instructions
**File:** `src/services/interviewScoring.services.js`
**Issue:** The audio prompt didn't explicitly instruct the LLM to assess repetition control and sentence completion.
**Status:** ✅ FIXED

## Changes Made

### 1. Database Schema Update
```javascript
language_quality: {
  grammar_score: Number,
  clarity_score: Number,
  fluency_score: Number,
  repetition_control: Number,        // ✅ ADDED
  sentence_completion: Number,       // ✅ ADDED
  incorrect_or_awkward_phrases: [String]
}
```

### 2. Audio Prompt JSON Template Update
Added `repetition_control` and `sentence_completion` to the expected JSON response format in `getAudioAnalysisPrompt()`.

### 3. Audio Prompt Instructions Update
Added explicit instructions:
```
- Assess repetition control (0-10): How well does the candidate avoid repeating words/phrases unnecessarily?
- Assess sentence completion (0-10): Does the candidate finish sentences clearly without trailing off?
```

### 4. Debug Logging Added
Added console logging to verify LLM responses include these fields:
```javascript
console.log("Language quality fields:", result.language_quality);
```

## Testing Steps

1. **Restart Backend Server** - The schema changes require a server restart
2. **Upload New Interview** - Process a new audio/video file
3. **Check Backend Logs** - Verify the console shows:
   ```
   Language quality fields: {
     grammar_score: X,
     clarity_score: X,
     fluency_score: X,
     repetition_control: X,    // Should have a value
     sentence_completion: X,   // Should have a value
     ...
   }
   ```
4. **Check Frontend** - The Fluency section should now show actual scores instead of 0/10

## Why It Was Happening

1. The LLM (GPT/Gemini) was NOT generating these fields because:
   - The audio prompt didn't ask for them in the JSON template
   - The audio prompt didn't have instructions to assess them

2. Even if the transcript-based prompt was generating them, the database schema didn't have fields to store them, so they were being dropped during save.

3. The frontend was trying to read fields that didn't exist in the database, resulting in `undefined` → displayed as 0.

## Files Modified

1. ✅ `src/models/interview.models.js` - Added fields to schema
2. ✅ `src/services/interviewScoring.services.js` - Updated audio prompt template and instructions
3. ✅ `src/services/interviewScoring.services.js` - Added debug logging

## Note for Existing Data

Interviews processed BEFORE this fix will still show 0/10 because they don't have these fields in the database. To fix them, you would need to:
- Reprocess those interviews, OR
- Manually update the database records

## Verification Checklist

- [ ] Backend server restarted
- [ ] New file uploaded and processed
- [ ] Backend logs show `repetition_control` and `sentence_completion` values
- [ ] Frontend displays non-zero scores for these metrics
- [ ] Database record contains these fields when queried directly
