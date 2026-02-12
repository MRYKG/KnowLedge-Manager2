import OpenAI from 'openai';
import { supabase } from '../utils/supabaseClient.js';
import RecallBot from '../models/recallBot.models.js';
import recallService from './recall.service.js';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

class RealtimeInterviewService {
  async generateAudioForQuestion(text, botId) {
    try {
      const mp3 = await openai.audio.speech.create({
        model: "tts-1",
        voice: "alloy",
        input: text,
        response_format: "mp3"
      });

      const buffer = Buffer.from(await mp3.arrayBuffer());
      
      const bucketName = process.env.SUPABASE_BUCKET_NAME || "supabase-bucket";
      const audioPath = `audio/interview/${botId}_${Date.now()}.mp3`;
      
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(audioPath, buffer, { contentType: 'audio/mpeg', upsert: true });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(audioPath);

      return publicUrl;
    } catch (error) {
      console.error('Error generating audio:', error);
      throw error;
    }
  }

  async prepareInterviewAudio(botId, questions) {
    const audioUrls = [];
    
    // Only generate audio for first question
    if (questions.length > 0) {
      const audioUrl = await this.generateAudioForQuestion(questions[0], botId);
      audioUrls.push({ question: questions[0], audioUrl });
    }

    return audioUrls;
  }

  async generateFollowUpQuestion(botId, conversationHistory, jobDescription) {
    try {
      const prompt = `You are an AI interviewer conducting a job interview for: ${jobDescription}

Conversation so far:
${conversationHistory}

Generate the next interview question based on the candidate's previous response. Keep it conversational and relevant. Just return the question, nothing else.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 100
      });

      const question = response.choices[0].message.content.trim();
      const audioUrl = await this.generateAudioForQuestion(question, botId);

      return { question, audioUrl };
    } catch (error) {
      console.error('Error generating follow-up:', error);
      throw error;
    }
  }

  async getLatestTranscript(botId) {
    try {
      const transcript = await recallService.getTranscript(botId);
      return transcript;
    } catch (error) {
      console.error('Error getting transcript:', error);
      return null;
    }
  }
}

export default new RealtimeInterviewService();
