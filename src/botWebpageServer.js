import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.BOT_WEBPAGE_PORT || 3001;

// Add ngrok-skip-browser-warning header
app.use((req, res, next) => {
  res.setHeader('ngrok-skip-browser-warning', 'true');
  next();
});

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Main interview bot page
app.get('/interview-bot', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/interview-bot.html'));
});

app.listen(PORT, () => {
  console.log(`Interview Bot Webpage Server running on http://localhost:${PORT}`);
  console.log(`Interview Bot URL: http://localhost:${PORT}/interview-bot.html`);
});

export default app;
