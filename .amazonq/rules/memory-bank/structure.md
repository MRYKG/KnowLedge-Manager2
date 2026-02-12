# Project Structure

## Architecture Overview
Knowledge Manager follows a full-stack monorepo architecture with separate backend (Node.js/Express) and frontend (React) applications. The system uses a service-oriented architecture with clear separation between controllers, services, and data models.

## Directory Structure

```
KnowledgeManager(Main) - Exp/
├── frontend/                    # React frontend application
│   ├── src/
│   │   ├── api/                # API client and HTTP utilities
│   │   ├── components/         # Reusable React components
│   │   ├── config/             # Frontend configuration
│   │   ├── contexts/           # React Context providers
│   │   ├── hooks/              # Custom React hooks
│   │   ├── pages/              # Page-level components
│   │   ├── utils/              # Frontend utilities
│   │   ├── App.jsx             # Root application component
│   │   └── main.jsx            # Application entry point
│   ├── EamilUI/                # Email template UI (separate Vite app)
│   └── package.json            # Frontend dependencies
│
├── src/                        # Backend application
│   ├── config/                 # Database and app configuration
│   │   ├── config.js           # Environment configuration
│   │   └── db.js               # MongoDB connection
│   │
│   ├── controllers/            # Request handlers
│   │   ├── aiInterview.controller.js
│   │   ├── auth.controllers.js
│   │   ├── googleDrive.controllers.js
│   │   ├── interview.controllers.js
│   │   ├── task.controllers.js
│   │   ├── transcription.controllers.js
│   │   ├── uploads.controllers.js
│   │   └── uploadsProcessor.controllers.js
│   │
│   ├── middlewares/            # Express middlewares
│   │   ├── auth.middlewares.js
│   │   └── authenticate.js
│   │
│   ├── models/                 # MongoDB schemas
│   │   ├── grazittiUsers.models.js
│   │   ├── interview.models.js
│   │   ├── LiveSession.js
│   │   ├── meeting.models.js
│   │   ├── note.models.js
│   │   ├── personalNote.models.js
│   │   ├── RefreshToken.js
│   │   ├── transcript.models.js
│   │   └── users.model.js
│   │
│   ├── routes/                 # API route definitions
│   │   ├── aiInterview.routes.js
│   │   ├── audio.routes.js
│   │   ├── auth.routes.js
│   │   ├── interview.routes.js
│   │   ├── speech.routes.js
│   │   ├── transcription.routes.js
│   │   └── upload.routes.js
│   │
│   ├── services/               # Business logic layer
│   │   ├── aiInterview.service.js
│   │   ├── assemblyAIAnalysis.services.js
│   │   ├── auth.services.js
│   │   ├── candidateAnalysis.services.js
│   │   ├── googleDrive.services.js
│   │   ├── interviewScoring.services.js
│   │   ├── meetingNote.services.js
│   │   ├── pdfReportGenerator.services.js
│   │   └── uploadAudioOfMeeting.services.js
│   │
│   ├── utils/                  # Utility functions
│   │   ├── AI_NameExtractor.js
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   ├── asyncHandler.js
│   │   ├── audioMulter.js
│   │   ├── backgroundProcessor.js
│   │   ├── emailService.js
│   │   ├── ExtractGrazittiInfo.js
│   │   ├── extractTranscriptFromAudio.js
│   │   ├── generateGoogleFormLink.js
│   │   ├── generateStatusFormTemplate.js
│   │   ├── generateTaskEmailTemplate.js
│   │   ├── jwtUtils.js
│   │   ├── nameExtractor.js
│   │   ├── speechMetrics.js
│   │   ├── supabaseClient.js
│   │   ├── videoCompressor.js
│   │   └── videoProcessor.js
│   │
│   └── app.js                  # Express app configuration
│
├── public/                     # Static assets
│   └── images/
│
├── temp/                       # Temporary file storage
│   └── audio-uploads/
│
├── .amazonq/                   # Amazon Q configuration
│   └── rules/
│       └── memory-bank/        # Project documentation
│
├── server.js                   # Application entry point
├── package.json                # Backend dependencies
└── .env                        # Environment variables
```

## Core Components

### Backend Architecture

#### Controllers Layer
- Handle HTTP requests and responses
- Validate input data
- Delegate business logic to services
- Return standardized API responses

#### Services Layer
- Implement core business logic
- Interact with external APIs (Gemini, AssemblyAI, OpenAI)
- Process audio/video files
- Generate reports and evaluations
- Manage file uploads and storage

#### Models Layer
- Define MongoDB schemas
- Implement data validation
- Provide database abstraction
- Handle data relationships

#### Utilities Layer
- Reusable helper functions
- API error handling
- JWT token management
- Email service integration
- File processing utilities

### Frontend Architecture

#### Pages
- Top-level route components
- Upload page for interview files
- Dashboard for interview management
- Authentication pages

#### Components
- Reusable UI elements
- Form components
- Data visualization
- Navigation elements

#### Hooks
- Custom React hooks for state management
- useConversation for real-time chat
- API integration hooks
- Authentication hooks

#### API Layer
- Centralized HTTP client
- Request/response interceptors
- Error handling
- Token management

## Data Flow

### Interview Upload Flow
1. User uploads audio/video file via frontend
2. Multer middleware handles file upload
3. File stored in temp directory
4. Background processor queues transcription job
5. AssemblyAI transcribes audio
6. Gemini AI analyzes transcript
7. Scoring service evaluates candidate
8. PDF report generated
9. Email sent with results
10. Files uploaded to Supabase/Google Drive

### AI Interview Bot Flow (In Development)
1. Interview scheduled via API
2. Puppeteer launches browser instance
3. Bot joins Google Meet session
4. Audio streamed via WebSocket
5. Gemini Live API processes conversation
6. Bot responds with synthesized voice
7. Transcript recorded in real-time
8. Interview concluded automatically
9. Evaluation generated
10. Report emailed to stakeholders

## Key Architectural Patterns

### Service-Oriented Architecture
- Clear separation of concerns
- Business logic isolated in services
- Controllers remain thin and focused
- Easy to test and maintain

### Async/Await Pattern
- All async operations use async/await
- Error handling with try-catch
- AsyncHandler wrapper for controllers

### Repository Pattern
- Mongoose models act as repositories
- Data access abstracted from business logic
- Consistent query interface

### Middleware Chain
- Authentication middleware
- Error handling middleware
- Rate limiting
- CORS configuration

### Background Processing
- Queue-based job processing
- Prevents blocking main thread
- Handles long-running tasks (transcription, analysis)
