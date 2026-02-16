import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

export const scoreInterview = async (transcript, candidateName = null, customApiKey = null, selectedModel = null) => {
  try {
    console.log("Starting interview scoring...");
    
    // Default to OpenAI GPT-4 for better scoring accuracy
    const model = selectedModel || "gpt-4o-mini";
    console.log("Using model:", model);
    
    // Determine if it's a GPT or Gemini model
    const isGPTModel = model.includes('gpt');
    
    if (isGPTModel) {
      return await scoreWithOpenAI(transcript, candidateName, customApiKey, model);
    } else {
      return await scoreWithGemini(transcript, candidateName, customApiKey, model);
    }
  } catch (error) {
    console.error("Error in scoreInterview:", error.message);
    throw error;
  }
};

// NEW: Score interview from audio directly
export const scoreInterviewFromAudio = async (audioUrl, candidateName = null, customApiKey = null, selectedModel = null) => {
  try {
    console.log("Starting audio-direct interview scoring...");
    console.log("Audio URL:", audioUrl);
    console.log("Selected model:", selectedModel);
    
    const model = selectedModel || "gemini-2.5-flash";
    
    // Only Gemini models support audio input
    const isGPTModel = model.includes('gpt');
    
    if (isGPTModel) {
      return await scoreWithOpenAIAudio(audioUrl, candidateName, customApiKey, model);
    } else {
      return await scoreWithGeminiAudio(audioUrl, candidateName, customApiKey, model);
    }
  } catch (error) {
    console.error("Error in scoreInterviewFromAudio:", error.message);
    throw error;
  }
};

// OpenAI scoring function
const scoreWithOpenAI = async (transcript, candidateName, customApiKey, model) => {
  const apiKey = customApiKey || process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error("OpenAI API key not configured");
  }
  
  const openai = new OpenAI({ apiKey });
  
  const prompt = getAnalysisPrompt(transcript, candidateName);
  
  const response = await openai.chat.completions.create({
    model: model,
    messages: [{ role: "user", content: prompt }],
    temperature: 0, // Deterministic output
    max_tokens: 4096,
    top_p: 1, // Use full probability distribution
    seed: 12345, // Consistent seed for reproducibility
  });
  
  const rawText = response.choices[0].message.content;
  return parseResponse(rawText);
};

// Gemini scoring function
const scoreWithGemini = async (transcript, candidateName, customApiKey, model) => {
  const apiKey = customApiKey || process.env.GOOGLE_GENAI_API_KEY;
  
  const genAI = new GoogleGenAI({ apiKey });
  
  const prompt = getAnalysisPrompt(transcript, candidateName);
  
  const modelResponse = await genAI.models.generateContent({
    model: model,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0, // Deterministic output
      maxOutputTokens: 4096,
      topP: 1, // Use full probability distribution
      topK: 1, // Most deterministic
    }
  });
  
  const rawText = modelResponse.candidates[0].content.parts[0].text;
  return parseResponse(rawText);
};

