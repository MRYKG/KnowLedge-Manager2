# Product Overview

## Project Purpose
Knowledge Manager is an AI-powered interview management and analysis platform designed to streamline the technical interview process. It combines automated transcription, intelligent candidate evaluation, and comprehensive reporting to help organizations make data-driven hiring decisions.

## Core Value Proposition
- **Automated Interview Processing**: Upload audio/video recordings and receive AI-generated transcripts, analysis, and candidate evaluations
- **AI Interview Bot**: Deploy autonomous AI interviewers that join Google Meet sessions, conduct interviews, and generate detailed reports
- **Intelligent Analysis**: Leverage Google Gemini AI for candidate assessment, technical skill evaluation, and behavioral analysis
- **Comprehensive Reporting**: Generate PDF reports with scoring, feedback, and actionable insights
- **Knowledge Base Management**: Store, organize, and retrieve interview data with Google Drive integration

## Key Features

### Interview Management
- Upload audio/video files for automated transcription
- Real-time interview transcription using AssemblyAI
- AI-powered candidate evaluation and scoring
- Automated report generation with PDF export
- Email notifications with interview results

### AI Interview Bot (In Development)
- Autonomous bot joins Google Meet sessions
- Conducts structured technical interviews
- Real-time audio streaming and processing
- Natural conversation flow with Gemini Live API
- Automated evaluation and report generation
- Handles multiple concurrent interviews

### Candidate Analysis
- Technical skill assessment
- Communication and fluency metrics
- Behavioral analysis
- Strengths and weaknesses identification
- Comparative scoring across candidates

### Document Processing
- PDF and DOCX file parsing
- Automated information extraction
- Grazitti employee data processing
- Resume and document analysis

### Authentication & Security
- JWT-based authentication with refresh tokens
- Google OAuth integration
- Role-based access control
- Secure file storage with Supabase

## Target Users

### Primary Users
- **Technical Recruiters**: Streamline interview scheduling, conduct AI-assisted interviews, and access detailed candidate evaluations
- **Hiring Managers**: Review comprehensive interview reports, compare candidates, and make informed hiring decisions
- **HR Teams**: Manage interview workflows, track candidate progress, and maintain interview records

### Use Cases
1. **Remote Technical Interviews**: Deploy AI bot to conduct initial screening interviews at scale
2. **Interview Analysis**: Upload recorded interviews for automated transcription and evaluation
3. **Candidate Comparison**: Generate standardized reports to compare multiple candidates objectively
4. **Interview Documentation**: Maintain searchable archive of all interviews with transcripts and analysis
5. **Scalable Screening**: Handle high-volume hiring with concurrent AI interview bots

## Technology Stack
- **Backend**: Node.js, Express, MongoDB
- **Frontend**: React, Tailwind CSS, Vite
- **AI Services**: Google Gemini AI, AssemblyAI, OpenAI
- **Storage**: Supabase, Google Drive
- **Audio Processing**: FFmpeg, Puppeteer
- **Authentication**: JWT, Google OAuth
