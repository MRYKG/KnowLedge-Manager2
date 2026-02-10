import express from 'express';
import multer from 'multer';
import FormData from 'form-data';
import fs from 'fs';
import axios from 'axios';
import { config } from '../config/config.js';

const router = express.Router();
const upload = multer({ dest: 'temp/audio-uploads/' });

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

// TTS endpoint using OpenAI TTS API
router.post('/synthesize', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }
    
    if (!process.env.OPENAI_API_KEY) {
      console.error('OPENAI_API_KEY is not configured in environment variables');
      return res.status(500).json({ error: 'OpenAI API key not configured' });
    }
    
    console.log('Calling OpenAI TTS API...');
    const response = await axios.post('https://api.openai.com/v1/audio/speech', {
      model: 'tts-1-hd',
      voice: 'nova',
      input: text,
      speed: 0.95
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      responseType: 'arraybuffer'
    });
    
    res.set('Content-Type', 'audio/mpeg');
    res.send(Buffer.from(response.data));
  } catch (err) {
    console.error('TTS Error:', err.response?.status, err.response?.data || err.message);
    const errorMsg = err.response?.data?.error?.message || err.message;
    res.status(500).json({ 
      error: 'TTS service failed', 
      details: errorMsg,
      hint: 'Check if OPENAI_API_KEY is valid and has credits'
    });
  }
});

export default router;