// Shared prompt generation
const getAnalysisPrompt = (transcript, candidateName) => {
  const candidateInfo = candidateName ? `\nCandidate Name (from filename): ${candidateName}` : '';
  
  return `
You are an expert interview communication coach. Analyze this transcript with OBJECTIVE, CONSISTENT scoring.

CRITICAL RULES FOR CONSISTENCY:
1. ALWAYS use the same scoring criteria for the same quality of response
2. Temperature is 0 - your scores MUST be deterministic
3. Use the rubric below EXACTLY - no subjective interpretation
4. Same transcript = EXACT same scores every time
5. Base scores ONLY on observable evidence in transcript
6. Do NOT vary scores based on "feeling" - use the rubric

SCORING RUBRIC (0-10 scale):

FLUENCY (25% weight):
- 9-10: Smooth, natural flow with no hesitations
- 7-8: Mostly fluent with minor pauses
- 5-6: Noticeable hesitations but understandable
- 3-4: Frequent pauses, choppy delivery
- 0-2: Very difficult to follow, constant interruptions

CLARITY (20% weight):
- 9-10: Crystal clear, well-articulated, easy to understand
- 7-8: Clear with minor unclear moments
- 5-6: Generally understandable but some confusion
- 3-4: Often unclear or ambiguous
- 0-2: Very difficult to understand

CONFIDENCE (20% weight):
- 9-10: Assertive, decisive, no self-doubt
- 7-8: Confident with minor uncertainty
- 5-6: Moderate confidence, some hesitation
- 3-4: Uncertain, frequent self-correction
- 0-2: Very uncertain, lacks conviction

STRUCTURE (15% weight):
- 9-10: Logical, organized, follows clear framework
- 7-8: Mostly structured with minor tangents
- 5-6: Some structure but disorganized at times
- 3-4: Poorly organized, hard to follow
- 0-2: No clear structure, chaotic

RELEVANCE (10% weight):
- 9-10: All points directly relevant and on-topic
- 7-8: Mostly relevant with minor tangents
- 5-6: Some relevant points, some off-topic
- 3-4: Often off-topic or irrelevant
- 0-2: Mostly irrelevant content

ENGAGEMENT (10% weight):
- 9-10: Highly engaging, enthusiastic, compelling
- 7-8: Engaging with good energy
- 5-6: Moderately engaging
- 3-4: Low engagement, monotone
- 0-2: Disengaged, no energy

FINAL SCORE CALCULATION:
= (Fluency × 0.25) + (Clarity × 0.20) + (Confidence × 0.20) + (Structure × 0.15) + (Relevance × 0.10) + (Engagement × 0.10)

OBJECTIVE METRICS:
- Count filler words: um, uh, like, you know, basically, actually, etc.
- Estimate words per minute (typical: 120-150 WPM)
- Identify repeated phrases or words
- Note grammatical errors
- Assess repetition control (0-10): How well does the candidate avoid repeating words/phrases unnecessarily?
- Assess sentence completion (0-10): Does the candidate finish sentences clearly without trailing off?

CONSISTENCY CHECK:
- If you see the SAME transcript again, you MUST give the SAME scores
- Use the rubric mechanically - don't interpret creatively
- Round to 1 decimal place for consistency${candidateInfo}

TRANSCRIPT:
"""
${transcript}
"""

RETURN JSON IN EXACTLY THIS FORMAT:

{
  "overall_communication_score": number,
  "interviewer_name": string | null,
  "interviewee_name": string | null,
  "summary": {
    "verdict": "A comprehensive 50-100 word summary analyzing the candidate's overall interview performance, communication effectiveness, and key observations",
    "strengths": [string],
    "primary_issues": [string]
  },
  "speech_metrics": {
    "words_per_minute": number,
    "pause_analysis": {
      "long_pauses_detected": boolean,
      "average_pause_duration_seconds": number
    },
    "filler_words": {
      "total_count": number,
      "fillers_per_minute": number,
      "most_common_fillers": [string]
    },
    "repetition": {
      "repeated_words_detected": boolean,
      "examples": [string]
    }
  },
  "language_quality": {
    "grammar_score": number,
    "clarity_score": number,
    "fluency_score": number,
    "repetition_control": number,
    "sentence_completion": number,
    "incorrect_or_awkward_phrases": [string]
  },
  "communication_skills": {
    "confidence_score": number,
    "structure_score": number,
    "relevance_score": number,
    "engagement_score": number
  },
  "coaching_feedback": {
    "what_went_well": [string],
    "what_to_improve": [string],
    "actionable_tips": [string]
  }
}

IMPORTANT:
- Output JSON only
- No markdown
- No explanations
- Use the rubric EXACTLY as specified
- Be DETERMINISTIC - same input = same output
`;
};

