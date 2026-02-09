import axios from 'axios';
import { useState, useRef } from 'react';

const VoiceInterviewer = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [responseAudio, setResponseAudio] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Please allow microphone access');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudio = async (audioBlob) => {
    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      
      // Transcribe audio
      const { data } = await axios.post('http://localhost:3000/api/v1/speech/transcribe', formData);
      setTranscript(data.text);
      
      // Get AI response (replace with your AI logic)
      const aiText = 'Thank you for your response. Can you tell me more about that?';
      
      // Synthesize speech
      const audioResponse = await axios.post('http://localhost:3000/api/v1/speech/synthesize', 
        { text: aiText },
        { responseType: 'blob' }
      );
      
      setResponseAudio(URL.createObjectURL(new Blob([audioResponse.data])));
    } catch (error) {
      console.error('Error:', error);
      alert('Error processing audio. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Voice Interview</h2>
      
      <div className="mb-4 p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
        <div className="flex items-center justify-center h-20">
          {isRecording && (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-red-600 font-semibold">Recording...</span>
            </div>
          )}
          {!isRecording && !isProcessing && (
            <span className="text-gray-500">Click button to start recording</span>
          )}
          {isProcessing && (
            <span className="text-blue-600 font-semibold">Processing...</span>
          )}
        </div>
      </div>
      
      <button 
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isProcessing}
        className={`px-6 py-3 rounded-lg font-bold text-white ${
          isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isProcessing ? 'Processing...' : isRecording ? 'Stop Recording' : 'Start Recording'}
      </button>
      
      {transcript && (
        <div className="mt-4 p-4 bg-gray-100 rounded-lg">
          <p className="font-semibold">Your response:</p>
          <p>{transcript}</p>
        </div>
      )}
      
      {responseAudio && (
        <div className="mt-4">
          <p className="font-semibold mb-2">AI Response:</p>
          <audio src={responseAudio} controls autoPlay className="w-full" />
        </div>
      )}
    </div>
  );
};

export default VoiceInterviewer;
