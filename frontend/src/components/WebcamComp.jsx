import { useState, useRef, useEffect } from 'react';
import {
    VideoCameraIcon,
    VideoCameraSlashIcon,
    MicrophoneIcon,
    SpeakerXMarkIcon
} from '@heroicons/react/24/solid';

const WebcamComp = ({ onPermissionGranted, candidateName, interviewCompleted }) => {
    const videoRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const recordedChunksRef = useRef([]);
    const [hasPermission, setHasPermission] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [videoEnabled, setVideoEnabled] = useState(true);
    const [audioEnabled, setAudioEnabled] = useState(true);
    const [isRecording, setIsRecording] = useState(false);

    useEffect(() => {
        startCamera();
        return () => stopCamera();
    }, []);

    // Stop recording when interview is completed
    useEffect(() => {
        if (interviewCompleted) {
            stopCamera();
        }
    }, [interviewCompleted]);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setHasPermission(true);
            setPermissionDenied(false);
            
            // Start recording
            startRecording(stream);
            
            if (onPermissionGranted) onPermissionGranted(true);
        } catch (err) {
            console.error("Camera access denied:", err);
            setHasPermission(false);
            setPermissionDenied(true);
            
            // Error message will be shown in UI only
            
            if (onPermissionGranted) onPermissionGranted(false);
        }
    };

    const startRecording = (stream) => {
        try {
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            recordedChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    recordedChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Recording failed:", err);
        }
    };

    const stopCamera = () => {
        // Stop recording
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            
            // Download the recording
            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Interview_${candidateName || 'Recording'}_${new Date().toISOString().split('T')[0]}.webm`;
                a.click();
                URL.revokeObjectURL(url);
            };
        }
        
        // Stop camera stream
        if (videoRef.current && videoRef.current.srcObject) {
            videoRef.current.srcObject.getTracks().forEach(track => track.stop());
        }
    };

    const toggleVideo = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const track = videoRef.current.srcObject.getVideoTracks()[0];
            track.enabled = !track.enabled;
            setVideoEnabled(track.enabled);
        }
    };

    const toggleAudio = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const track = videoRef.current.srcObject.getAudioTracks()[0];
            track.enabled = !track.enabled;
            setAudioEnabled(track.enabled);
        }
    };

    return (
        <div className="relative w-full max-w-2xl mx-auto bg-black rounded-lg overflow-hidden shadow-xl aspect-video">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />

            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-4">
                <button onClick={toggleVideo} className={`p-3 rounded-full ${videoEnabled ? 'bg-gray-800 text-white' : 'bg-red-500 text-white'} hover:bg-opacity-80 transition`}>
                    {videoEnabled ? <VideoCameraIcon className="w-6 h-6" /> : <VideoCameraSlashIcon className="w-6 h-6" />}
                </button>
                <button onClick={toggleAudio} className={`p-3 rounded-full ${audioEnabled ? 'bg-gray-800 text-white' : 'bg-red-500 text-white'} hover:bg-opacity-80 transition`}>
                    {audioEnabled ? <MicrophoneIcon className="w-6 h-6" /> : <SpeakerXMarkIcon className="w-6 h-6" />}
                </button>
            </div>

            {!hasPermission && !permissionDenied && (
                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-80 text-white">
                    <p>Requesting Camera & Mic Access...</p>
                </div>
            )}
            
            {permissionDenied && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-90 text-white p-6">
                    <VideoCameraSlashIcon className="w-16 h-16 text-red-500 mb-4" />
                    <p className="text-xl font-bold mb-2">Camera & Microphone Access Denied</p>
                    <p className="text-center">Please allow camera and microphone access to continue with the interview.</p>
                    <button 
                        onClick={startCamera}
                        className="mt-4 px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold"
                    >
                        Try Again
                    </button>
                </div>
            )}
        </div>
    );
};

export default WebcamComp;