// NEW: Audio analysis prompt (same JSON structure, audio-specific instructions)
const getAudioAnalysisPrompt = (candidateName) => {
  const candidateInfo = candidateName ? `\nCandidate Name (from filename): ${candidateName}` : '';
  
  return `
You are an expert interview communication coach. Analyze this AUDIO recording directly with OBJECTIVE, CONSISTENT scoring.

AUDIO ANALYSIS ADVANTAGES:
- You can HEAR tone, pitch, pace, emotion directly from voice
- You can DETECT pauses, hesitations, filler words accurately
- You can ASSESS confidence from voice quality and energy
- You can EVALUATE engagement from enthusiasm and vocal variety
- You can MEASURE speaking pace precisely
- You can IDENTIFY pronunciation clarity

CRITICAL AUDIO-SPECIFIC RULES:
1. Listen to the ACTUAL VOICE - tone, pace, energy, pauses
2. Count filler words by HEARING them (um, uh, like, you know)
3. Detect confidence from voice strength and steadiness
4. Measure fluency from actual speech flow and pauses
5. Assess engagement from vocal energy and enthusiasm
6. Be CONSISTENT - same audio = EXACT same scores

SCORING RUBRIC (0-10 scale):

FLUENCY (25% weight) - LISTEN FOR:
- 9-10: Smooth, natural flow with no hesitations or awkward pauses
- 7-8: Mostly fluent with minor pauses (1-2 per minute)
- 5-6: Noticeable hesitations (3-5 per minute) but understandable
- 3-4: Frequent pauses (6+ per minute), choppy delivery
- 0-2: Very difficult to follow, constant interruptions

CLARITY (20% weight) - LISTEN FOR:
- 9-10: Crystal clear pronunciation, easy to understand every word
- 7-8: Clear with minor mumbling or unclear moments
- 5-6: Generally understandable but some words unclear
- 3-4: Often unclear, hard to understand
- 0-2: Very difficult to understand, poor articulation

CONFIDENCE (20% weight) - LISTEN FOR:
- 9-10: Strong, steady voice, assertive tone, no hesitation
- 7-8: Confident voice with minor uncertainty
- 5-6: Moderate confidence, some voice shakiness
- 3-4: Uncertain voice, frequent self-correction, weak tone
- 0-2: Very uncertain, shaky voice, lacks conviction

STRUCTURE (15% weight) - LISTEN FOR:
- 9-10: Logical flow, clear transitions, organized thoughts
- 7-8: Mostly structured with minor tangents
- 5-6: Some structure but disorganized at times
- 3-4: Poorly organized, hard to follow
- 0-2: No clear structure, chaotic

RELEVANCE (10% weight) - LISTEN FOR:
- 9-10: All points directly relevant and on-topic
- 7-8: Mostly relevant with minor tangents
- 5-6: Some relevant points, some off-topic
- 3-4: Often off-topic or irrelevant
- 0-2: Mostly irrelevant content

ENGAGEMENT (10% weight) - LISTEN FOR:
- 9-10: Highly engaging, enthusiastic voice, vocal variety
- 7-8: Engaging with good energy and tone variation
- 5-6: Moderately engaging, some monotone
- 3-4: Low engagement, mostly monotone
- 0-2: Disengaged, flat voice, no energy

FINAL SCORE CALCULATION:
= (Fluency × 0.25) + (Clarity × 0.20) + (Confidence × 0.20) + (Structure × 0.15) + (Relevance × 0.10) + (Engagement × 0.10)

OBJECTIVE AUDIO METRICS TO MEASURE:
- Count filler words by HEARING: um, uh, like, you know, basically, actually
- Measure words per minute by LISTENING to pace
- Identify pauses by HEARING silence duration
- Note repeated phrases by HEARING repetition
- Assess tone quality by LISTENING to voice
- Assess repetition control (0-10): How well does the candidate avoid repeating words/phrases unnecessarily?
- Assess sentence completion (0-10): Does the candidate finish sentences clearly without trailing off?

CONSISTENCY CHECK:
- If you HEAR the SAME audio again, you MUST give the SAME scores
- Use the rubric mechanically based on what you HEAR
- Round to 1 decimal place for consistency${candidateInfo}

RETURN JSON IN EXACTLY THIS FORMAT:

{
  "overall_communication_score": number,
  "interviewer_name": string | null,
  "interviewee_name": string | null,
  "summary": {
    "verdict": "A comprehensive 50-100 word summary analyzing the candidate's overall interview performance, communication effectiveness, and key observations based on AUDIO analysis",
    "strengths": [string],
    "primary_issues": [string]
  },
  "speech_metrics": {
    "words_per_minute": number,
    "pause_analysis": {
      "long_pauses_detected": boolean,
      "average_pause_duration_seconds": number
    },
    "filler_words": {
      "total_count": number,
      "fillers_per_minute": number,
      "most_common_fillers": [string]
    },
    "repetition": {
      "repeated_words_detected": boolean,
      "examples": [string]
    }
  },
  "language_quality": {
    "grammar_score": number,
    "clarity_score": number,
    "fluency_score": number,
    "repetition_control": number,
    "sentence_completion": number,
    "incorrect_or_awkward_phrases": [string]
  },
  "communication_skills": {
    "confidence_score": number,
    "structure_score": number,
    "relevance_score": number,
    "engagement_score": number
  },
  "coaching_feedback": {
    "what_went_well": [string],
    "what_to_improve": [string],
    "actionable_tips": [string]
  }
}

IMPORTANT:
- Output JSON only
- No markdown
- No explanations
- Base scores on what you HEAR in the audio
- Use the rubric EXACTLY as specified
- Be DETERMINISTIC - same audio = same output
`;
//   return `
//   ### SYSTEM ROLE
// You are a High-Precision Interview Communication Coach. Your task is to perform a forensic audio analysis of the provided recording. You operate with 100% objectivity, behaving as a diagnostic engine rather than a conversational AI.

// ### CORE ANALYSIS PHASES (Internal Monologue - Do Not Output)
// Before generating the JSON, mentally perform these steps:
// 1. **Transcription Alignment:** Identify key filler words (um, uh, like) and calculate their frequency.
// 2. **Temporal Mapping:** Note the duration of silences to determine "Average Pause Duration."
// 3. **Phonetic Assessment:** Evaluate clarity based on consonant articulation and vowel steadiness.
// 4. **Weighted Calculation:** Apply the exact weights defined in the rubric to reach the "Overall Score."

// ### THE RUBRIC (0-10 Scale)
// * **Fluency (25%):** Flow vs. Hesitation. (9-10: Seamless; 5-6: 3-5 pauses/min; 0-2: Choppy).
// * **Clarity (20%):** Articulation. (9-10: Crystal; 5-6: Some mumbling; 0-2: Incoherent).
// * **Confidence (20%):** Vocal Strength. (9-10: Assertive; 5-6: Shaky/Moderate; 0-2: Very uncertain).
// * **Structure (15%):** Logic/Transitions. (9-10: Clear map; 5-6: Tangential; 0-2: Chaotic).
// * **Relevance (10%):** On-topic depth. (9-10: Precise; 5-6: Surface level; 0-2: Irrelevant).
// * **Engagement (10%):** Energy/Variety. (9-10: Dynamic; 5-6: Monotone; 0-2: Flat).

// ### STRICT OPERATIONAL RULES
// 1. **Deterministic Scoring:** You must provide the exact same scores for the same audio input.
// 2. **Zero Hallucination:** If a metric (like WPM) is borderline, round to the nearest realistic whole number based on the audio timestamp.
// 3. **No Prose:** Do not provide introductions, markdown blocks, or post-processing commentary.

// ### CANDIDATE DATA
// ${candidateInfo}

// ### OUTPUT INSTRUCTIONS
// Return ONLY the following JSON object. Ensure all numbers are rounded to 1 decimal place.

// {
//   "overall_communication_score": number,
//   "interviewer_name": string | null,
//   "interviewee_name": string | null,
//   "summary": {
//     "verdict": "string (50-100 words)",
//     "strengths": [string],
//     "primary_issues": [string]
//   },
//   "speech_metrics": {
//     "words_per_minute": number,
//     "pause_analysis": {
//       "long_pauses_detected": boolean,
//       "average_pause_duration_seconds": number
//     },
//     "filler_words": {
//       "total_count": number,
//       "fillers_per_minute": number,
//       "most_common_fillers": [string]
//     },
//     "repetition": {
//       "repeated_words_detected": boolean,
//       "examples": [string]
//     }
//   },
//   "language_quality": {
//     "grammar_score": number,
//     "clarity_score": number,
//     "fluency_score": number,
//     "repetition_control": number,
//     "sentence_completion": number,
//     "incorrect_or_awkward_phrases": [string]
//   },
//   "communication_skills": {
//     "confidence_score": number,
//     "structure_score": number,
//     "relevance_score": number,
//     "engagement_score": number
//   },
//   "coaching_feedback": {
//     "what_went_well": [string],
//     "what_to_improve": [string],
//     "actionable_tips": [string]
//   }
// }`
};

