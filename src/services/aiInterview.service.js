import { LiveSession } from '../models/LiveSession.js';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from '../config/config.js';
import { scoreInterview } from './interviewScoring.services.js';
import { Interview } from '../models/interview.models.js';
import mongoose from 'mongoose';

const genAI = new GoogleGenerativeAI(config.GOOGLE_GENAI_API_KEY);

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

    // Generate opening script
    const openingScript = `Hello ${candidateName},
My name is Alex, and I will be conducting your communication assessment today.

This interview will last approximately ${duration} minutes.
I will ask you a series of questions one at a time.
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
    try {
        const session = await LiveSession.findById(sessionId);
        if (!session) throw new Error("Session not found");
        if (session.status === 'COMPLETED') throw new Error("Session already completed");

        // 1. Save candidate response
        session.history.push({
            role: 'user',
            content: candidateText,
            timestamp: new Date()
        });

        session.status = 'PROCESSING';
        await session.save();

        // 2. Check time
        const elapsedMinutes = (new Date() - new Date(session.startTime)) / 60000;
        if (elapsedMinutes >= session.durationMinutes) {
            return await endSession(sessionId);
        }

        // 3. Generate Next Question with LLM
        const nextQuestion = await generateNextQuestion(session);

        session.history.push({
            role: 'ai',
            content: nextQuestion,
            timestamp: new Date()
        });

        session.status = 'AI_SPEAKING';
        await session.save();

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

const generateNextQuestion = async (session) => {
    try {
        const historyText = session.history.map(h => `${h.role === 'ai' ? 'Alex' : 'Candidate'}: ${h.content}`).join('\n');
        const questionCount = session.history.filter(h => h.role === 'ai').length;
        
        // Extract all previously asked questions
        const previousQuestions = session.history
            .filter(h => h.role === 'ai')
            .map(h => h.content)
            .join('\n');

        const prompt = `You are Alex, a professional corporate interviewer conducting a communication assessment.
Role: ${session.role}
Level: ${session.level}
Experience: ${session.experience || 'N/A'}
Question Number: ${questionCount}

Conversation History:
${historyText}

PREVIOUSLY ASKED QUESTIONS (DO NOT REPEAT ANY OF THESE):
${previousQuestions}

Task: Generate ONE completely NEW interview question that has NEVER been asked before.
Rules:
- CRITICAL: The question MUST be 100% different from all previously asked questions
- Do NOT ask about topics already covered
- Ask about: teamwork, problem-solving, conflict resolution, leadership, communication style, work challenges, adaptability, decision-making, or professional growth
- Keep it professional and conversational
- Question should be 1-2 sentences max
- Do NOT include any preamble like "Great" or "Okay"
- Just output the question directly

New Unique Question:`;

        const model = genAI.getGenerativeModel({ 
            model: "gemini-1.5-flash",
            generationConfig: {
                temperature: 1.0,
                topP: 0.95,
                topK: 64,
                maxOutputTokens: 100,
            }
        });
        
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        
        if (!text || text.trim() === '') {
            throw new Error('Empty response from AI');
        }
        
        console.log('Generated question:', text);
        return text;
    } catch (error) {
        console.error('generateNextQuestion error:', error.message);
        // Diverse fallback questions
        const fallbacks = [
            "Can you describe a challenging project where you had to collaborate with multiple stakeholders?",
            "Tell me about a time when you had to make a difficult decision with limited information.",
            "How do you approach learning new skills or technologies in your field?",
            "Describe a situation where you had to manage conflicting priorities.",
            "What strategies do you use to maintain work-life balance during busy periods?",
            "Can you share an example of how you've mentored or helped a colleague?",
            "Tell me about a time when you received constructive criticism and how you handled it.",
            "How do you stay motivated when working on long-term projects?"
        ];
        const questionCount = session.history.filter(h => h.role === 'ai').length;
        return fallbacks[questionCount % fallbacks.length];
    }
};
