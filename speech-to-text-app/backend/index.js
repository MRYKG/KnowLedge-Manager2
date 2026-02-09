const express = require('express');
const cors = require('cors');
const multer = require('multer');
const FormData = require('form-data');
const fs = require('fs');
const axios = require('axios');
const { pipeline } = require('@xenova/transformers');
require('dotenv').config();

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Welcome to the Speech-to-Text API!');
});

// STT endpoint using OpenAI Whisper API
app.post('/transcribe', upload.single('audio'), async (req, res) => {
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

// TTS endpoint
app.post('/synthesize', async (req, res) => {
  try {
    const { text } = req.body;
    const tts = await pipeline('text-to-speech', 'ai4bharat/indic-parler-tts');
    const audio = await tts(text, { language: 'en-IN' });
    res.set('Content-Type', 'audio/wav').send(audio.audio);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
