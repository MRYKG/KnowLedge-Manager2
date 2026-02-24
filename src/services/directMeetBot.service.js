import puppeteer from 'puppeteer';
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

class DirectMeetBotService {
  getQuestionsByLevel(level) {
    const questions = {
      'Junior': [
        "Tell me a bit about yourself and what interests you about this role.",
        "Tell me about a time when you had to learn something new quickly.",
        "How do you handle feedback from your supervisor or team members?",
        "Describe a situation where you worked with others to complete a task."
      ],
      'Mid-Senior': [
        "Can you walk me through your professional background?",
        "Describe a challenging project where you collaborated with multiple stakeholders.",
        "Tell me about a difficult decision you made with limited information.",
        "How do you approach learning new skills or technologies?"
      ],
      'Senior': [
        "Share your leadership philosophy and how you approach leading teams.",
        "Tell me about influencing others without direct authority.",
        "How do you mentor and develop team members?",
        "Describe driving organizational change."
      ],
      'Executive': [
        "How do you drive organizational change?",
        "How do you align diverse stakeholders around a common vision?",
        "Describe a high-stakes decision with incomplete information.",
        "How do you build organizational culture at scale?"
      ]
    };
    return questions[level] || questions['Mid-Senior'];
  }

  async generateAudio(text) {
    const audio = await elevenlabs.textToSpeech.convert("21m00Tcm4TlvDq8ikWAM", {
      text,
      model_id: "eleven_turbo_v2_5"
    });

    const chunks = [];
    for await (const chunk of audio) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  async joinMeetingAndInterview(meetingUrl, level = 'Mid-Senior') {
    const browser = await puppeteer.launch({ 
      headless: false,
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
    });
    
    const page = await browser.newPage();
    await page.goto(meetingUrl);

    await page.waitForSelector('input[type="text"]', { timeout: 10000 });
    await page.type('input[type="text"]', 'Interview Bot');
    await page.click('button[jsname="Qx7Oae"]');

    await page.waitForTimeout(5000);

    const questions = this.getQuestionsByLevel(level);
    const greeting = "Hello. I am Alex, your interviewer today. Let's begin.";
    
    const greetingAudio = await this.generateAudio(greeting);
    await this.playAudioInBrowser(page, greetingAudio);

    for (const question of questions) {
      await page.waitForTimeout(30000);
      const audioBuffer = await this.generateAudio(question);
      await this.playAudioInBrowser(page, audioBuffer);
    }

    await page.waitForTimeout(5000);
    await browser.close();
  }

  async playAudioInBrowser(page, audioBuffer) {
    const tempPath = path.join(__dirname, '../../temp', `audio_${Date.now()}.mp3`);
    fs.writeFileSync(tempPath, audioBuffer);
    
    await page.evaluate((audioPath) => {
      const audio = new Audio(audioPath);
      return audio.play();
    }, tempPath);

    await page.waitForTimeout(5000);
    fs.unlinkSync(tempPath);
  }
}

export default new DirectMeetBotService();
