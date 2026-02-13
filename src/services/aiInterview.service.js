import { LiveSession } from '../models/LiveSession.js';
import { GoogleGenAI } from "@google/genai";
import { config } from '../config/config.js';
import { scoreInterview } from './interviewScoring.services.js';
import { Interview } from '../models/interview.models.js';
import mongoose from 'mongoose';

const genAI = new GoogleGenAI({
    apiKey: config.GOOGLE_GENAI_API_KEY
});

export const startSession = async (data) => {
    const { candidateName, role, level, experience, duration } = data;

    const session = new LiveSession({
        candidateName,
        role,
        level,
        experience,
        durationMinutes: duration,
        startTime: new Date(),
        status: 'INITIALIZING',
        history: []
    });

    // Generate opening script with natural pauses
    const openingScript = `Hello ${candidateName}. My name is Alex, and I will be conducting your communication assessment today.

This interview will last approximately ${duration} minutes. I will ask you a series of questions one at a time.

Please answer naturally, as you would in a real workplace conversation.

If you are ready, let's begin.`;

    session.history.push({
        role: 'ai',
        content: openingScript,
        timestamp: new Date()
    });

    session.status = 'AI_SPEAKING';
    await session.save();

    return { sessionId: session._id, message: openingScript, status: session.status };
};

export const handleTurn = async (sessionId, candidateText) => {
    const turnStartTime = Date.now();
    console.log('[PERF] Backend turn started');
    
    try {
        const session = await LiveSession.findById(sessionId);
        if (!session) throw new Error("Session not found");
        if (session.status === 'COMPLETED') throw new Error("Session already completed");

        // OPTIMIZATION: Fire-and-forget DB write (non-blocking)
        const dbWritePromise = (async () => {
            session.history.push({
                role: 'user',
                content: candidateText,
                timestamp: new Date()
            });
            session.status = 'PROCESSING';
            await session.save();
        })().catch(err => console.error('DB write error:', err));

        // Check time
        const elapsedMinutes = (new Date() - new Date(session.startTime)) / 60000;
        if (elapsedMinutes >= session.durationMinutes) {
            await dbWritePromise; // Wait for DB before ending
            return await endSession(sessionId);
        }

        // OPTIMIZATION: Generate question in parallel with DB write
        const llmStartTime = Date.now();
        const nextQuestion = await generateNextQuestion(session, candidateText);
        const llmLatency = Date.now() - llmStartTime;
        console.log(`[PERF] LLM latency: ${llmLatency}ms`);

        // Wait for DB write to complete before saving new question
        await dbWritePromise;
        
        session.history.push({
            role: 'ai',
            content: nextQuestion,
            timestamp: new Date()
        });
        session.status = 'AI_SPEAKING';
        await session.save();
        
        const totalLatency = Date.now() - turnStartTime;
        console.log(`[PERF] Total backend turn: ${totalLatency}ms`);

        return { sessionId: session._id, message: nextQuestion, status: session.status };
    } catch (error) {
        console.error('handleTurn error:', error);
        throw error;
    }
};

export const endSession = async (sessionId) => {
    const session = await LiveSession.findById(sessionId);
    if (!session) throw new Error("Session not found");

    const closingScript = `Thank you, ${session.candidateName}.
This concludes our interview.
Your responses have been recorded for communication assessment.
You may now stop the recording.
Have a great day.`;

    session.history.push({
        role: 'ai',
        content: closingScript,
        timestamp: new Date()
    });

    session.status = 'COMPLETED';

    const fullTranscript = session.history.map(h => `${h.role === 'ai' ? 'Interviewer' : 'Candidate'}: ${h.content}`).join('\n\n');
    session.transcript = fullTranscript;
    await session.save();

    try {
        const scoreResult = await scoreInterview(fullTranscript, session.candidateName);
        
        console.log('Score Result:', JSON.stringify(scoreResult, null, 2));
        console.log('🔍 LLM returned repetition_control:', scoreResult.language_quality?.repetition_control);
        console.log('🔍 LLM returned sentence_completion:', scoreResult.language_quality?.sentence_completion);
        
        // CRITICAL FIX: Ensure repetition_control and sentence_completion always have values
        if (scoreResult && scoreResult.language_quality) {
          if (scoreResult.language_quality.repetition_control === undefined || scoreResult.language_quality.repetition_control === null) {
            scoreResult.language_quality.repetition_control = scoreResult.language_quality.fluency_score || 5;
            console.log("⚠️ repetition_control was missing, set to:", scoreResult.language_quality.repetition_control);
          }
          if (scoreResult.language_quality.sentence_completion === undefined || scoreResult.language_quality.sentence_completion === null) {
            scoreResult.language_quality.sentence_completion = scoreResult.language_quality.fluency_score || 5;
            console.log("⚠️ sentence_completion was missing, set to:", scoreResult.language_quality.sentence_completion);
          }
        }
        
        // Ensure all scores have default values if missing
        const language_quality = scoreResult.language_quality || {};
        const speech_metrics = scoreResult.speech_metrics || {};
        const communication_skills = scoreResult.communication_skills || {};
        
        // Create Interview record for dashboard
        const interview = new Interview({
            userId: session.userId || new mongoose.Types.ObjectId(),
            candidateName: session.candidateName,
            interviewDate: session.startTime,
            fileName: `AI_Interview_${session.candidateName}_${new Date().toISOString().split('T')[0]}.txt`,
            fileHash: `ai_${session._id}`,
            transcriptText: fullTranscript,
            overall_communication_score: scoreResult.overall_communication_score || 0,
            interviewer_name: 'Alex (AI)',
            interviewee_name: session.candidateName,
            summary: scoreResult.summary,
            speech_metrics: scoreResult.speech_metrics,
            language_quality: scoreResult.language_quality,
            communication_skills: scoreResult.communication_skills,
            coaching_feedback: scoreResult.coaching_feedback,
            status: 'scored',
            isAIInterview: true
        });
        
        await interview.save();
        
        return {
            sessionId: session._id,
            interviewId: interview._id,
            message: closingScript,
            status: 'COMPLETED',
            analysis: scoreResult
        };
    } catch (err) {
        console.error("Scoring failed", err);
        return { sessionId: session._id, message: closingScript, status: 'COMPLETED', error: "Scoring failed" };
    }
};

