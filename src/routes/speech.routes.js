import express from 'express';
import multer from 'multer';
import FormData from 'form-data';
import fs from 'fs';
import axios from 'axios';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { config } from '../config/config.js';

const router = express.Router();
const upload = multer({ dest: 'temp/audio-uploads/' });

const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVEN_API_KEY
});

// STT endpoint using OpenAI Whisper API
router.post('/transcribe', upload.single('audio'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', fs.createReadStream(req.file.path), req.file.originalname);
    formData.append('model', 'whisper-1');
    
    const response = await axios.post('https://api.openai.com/v1/audio/transcriptions', formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
      }
    });
    
    fs.unlinkSync(req.file.path);
    res.json({ text: response.data.text });
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

// TTS endpoint using ElevenLabs API
router.post('/synthesize', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }
    
    if (!process.env.ELEVEN_API_KEY) {
      console.error('ELEVEN_API_KEY is not configured');
      return res.status(500).json({ error: 'ElevenLabs API key not configured' });
    }
    
    console.log('Calling ElevenLabs TTS API...');
    
    const audio = await elevenlabs.textToSpeech.convert(
      'JBFqnCBsd6RMkjVDRZzb', // George voice
      {
        text: text,
        model_id: 'eleven_multilingual_v2',
        output_format: 'mp3_44100_128'
      }
    );
    
    // Convert stream to buffer
    const chunks = [];
    for await (const chunk of audio) {
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);
    
    res.set('Content-Type', 'audio/mpeg');
    res.send(buffer);
  } catch (err) {
    console.error('TTS Error:', err.message);
    res.status(500).json({ 
      error: 'TTS service failed', 
      details: err.message,
      hint: 'Check if ELEVEN_API_KEY is valid and has credits'
    });
  }
});

export default router;
