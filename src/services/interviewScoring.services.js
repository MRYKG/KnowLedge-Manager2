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
You are an expert interview communication coach. Analyze this transcript with BALANCED, FAIR scoring.

CANDIDATE CONTEXT:
- Most candidates are Indian professionals speaking English as a second language
- Evaluate based on COMMUNICATION EFFECTIVENESS and ANSWER CONTENT, not grammar perfection
- Focus on: Answer Accuracy, Relevancy, Confidence, Fluency, and Sentence Completion

CRITICAL RULES FOR FAIR ASSESSMENT:
1. Prioritize CONTENT ACCURACY and ANSWER RELEVANCE over language delivery
2. Temperature is 0 - your scores MUST be deterministic
3. Use the rubric below EXACTLY - no subjective interpretation
4. Same transcript = EXACT same scores every time
5. Base scores on OBSERVABLE EVIDENCE in the answer
6. Grammar variations in Indian English are ACCEPTABLE - do NOT penalize heavily

SCORING RUBRIC (0-10 scale) - LENIENT, FAIR ASSESSMENT:

ACCURACY OF ANSWER (20% weight):
- 9-10: Answer is highly accurate, correct facts, precise information provided
- 7-8: Mostly accurate with minor gaps or imprecisions
- 5-6: Generally correct but missing some important details
- 3-4: Contains gaps or some inaccuracies in information
- 0-2: Largely inaccurate or completely incorrect answer

RELEVANCY (20% weight):
- 9-10: All points directly address the question with full relevance
- 7-8: Mostly relevant with minor tangents
- 5-6: Generally relevant with some off-topic elements
- 3-4: Often goes off-topic or drifts from the question
- 0-2: Mostly irrelevant content

CONFIDENCE (20% weight):
- 9-10: Assertive, decisive, clear conviction in answer
- 7-8: Confident with minor uncertainty
- 5-6: Moderate confidence, some hesitation evident
- 3-4: Uncertain tone, frequent self-correction, hesitant
- 0-2: Very uncertain, doubtful, lacks conviction

FLUENCY & SENTENCE COMPLETION (20% weight):
- 9-10: Smooth flow, ideas well-formed, sentences clearly completed
- 7-8: Mostly fluent with good sentence completion, minor pauses
- 5-6: Reasonable flow, mostly completes thoughts, some hesitations
- 3-4: Choppy delivery, some incomplete sentences, noticeable breaks
- 0-2: Very difficult to follow, frequent incomplete thoughts

ENGAGEMENT (20% weight) - OPTIONAL:
- 9-10: Highly engaging, enthusiastic, compelling
- 7-8: Engaging with good energy
- 5-6: Moderately engaging
- 3-4: Low engagement, monotone
- 0-2: Disengaged, no energy

FINAL SCORE CALCULATION:
= (Accuracy × 0.20) + (Relevancy × 0.20) + (Confidence × 0.20) + (Fluency/Completion × 0.20) + (Engagement × 0.20)