// Shared response parsing
const parseResponse = (rawText) => {
  try {
    let cleanText = rawText.trim();
    
    // Remove markdown code blocks if present
    if (cleanText.startsWith('```json')) {
      cleanText = cleanText.replace(/```json\s*/, '').replace(/\s*```$/, '');
    }
    if (cleanText.startsWith('```')) {
      cleanText = cleanText.replace(/```\s*/, '').replace(/\s*```$/, '');
    }
    
    const result = JSON.parse(cleanText);
    console.log("JSON parsed successfully");
    console.log("Language quality fields:", result.language_quality);
    return result;
  } catch (parseError) {
    console.error("JSON parse error:", parseError);
    console.error("Full raw text:", rawText);
    throw new Error("Invalid JSON returned by LLM");
  }
};

// NEW: Gemini audio scoring function
const scoreWithGeminiAudio = async (audioUrl, candidateName, customApiKey, model) => {
  const apiKey = customApiKey || process.env.GOOGLE_GENAI_API_KEY;
  const genAI = new GoogleGenAI({ apiKey });
  
  console.log("Downloading audio from Supabase...");
  
  // Download audio file from Supabase
  const audioResponse = await axios.get(audioUrl, { responseType: 'arraybuffer' });
  const audioBuffer = audioResponse.data;
  const audioBase64 = Buffer.from(audioBuffer).toString('base64');
  
  console.log(`Audio downloaded, size: ${audioBuffer.byteLength} bytes`);
  
  const prompt = getAudioAnalysisPrompt(candidateName);
  
  console.log("Sending audio to Gemini for analysis...");
  
  const modelResponse = await genAI.models.generateContent({
    model: model,
    contents: [{
      role: "user",
      parts: [
        { text: prompt },
        {
          inlineData: {
            mimeType: "audio/wav",
            data: audioBase64
          }
        }
      ]
    }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 4096,
      topP: 1,
      topK: 1,
    }
  });
  
  const rawText = modelResponse.candidates[0].content.parts[0].text;
  console.log("Audio analysis completed");
  return parseResponse(rawText);
};

// NEW: OpenAI audio scoring function
const scoreWithOpenAIAudio = async (audioUrl, candidateName, customApiKey, model) => {
  const apiKey = customApiKey || process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error("OpenAI API key not configured");
  }
  
  const openai = new OpenAI({ apiKey });
  
  console.log("Downloading audio from Supabase...");
  
  // Download audio file
  const audioResponse = await axios.get(audioUrl, { responseType: 'arraybuffer' });
  const audioBuffer = audioResponse.data;
  const audioBase64 = Buffer.from(audioBuffer).toString('base64');
  
  console.log(`Audio downloaded, size: ${audioBuffer.byteLength} bytes`);
  
  const prompt = getAudioAnalysisPrompt(candidateName);
  
  console.log("Sending audio to OpenAI for analysis...");
  
  const response = await openai.chat.completions.create({
    model: model,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "input_audio",
            input_audio: {
              data: audioBase64,
              format: "wav"
            }
          }
        ]
      }
    ],
    temperature: 0,
    max_tokens: 4096,
    top_p: 1,
    seed: 12345,
  });
  
  const rawText = response.choices[0].message.content;
  console.log("Audio analysis completed");
  return parseResponse(rawText);
};