const generateNextQuestion = async (session, lastResponse = '') => {
    try {
        const questionCount = session.history.filter(h => h.role === 'ai').length;
        
        // First question after intro
        if (questionCount === 1) {
            return getFirstQuestion(session.level, session.role);
        }
        
        // OPTIMIZATION: Minimal prompt for speed
        const lastCandidateResponse = lastResponse || session.history.filter(h => h.role === 'user').slice(-1)[0]?.content || '';
        const levelGuidance = getLevelGuidance(session.level);

        // OPTIMIZED: Shorter prompt, only last 2 exchanges for context
        const recentHistory = session.history.slice(-4).map(h => 
            `${h.role === 'ai' ? 'Alex' : 'Candidate'}: ${h.content}`
        ).join('\n');

        const prompt = `You are Alex, a professional interviewer.
Level: ${session.level}
${levelGuidance}

Last answer: "${lastCandidateResponse}"

Recent context:
${recentHistory}

Generate ONE follow-up question (1-2 sentences). No preamble.`;

        const model = genAI.getGenerativeModel({ 
            model: "gemini-1.5-flash",
            generationConfig: {
                temperature: 0.7,
                topP: 0.9,
                topK: 40,
                maxOutputTokens: 150,
            }
        });
        
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim().replace(/^"|"/g, '');
        
        if (!text || text.trim() === '') {
            throw new Error('Empty response from AI');
        }
        
        return text;
    } catch (error) {
        console.error('generateNextQuestion error:', error.message);
        // OPTIMIZATION: Fast fallback
        return getFallbackQuestion(session.level, session.history.filter(h => h.role === 'ai').length);
    }
};

const getLevelGuidance = (level) => {
    const guidance = {
        'Junior': 'Ask simple, straightforward questions about basic work scenarios, learning experiences, and teamwork. Focus on willingness to learn and basic communication skills.',
        'Mid-Senior': 'Ask moderate complexity questions about handling responsibilities, problem-solving, and collaboration. Expect examples of independent work and some leadership.',
        'Senior': 'Ask challenging questions about strategic thinking, complex problem-solving, leadership, and mentoring. Expect detailed examples with measurable impact.',
        'Executive': 'Ask high-level questions about organizational leadership, strategic decision-making, change management, and business impact. Expect vision and influence examples.'
    };
    return guidance[level] || guidance['Mid-Senior'];
};

const getFirstQuestion = (level, role) => {
    const questions = {
        'Junior': [
            "Tell me a bit about yourself and what interests you about this role.",
            "What motivated you to apply for this position?",
            "Can you describe a recent project or task you worked on?"
        ],
        'Mid-Senior': [
            "Can you walk me through your professional background and what brings you here today?",
            "Tell me about a significant project you've led or contributed to recently.",
            "What aspects of this role align with your career goals?"
        ],
        'Senior': [
            "I'd like to start by understanding your leadership philosophy. Can you share how you approach leading teams?",
            "Tell me about a complex challenge you've solved that had significant business impact.",
            "How do you balance strategic thinking with day-to-day execution in your current role?"
        ],
        'Executive': [
            "I'd like to begin by understanding your leadership approach. How do you drive organizational change?",
            "Can you describe a strategic initiative you've led that transformed your organization?",
            "How do you build and maintain high-performing teams at scale?"
        ]
    };
    const levelQuestions = questions[level] || questions['Mid-Senior'];
    return levelQuestions[0];
};

const getFallbackQuestion = (level, questionCount) => {
    const fallbacks = {
        'Junior': [
            "Tell me about a time when you had to learn something new quickly.",
            "How do you handle feedback from your supervisor or team members?",
            "Describe a situation where you worked with others to complete a task.",
            "What do you do when you don't know how to solve a problem?"
        ],
        'Mid-Senior': [
            "Can you describe a challenging project where you had to collaborate with multiple stakeholders?",
            "Tell me about a time when you had to make a difficult decision with limited information.",
            "How do you approach learning new skills or technologies in your field?",
            "Describe a situation where you had to manage conflicting priorities."
        ],
        'Senior': [
            "Tell me about a time when you had to influence others without direct authority.",
            "How do you approach mentoring and developing team members?",
            "Describe a situation where you had to drive change in your organization.",
            "Can you share an example of how you've handled a significant setback?"
        ],
        'Executive': [
            "How do you align diverse stakeholders around a common vision?",
            "Tell me about a time when you had to make a high-stakes decision with incomplete information.",
            "How do you build and sustain organizational culture at scale?",
            "Describe your approach to balancing short-term results with long-term strategy."
        ]
    };
    const levelFallbacks = fallbacks[level] || fallbacks['Mid-Senior'];
    return levelFallbacks[questionCount % levelFallbacks.length];
};
