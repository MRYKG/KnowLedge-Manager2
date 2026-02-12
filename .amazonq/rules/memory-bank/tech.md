# Technology Stack

## Programming Languages
- **JavaScript (ES6+)**: Primary language for both frontend and backend
- **Node.js**: v18+ (backend runtime)
- **React**: v18.2.0 (frontend framework)

## Backend Technologies

### Core Framework
- **Express**: v5.2.1 - Web application framework
- **Node.js**: ES Modules (type: "module")

### Database
- **MongoDB**: NoSQL database
- **Mongoose**: v8.18.2 - ODM for MongoDB

### Authentication & Security
- **jsonwebtoken**: v9.0.2 - JWT token generation/verification
- **jwt-decode**: v4.0.0 - JWT token decoding
- **bcryptjs**: v3.0.2 - Password hashing
- **google-auth-library**: v9.7.0 - Google OAuth
- **express-rate-limit**: v8.1.0 - API rate limiting

### AI & Machine Learning
- **@google/genai**: v1.21.0 - Google Gemini AI SDK
- **@google/generative-ai**: v0.24.1 - Generative AI models
- **openai**: v6.17.0 - OpenAI API client
- **@xenova/transformers**: v2.17.2 - Transformer models
- **@elevenlabs/elevenlabs-js**: v2.35.0 - Text-to-speech

### Audio/Video Processing
- **ffmpeg-static**: v5.3.0 - FFmpeg binary
- **fluent-ffmpeg**: v2.1.3 - FFmpeg wrapper
- **whisper-node**: v1.1.1 - Speech-to-text
- **puppeteer**: v24.36.1 - Browser automation

### File Processing
- **multer**: v2.0.2 - File upload handling
- **pdf-parse**: v2.2.16 - PDF parsing
- **mammoth**: v1.11.0 - DOCX parsing
- **form-data**: v4.0.5 - Multipart form data

### External Services
- **@supabase/supabase-js**: v2.58.0 - Supabase client
- **@googleapis/drive**: v20.0.1 - Google Drive API
- **googleapis**: v171.4.0 - Google APIs client
- **axios**: v1.12.2 - HTTP client
- **nodemailer**: v7.0.9 - Email service

### Utilities
- **dotenv**: v17.2.4 - Environment variables
- **cors**: v2.8.6 - CORS middleware
- **node-cron**: v4.2.1 - Task scheduling
- **fill-range**: v7.1.1 - Number range generation

### Development
- **nodemon**: v3.0.2 - Auto-restart on file changes

## Frontend Technologies

### Core Framework
- **React**: v18.2.0 - UI library
- **react-dom**: v18.2.0 - React DOM renderer
- **react-router-dom**: v6.20.1 - Client-side routing

### Build Tools
- **Vite**: v4.5.0 - Build tool and dev server
- **@vitejs/plugin-react**: v4.1.1 - React plugin for Vite

### Styling
- **Tailwind CSS**: v3.3.5 - Utility-first CSS framework
- **PostCSS**: v8.4.31 - CSS processing
- **Autoprefixer**: v10.4.16 - CSS vendor prefixing

### UI Components
- **@heroicons/react**: v2.0.18 - Icon library
- **recharts**: v2.15.4 - Chart library

### Authentication
- **@react-oauth/google**: v0.13.4 - Google OAuth for React
- **jwt-decode**: v4.0.0 - JWT decoding

### External Integrations
- **react-google-drive-picker**: v1.0.9 - Google Drive picker
- **axios**: v1.13.5 - HTTP client

### Development Tools
- **ESLint**: v8.53.0 - Code linting
- **eslint-plugin-react**: v7.33.2 - React linting rules
- **eslint-plugin-react-hooks**: v4.6.0 - React Hooks linting
- **eslint-plugin-react-refresh**: v0.4.4 - React Refresh linting
- **@types/react**: v18.2.37 - React TypeScript types
- **@types/react-dom**: v18.2.15 - React DOM TypeScript types

## Development Commands

### Backend
```bash
npm run dev          # Start development server with nodemon
npm start            # Start production server
npm test             # Run tests (not configured)
```

### Frontend
```bash
npm run dev          # Start Vite dev server (with NODE_OPTIONS=--no-deprecation)
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

## Environment Configuration

### Required Environment Variables

#### Backend (.env)
```
# Database
MONGODB_URI=mongodb://...
DB_NAME=knowledge_manager

# JWT
JWT_SECRET=your_secret_key
JWT_REFRESH_SECRET=your_refresh_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# AI Services
GEMINI_API_KEY=your_gemini_key
OPENAI_API_KEY=your_openai_key
ASSEMBLYAI_API_KEY=your_assemblyai_key
ELEVENLABS_API_KEY=your_elevenlabs_key

# Google Services
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_DRIVE_FOLDER_ID=your_folder_id

# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email
EMAIL_PASSWORD=your_password

# Server
PORT=3000
NODE_ENV=development
```

#### Frontend (.env)
```
VITE_API_URL=http://localhost:3000
VITE_GOOGLE_CLIENT_ID=your_client_id
```

## API Integrations

### Google Gemini AI
- Model: gemini-2.0-flash-exp
- Used for: Candidate analysis, interview evaluation, content generation
- Features: Multi-modal input, streaming responses, large context window

### AssemblyAI
- Used for: Audio transcription, speaker diarization
- Features: Real-time transcription, sentiment analysis, entity detection

### OpenAI
- Used for: Fallback AI processing, embeddings
- Models: GPT-4, GPT-3.5-turbo

### ElevenLabs
- Used for: Text-to-speech for AI interview bot
- Features: Natural voice synthesis, multiple voices

### Supabase
- Used for: File storage, database backup
- Features: Object storage, real-time subscriptions

### Google Drive
- Used for: Document storage, file sharing
- Features: Folder organization, access control

## Browser Automation

### Puppeteer
- Version: v24.36.1
- Used for: AI interview bot, Google Meet automation
- Features: Headless browser, audio capture, screenshot

## Audio Processing Pipeline

### FFmpeg
- Static binary included (ffmpeg-static)
- Fluent API wrapper (fluent-ffmpeg)
- Operations: Format conversion, compression, audio extraction
- Formats: WAV, MP3, MP4, WebM

## Database Schema

### MongoDB Collections
- users - User accounts and authentication
- interviews - Interview records and metadata
- transcripts - Interview transcriptions
- meetings - Meeting information
- notes - Meeting notes
- personalNotes - User-specific notes
- grazittiUsers - Employee data
- liveSessions - Active interview sessions
- refreshTokens - JWT refresh tokens

## Development Setup

### Prerequisites
- Node.js v18 or higher
- MongoDB instance (local or cloud)
- FFmpeg installed (or use ffmpeg-static)
- Google Cloud project with APIs enabled
- Supabase account
- AI service API keys

### Installation
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
```

### Running Locally
```bash
# Terminal 1: Start backend
npm run dev

# Terminal 2: Start frontend
cd frontend
npm run dev
```

## Production Considerations

### Performance
- Use PM2 or similar for process management
- Enable compression middleware
- Implement caching strategies
- Optimize database queries with indexes

### Security
- Use HTTPS in production
- Implement rate limiting
- Sanitize user inputs
- Secure environment variables
- Regular dependency updates

### Scalability
- Horizontal scaling with load balancer
- Database replication
- CDN for static assets
- Queue system for background jobs
- Microservices architecture for AI bot
