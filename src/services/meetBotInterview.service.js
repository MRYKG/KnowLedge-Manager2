import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { supabase } from '../utils/supabaseClient.js';
import RecallBot from '../models/recallBot.models.js';
import recallService from './recall.service.js';
import { config } from '../config/config.js';

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

class MeetBotInterviewService {
  getQuestionsByLevel(level) {
    const questions = {
      'Junior': [
        "Tell me a bit about yourself and what interests you about this role.",
        "Tell me about a time when you had to learn something new quickly.",
        "How do you handle feedback from your supervisor or team members?",
        "Describe a situation where you worked with others to complete a task.",
        "What do you do when you don't know how to solve a problem?"
      ],
      'Mid-Senior': [
        "Can you walk me through your professional background and what brings you here today?",
        "Can you describe a challenging project where you had to collaborate with multiple stakeholders?",
        "Tell me about a time when you had to make a difficult decision with limited information.",
        "How do you approach learning new skills or technologies in your field?",
        "Describe a situation where you had to manage conflicting priorities."
      ],
      'Senior': [
        "I'd like to start by understanding your leadership philosophy. Can you share how you approach leading teams?",
        "Tell me about a time when you had to influence others without direct authority.",
        "How do you approach mentoring and developing team members?",
        "Describe a situation where you had to drive change in your organization.",
        "Can you share an example of how you've handled a significant setback?"
      ],
      'Executive': [
        "I'd like to begin by understanding your leadership approach. How do you drive organizational change?",
        "How do you align diverse stakeholders around a common vision?",
        "Tell me about a time when you had to make a high-stakes decision with incomplete information.",
        "How do you build and sustain organizational culture at scale?",
        "Describe your approach to balancing short-term results with long-term strategy."
      ]
    };
    return questions[level] || questions['Mid-Senior'];
  }

  async generateAudioWithElevenLabs(text, botId) {
    try {
      const audio = await elevenlabs.textToSpeech.convert("21m00Tcm4TlvDq8ikWAM", {
        text,
        model_id: "eleven_turbo_v2_5"
      });

      const chunks = [];
      for await (const chunk of audio) {
        chunks.push(chunk);
      }
      const buffer = Buffer.concat(chunks);

      const bucketName = process.env.SUPABASE_BUCKET_NAME || "supabase-bucket";
      const audioPath = `audio/interview/${botId}_${Date.now()}.mp3`;

      const { error } = await supabase.storage
        .from(bucketName)
        .upload(audioPath, buffer, { contentType: 'audio/mpeg', upsert: true });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(audioPath);
      return publicUrl;
    } catch (error) {
      console.error('ElevenLabs audio generation error:', error);
      throw error;
    }
  }

  async prepareInterviewAudio(botId, level) {
    const questions = this.getQuestionsByLevel(level);
    const audioUrls = [];

    const greeting = `Hello. My name is Alex, and I will be conducting your interview today. This interview will last approximately 30 minutes. I will ask you a series of questions one at a time. Please answer naturally. Let's begin.`;
    
    const greetingUrl = await this.generateAudioWithElevenLabs(greeting, botId);
    audioUrls.push({ question: greeting, audioUrl: greetingUrl, type: 'greeting' });

    for (const question of questions) {
      const audioUrl = await this.generateAudioWithElevenLabs(question, botId);
      audioUrls.push({ question, audioUrl, type: 'question' });
    }

    const closing = `Thank you for your time. This concludes our interview. Your responses have been recorded. Have a great day.`;
    const closingUrl = await this.generateAudioWithElevenLabs(closing, botId);
    audioUrls.push({ question: closing, audioUrl: closingUrl, type: 'closing' });

    return audioUrls;
  }

  async scheduleInterview(interviewData) {
    const { meetingUrl, candidateEmail, interviewId, level = 'Mid-Senior' } = interviewData;
    const tempBotId = `temp_${Date.now()}`;

    console.log(`[${tempBotId}] Generating audio with ElevenLabs for ${level} level...`);
    const audioUrls = await this.prepareInterviewAudio(tempBotId, level);
    console.log(`[${tempBotId}] Audio generation complete`);

    const questions = this.getQuestionsByLevel(level);
    const botData = await recallService.createBot(
      meetingUrl,
      `Interview Bot - ${candidateEmail}`,
      questions,
      audioUrls
    );

    const recallBot = await RecallBot.create({
      botId: botData.id,
      meetingUrl,
      interviewId,
      candidateEmail,
      status: "created",
      botData,
      metadata: { level, questions, audioUrls },
    });

    return recallBot;
  }
}

export default new MeetBotInterviewService();
