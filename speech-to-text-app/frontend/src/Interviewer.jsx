import { ReactMic } from 'react-mic';
import axios from 'axios';
import { useState } from 'react';

const Interviewer = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [responseAudio, setResponseAudio] = useState(null);

  const onStop = (recordedBlob) => {
    const formData = new FormData();
    formData.append('audio', recordedBlob.blob);
    axios.post('http://localhost:5000/transcribe', formData).then(({ data }) => {
      // Send transcript to your AI logic, get response text
      const aiText = 'Your AI response here'; // Replace with Gemini or local logic
      axios.post('http://localhost:5000/synthesize', { text: aiText }).then((res) => {
        setResponseAudio(URL.createObjectURL(new Blob([res.data])));
      });
    });
  };

  return (
    <div>
      <ReactMic record={isRecording} onStop={onStop} mimeType="audio/webm" />
      <button onClick={() => setIsRecording(!isRecording)}>
        {isRecording ? 'Stop' : 'Record'}
      </button>
      {responseAudio && <audio src={responseAudio} controls autoPlay />}
    </div>
  );
};

export default Interviewer;
