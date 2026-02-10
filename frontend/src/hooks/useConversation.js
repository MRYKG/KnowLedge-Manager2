import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';

// Configuration - Uses Vite proxy
const BACKEND_URL = '/api/v1/ai-interviewer';
const SPEECH_URL = '/api/v1/speech';

export const useConversation = () => {
    const [status, setStatus] = useState('WAITING_PERMISSION');
    const [messages, setMessages] = useState([]);
    const [sessionId, setSessionId] = useState(null);
    const [currentTranscript, setCurrentTranscript] = useState('');
    const [candidateName, setCandidateName] = useState('');
    const audioRef = useRef(null);
    const recognitionRef = useRef(null);
    const isSpeakingRef = useRef(false);
    const hasStartedRef = useRef(false);

    // Initialize Speech Recognition
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            recognition.onresult = (event) => {
                let interimTranscript = '';
                let finalTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }

                setCurrentTranscript(prev => prev + finalTranscript);
            };

            recognition.onerror = (event) => {
                if (event.error === 'no-speech') {
                    // Silently ignore no-speech errors - this is normal when user pauses
                    console.log('No speech detected, waiting...');
                } else if (event.error === 'aborted') {
                    // Ignore aborted errors - happens during normal stop/start
                    console.log('Recognition aborted');
                } else {
                    console.error("Speech recognition error", event.error);
                }
            };

            recognition.onend = () => {
                // Auto-restart if we're still in LISTENING mode
                // This handles the no-speech timeout gracefully
                if (recognitionRef.current && recognitionRef.current._shouldBeListening) {
                    try {
                        recognitionRef.current.start();
                    } catch (e) {
                        // Ignore restart errors
                    }
                }
            };

            recognitionRef.current = recognition;
        }
    }, []);

    const speak = useCallback(async (text, onEnd) => {
        // Stop any currently playing audio
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }
        
        // Prevent multiple simultaneous calls
        if (isSpeakingRef.current) {
            console.log('Already speaking, skipping...');
            return;
        }
        
        isSpeakingRef.current = true;
        setStatus('AI_SPEAKING');
        
        try {
            const response = await axios.post('http://localhost:3000/api/v1/speech/synthesize', 
                { text },
                { responseType: 'blob' }
            );
            
            const audioBlob = new Blob([response.data], { type: 'audio/mpeg' });
            const audioUrl = URL.createObjectURL(audioBlob);
            
            const audio = new Audio(audioUrl);
            audioRef.current = audio;
            
            audio.onended = () => {
                URL.revokeObjectURL(audioUrl);
                audioRef.current = null;
                isSpeakingRef.current = false;
                // Pause before starting to listen (natural conversation flow)
                setTimeout(() => {
                    setStatus('LISTENING');
                    if (onEnd) onEnd();
                }, 800);
            };
            
            audio.onerror = () => {
                console.error('Audio playback error');
                URL.revokeObjectURL(audioUrl);
                audioRef.current = null;
                isSpeakingRef.current = false;
                setStatus('LISTENING');
                if (onEnd) onEnd();
            };
            
            await audio.play();
        } catch (error) {
            console.error('TTS error:', error);
            isSpeakingRef.current = false;
            setStatus('LISTENING');
            if (onEnd) onEnd();
        }
    }, []);

    const startInterview = async (config) => {
        // Prevent double-start from React StrictMode
        if (hasStartedRef.current) {
            console.log('Interview already started, skipping...');
            return;
        }
        hasStartedRef.current = true;
        
        try {
            setCandidateName(config.candidateName);
            setStatus('INITIALIZING');
            const res = await fetch(`${BACKEND_URL}/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config)
            });
            const data = await res.json();

            setSessionId(data.sessionId);
            
            // Add message to UI and speak simultaneously
            setMessages([{ role: 'ai', text: data.message }]);
            speak(data.message, () => startListening(data.sessionId));
        } catch (err) {
            console.error("Failed to start interview", err);
            hasStartedRef.current = false;
            setStatus('ERROR');
        }
    };

    const startListening = (activeSessionId) => {
        setStatus('LISTENING');
        setCurrentTranscript('');

        if (recognitionRef.current) {
            try {
                // Mark that we want to be listening
                recognitionRef.current._shouldBeListening = true;
                
                // Check if already running before starting
                if (!recognitionRef.current.recognizing) {
                    recognitionRef.current.start();
                }
            } catch (e) {
                console.error('Recognition start error:', e);
            }
        }
    };

    // Watch for silence
    useEffect(() => {
        if (status !== 'LISTENING' || !currentTranscript) return;

        const timeoutId = setTimeout(() => {
            submitResponse();
        }, 3000); // 3 seconds silence threshold

        return () => clearTimeout(timeoutId);
    }, [currentTranscript, status]);

    const submitResponse = async () => {
        if (!sessionId || !currentTranscript.trim()) return;

        // Stop listening and mark that we don't want auto-restart
        if (recognitionRef.current) {
            recognitionRef.current._shouldBeListening = false;
            recognitionRef.current.stop();
        }
        
        setStatus('PROCESSING');

        const userText = currentTranscript;
        setMessages(prev => [...prev, { role: 'user', text: userText }]);
        setCurrentTranscript('');

        try {
            const res = await fetch(`${BACKEND_URL}/turn`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, text: userText })
            });
            const data = await res.json();

            if (data.status === 'COMPLETED') {
                // Add message and speak simultaneously
                setMessages(prev => [...prev, { role: 'ai', text: data.message }]);
                setStatus('COMPLETED');
                speak(data.message);
            } else {
                // Add message and speak simultaneously
                setMessages(prev => [...prev, { role: 'ai', text: data.message }]);
                speak(data.message, () => startListening(sessionId));
            }

        } catch (err) {
            console.error("Turn processing failed", err);
            setStatus('ERROR');
        }
    };

    return {
        status,
        messages,
        startInterview,
        currentTranscript,
        candidateName
    };
};