OBJECTIVE METRICS:
- Count filler words: um, uh, like, you know, basically, actually, etc. (but don't over-penalize)
- Estimate words per minute (typical: 120-150 WPM)
- Identify repeated phrases (reasonable repetition for emphasis is ACCEPTABLE)
- Note grammatical structure (minor grammar variations in Indian English are ACCEPTABLE)
- Assess repetition control (0-10): Reasonable use of repetition for clarity and emphasis
- Assess sentence completion (0-10): How clearly are thoughts/sentences completed?

IMPORTANT GUIDELINES:
- English accent variation is NORMAL and NOT penalized
- Minor pronunciation differences are expected for non-native speakers
- Grammar variations are ACCEPTABLE in Indian English context
- Focus ONLY on: Content accuracy, answer relevance, confidence level, clarity of communication, and speaking flow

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
You are an expert interview communication coach. Analyze this AUDIO recording with BALANCED, FAIR scoring.

CANDIDATE CONTEXT:
- Most candidates are Indian professionals speaking English as a second language
- Evaluate based on COMMUNICATION EFFECTIVENESS, not native-like accent or pronunciation
- Focus on: Answer Accuracy, Relevancy, Confidence, Fluency, and Sentence Completion

AUDIO ANALYSIS FOCUS AREAS:
- You can HEAR confidence from voice quality and vocal steadiness
- You can ASSESS fluency from speech flow and sentence completion
- You can EVALUATE relevancy from content accuracy and on-topic focus
- You can MEASURE engagement from energy and enthusiasm
- You can EVALUATE sentence formation and idea completion
- Pronunciation variations are ACCEPTABLE for non-native speakers

CRITICAL ANALYSIS RULES:
1. Prioritize CONTENT ACCURACY and ANSWER RELEVANCE over accent/pronunciation
2. Assess fluency by speech flow and hesitation frequency (not accent)
3. Detect confidence from voice steadiness and assertiveness
4. Measure sentence completion - do ideas finish clearly?
5. Evaluate relevancy - how well does the answer address the question?
6. Be FAIR and CONSISTENT - same audio = EXACT same scores

SCORING RUBRIC (0-10 scale) - LENIENT, FAIR ASSESSMENT:

ACCURACY OF ANSWER (20% weight) - EVALUATE:
- 9-10: Answer is highly accurate, correct facts, precise information
- 7-8: Mostly accurate with minor gaps or imprecisions
- 5-6: Generally correct but missing some important details
- 3-4: Contains significant inaccuracies or incomplete information
- 0-2: Largely inaccurate or completely off-topic answer

RELEVANCY (20% weight) - LISTEN FOR:
- 9-10: All points directly relevant and fully address the question
- 7-8: Mostly relevant with minor tangents
- 5-6: Generally relevant but some off-topic elements
- 3-4: Often goes off-topic or drifts from the question
- 0-2: Mostly irrelevant content

CONFIDENCE (20% weight) - LISTEN FOR:
- 9-10: Strong, steady voice, assured tone, minimal hesitation
- 7-8: Confident voice with occasional pauses
- 5-6: Moderate confidence, some uncertainty
- 3-4: Noticeable hesitation, uncertain tone, self-correction
- 0-2: Very uncertain, shaky voice, lacks conviction

FLUENCY (20% weight) - LISTEN FOR:
- 9-10: Smooth, natural flow with minimal pauses (1-2 per minute)
- 7-8: Good flow with minor hesitations
- 5-6: Reasonable flow with some pauses (3-5 per minute)
- 3-4: Choppy delivery with frequent pauses (6+ per minute)
- 0-2: Very difficult to follow, constant breaks in flow

SENTENCE COMPLETION (20% weight) - LISTEN FOR:
- 9-10: All sentences clearly completed, thoughts well-formed
- 7-8: Most sentences completed, minor trailing off
- 5-6: Generally completes sentences with some incomplete ones
- 3-4: Frequently trails off or incomplete sentences
- 0-2: Most sentences incomplete or unfinished thoughts

FINAL SCORE CALCULATION:
= (Accuracy × 0.20) + (Relevancy × 0.20) + (Confidence × 0.20) + (Fluency × 0.20) + (Sentence Completion × 0.20)

OBJECTIVE METRICS TO MEASURE:
- Answer Accuracy: Does the response contain correct, factual information?
- Relevancy: Does the answer directly address the question asked?
- Confidence Level: Is the voice steady, assertive, and self-assured?
- Fluency: Is there smooth flow or frequent hesitations/pauses?
- Sentence Completion: Do thoughts finish clearly or trail off?
- Repetition control (0-10): Reasonable amount of repetition for emphasis (not penalizing)
- Filler words: Count naturally (um, uh, like, basically) but don't heavily penalize

IMPORTANT FROM INDIAN CONTEXT:
- English accent variation is NORMAL and NOT penalized
- Grammar variations in Indian English are ACCEPTABLE
- Minor pronunciation differences are expected and NOT marked down
- Focus ONLY on: Clarity of message, accuracy of information, relevance to question, confidence, and speaking flow

CONSISTENCY CHECK:
- If you HEAR the SAME audio again, you MUST give the SAME scores
- Use the rubric mechanically based on CONTENT and COMMUNICATION EFFECTIVENESS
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
