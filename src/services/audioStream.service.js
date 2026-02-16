import OpenAI from 'openai';
import { supabase } from '../utils/supabaseClient.js';
import recallService from './recall.service.js';
import fs from 'fs';
import path from 'path';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

class AudioStreamService {
  async generateAndStreamAudio(botId, text) {
    try {
      // Generate audio using OpenAI TTS
      const mp3 = await openai.audio.speech.create({
        model: "tts-1",
        voice: "alloy",
        input: text,
        response_format: "mp3"
      });

      const buffer = Buffer.from(await mp3.arrayBuffer());
      
      // Upload to Supabase to get public URL
      const bucketName = process.env.SUPABASE_BUCKET_NAME || "supabase-bucket";
      const audioPath = `audio/${botId}_${Date.now()}.mp3`;
      
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(audioPath, buffer, { contentType: 'audio/mpeg' });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(audioPath);

      // Stream audio to bot
      await recallService.sendAudio(botId, publicUrl);

      return publicUrl;
    } catch (error) {
      console.error('Error generating/streaming audio:', error);
      throw error;
    }
  }

  async conductInterview(botId, questions) {
    const responses = [];

    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      
      // Speak the question
      await this.generateAndStreamAudio(botId, question);
      
      // Wait for candidate response (30 seconds)
      await this.sleep(30000);
      
      responses.push({ question, timestamp: new Date() });
    }

    return responses;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default new AudioStreamService();
