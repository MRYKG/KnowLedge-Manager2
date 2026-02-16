import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/index.js";
import { useAuth } from "../contexts/AuthContext";
import { useInterview } from "../contexts/InterviewContext";
import {
  CloudArrowUpIcon,
  DocumentIcon,
  CalendarIcon,
  CheckCircleIcon,
  InformationCircleIcon,
  SparklesIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import CommunicationAnalytics from "../components/CommunicationAnalytics";
import ActivitiesList from "../components/ActivitiesList";
import GoogleDrivePicker from "../components/GoogleDrivePicker";

const Upload = () => {
  const { user } = useAuth();
  const { interviews, addInterview, updateInterview } = useInterview();
  const navigate = useNavigate();
  const [uploadMode, setUploadMode] = useState("local"); // "local" or "google-drive"
  const [files, setFiles] = useState([]);
  const [meetingDate, setMeetingDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [results, setResults] = useState([]);
  const [selectedResult, setSelectedResult] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [processingInterviewIds, setProcessingInterviewIds] = useState([]);
  const resultsRef = useRef(null);
  const pollingTimeoutRef = useRef(null);

  const getFileNameWithoutExtension = (fileName) => {
    if (!fileName) return "Unknown File";
    return fileName.replace(/\.[^/.]+$/, "");
  };

  const getTruncatedFileName = (fileName) => {
    if (!fileName) return "Unknown File";
    const lastDot = fileName.lastIndexOf(".");
    if (lastDot === -1) return fileName;
    const name = fileName.substring(0, lastDot);
    const ext = fileName.substring(lastDot);
    if (name.length <= 30) return fileName;
    const truncated = name.substring(0, 40) + "..." + ext;
    return truncated;
  };

  // Get real-time status message based on actual backend status
  const getStatusMessage = (status, fileName = "") => {
    const fileDisplay = fileName ? ` "${fileName}"` : "";
    switch (status) {
      case "uploading":
        return `📤 Uploading${fileDisplay}...`;
      case "pending":
      case "processing":
        return `⏳ Processing${fileDisplay}...`;
      case "analyzing":
        return `🔍 Analyzing${fileDisplay}...`;
      case "completed":
      case "scored":
        return `✅ Analysis completed for${fileDisplay}`;
      default:
        return `🔄 ${status}${fileDisplay}...`;
    }
  };

  // Poll for real-time status updates from backend
  const pollInterviewStatus = async (interviewIds) => {
    if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current);

    const checkStatus = async () => {
      try {
        const statusUpdates = await Promise.all(
          interviewIds.map(async (id) => {
            try {
              const response = await api.get(`/interviews/${id}`);
              return {
                id,
                status: response.data.data?.status,
                fileName: response.data.data?.fileName,
              };
            } catch (error) {
              console.error(`Error checking status for ${id}:`, error);
              return null;
            }
          })
        );

        // Filter out null responses
        const validUpdates = statusUpdates.filter(Boolean);

        if (validUpdates.length > 0) {
          // Get the most recent/important status
          const processingInterviews = validUpdates.filter(
            (u) => u.status !== "completed" && u.status !== "scored"
          );

          if (processingInterviews.length > 0) {
            // Show status of first processing interview
            const current = processingInterviews[0];
            const statusMsg = getStatusMessage(current.status, current.fileName);
            setMessage(statusMsg);

            // Continue polling if still processing
            pollingTimeoutRef.current = setTimeout(checkStatus, 2000);
          } else {
            // All completed
            const completed = validUpdates.find(
              (u) => u.status === "completed" || u.status === "scored"
            );
            if (completed) {
              setMessage(getStatusMessage(completed.status, completed.fileName));
            }
            // Clear processing IDs when all are done
            setProcessingInterviewIds([]);
          }
        }
      } catch (error) {
        console.error("Error polling status:", error);
        // Retry on error
        pollingTimeoutRef.current = setTimeout(checkStatus, 5000);
      }
    };

    checkStatus();
  };

  useEffect(() => {
    if (results.length > 0) {
      resultsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [results]);

  // Fetch the most recent completed transcript on component mount
  useEffect(() => {
    const fetchLatestAnalysis = async () => {
      try {
        const response = await api.get(
          "/transcripts?limit=10",
        );
        const transcripts = response.data.data?.transcripts || [];
        const latestCompleted = transcripts.find(
          (t) => t.status === "completed" && t.analytics,
        );
        if (latestCompleted) {
          setResults([{ transcript: latestCompleted }]);
          setSelectedResult({ transcript: latestCompleted });
        }
      } catch (error) {
        console.error("Error fetching latest analysis:", error);
      }
    };

    fetchLatestAnalysis();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchLatestAnalysis();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Restore upload state and processing IDs from sessionStorage on mount
  useEffect(() => {
    const savedUploadState = sessionStorage.getItem('uploadState');
    const savedProcessingIds = sessionStorage.getItem('processingInterviewIds');

    let restoredIds = [];
    if (savedProcessingIds) {
      try {
        restoredIds = JSON.parse(savedProcessingIds) || [];
        setProcessingInterviewIds(restoredIds);
        if (restoredIds.length > 0) {
          // Start polling immediately for processing interviews
          pollInterviewStatus(restoredIds);
        }
      } catch (error) {
        console.error('Error restoring processing IDs:', error);
      }
    }

    if (savedUploadState) {
      try {
        const { uploading: savedUploading, uploadProgress: savedProgress, message: savedMessage } = JSON.parse(savedUploadState);
        // Only re-enable the `uploading` UI if there are active processing interview IDs.
        // This prevents showing a stale progress bar when the user hasn't uploaded files.
        const hasActiveProcessing = restoredIds && restoredIds.length > 0;
        if (savedProgress !== undefined) setUploadProgress(savedProgress);
        if (savedMessage) setMessage(savedMessage);
        setUploading(Boolean(savedUploading && hasActiveProcessing));
      } catch (error) {
        console.error('Error restoring upload state:', error);
      }
    }

    // Cleanup on unmount
    return () => {
      if (pollingTimeoutRef.current) {
        clearTimeout(pollingTimeoutRef.current);
        pollingTimeoutRef.current = null;
      }
    };
  }, []);

  // Persist upload state to sessionStorage
  useEffect(() => {
    if (uploading) {
      sessionStorage.setItem('uploadState', JSON.stringify({
        uploading,
        uploadProgress,
        message,
      }));
    } else {
      // Clear upload state when upload completes
      sessionStorage.removeItem('uploadState');
    }
  }, [uploading, uploadProgress, message]);

  // Persist processing interview IDs
  useEffect(() => {
    if (processingInterviewIds.length > 0) {
      sessionStorage.setItem('processingInterviewIds', JSON.stringify(processingInterviewIds));
    } else {
      sessionStorage.removeItem('processingInterviewIds');
    }
  }, [processingInterviewIds]);

  // Sync results with latest interview data from context
  useEffect(() => {
    if (interviews && interviews.length > 0) {
      // Find the most recent completed interview
      const latestCompleted = [...interviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).find(
        (interview) => (interview.status === "completed" || interview.status === "scored") && interview.overall_communication_score
      );
      
      if (latestCompleted) {
        // Transform the interview data to match results format
        const transformedData = {
          transcript: {
            fileName: latestCompleted.fileName || "Unknown File",
            candidateName: latestCompleted.candidateName || "Unknown Candidate",
            status: latestCompleted.status || "pending",
            notes: {
              summary: latestCompleted.summary?.verdict || "Analysis completed successfully",
            },
            analytics: {
              overallCommunicationScore: latestCompleted.overall_communication_score,
              overallScore: latestCompleted.overall_communication_score,
              fluencyScore: latestCompleted.language_quality?.fluency_score,
              confidenceScore: latestCompleted.communication_skills?.confidence_score,
              clarityScore: latestCompleted.language_quality?.clarity_score,
              clarityPronunciation: latestCompleted.language_quality?.clarity_score,
              repetitionControl: latestCompleted.language_quality?.repetition_control ?? latestCompleted.language_quality?.fluency_score ?? 5,
              sentenceCompletion: latestCompleted.language_quality?.sentence_completion ?? latestCompleted.language_quality?.fluency_score ?? 5,
              speechRate: latestCompleted.speech_metrics?.words_per_minute
                ? Math.min(latestCompleted.speech_metrics.words_per_minute / 20, 10)
                : 7,
              volumeConsistency: latestCompleted.communication_skills?.confidence_score,
              voiceModulation: latestCompleted.communication_skills?.engagement_score,
              flow: latestCompleted.language_quality?.fluency_score,
              vocabularyRichness: latestCompleted.language_quality?.grammar_score,
              grammarAccuracy: latestCompleted.language_quality?.grammar_score,
              coherence: latestCompleted.communication_skills?.structure_score,
              relevance: latestCompleted.communication_skills?.relevance_score,
              clarityOfMessage: latestCompleted.communication_skills?.structure_score,
              confidenceLevel: latestCompleted.communication_skills?.confidence_score,
              engagement: latestCompleted.communication_skills?.engagement_score,
              empathyWarmth: latestCompleted.communication_skills?.engagement_score,
              emotionalTone: "Professional",
              strengths: latestCompleted.coaching_feedback?.what_went_well || latestCompleted.summary?.strengths || [],
              weakAreas: latestCompleted.coaching_feedback?.what_to_improve || latestCompleted.summary?.primary_issues || [],
            },
          },
        };
        
        // Only update if this is a different interview or if it has been updated
        setResults(prev => {
          if (prev.length === 0 || prev[0]?.transcript?.fileName !== transformedData.transcript.fileName) {
            return [transformedData];
          }
          return prev;
        });
        
        setSelectedResult(transformedData);
      }
    }
  }, [interviews]);

  // Track processing interviews from context (for background processing not from current upload)
  useEffect(() => {
    if (interviews && interviews.length > 0 && processingInterviewIds.length === 0) {
      // Only show this message if we're not already polling
      // Find any interviews that are still processing (not completed/scored)
      const processingInterviews = interviews.filter(
        (interview) => interview.status !== "completed" && interview.status !== "scored" && 
                       (interview.status === "pending" || interview.status === "processing" || interview.status === "analyzing")
      );

      if (processingInterviews.length > 0 && !uploading) {
        // Show that there are processing interviews
        const processingCount = processingInterviews.length;
        const firstStatus = processingInterviews[0].status;
        setMessage(getStatusMessage(firstStatus, `${processingCount} file(s)`));
      }
    }
  }, [interviews, uploading, processingInterviewIds]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (isValidFileType(droppedFile)) {
        setFiles((prev) => [...prev, droppedFile]);
        setMessage("");
      } else setMessage("Please select a valid video or audio file.");
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...selectedFiles]);
  };

  const isValidFileType = (file) => {
    const validTypes = [
      "audio/mpeg",
      "audio/wav",
      "audio/ogg",
      "audio/mp4",
      "audio/m4a",
      "video/mp4",
      "video/quicktime",
      "video/x-msvideo",
    ];
    const validExtensions = [
      ".mp3",
      ".wav",
      ".ogg",
      ".m4a",
      ".mp4",
      ".mov",
      ".avi",
    ];

    return (
      validTypes.includes(file.type) ||
      validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))
    );
  };

  // Function to wait for analysis completion
  const waitForAnalysisCompletion = async (interviewIds) => {
    const maxWaitTime = 300000; // 5 minutes
    const pollInterval = 3000; // 3 seconds
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      try {
        const statusChecks = await Promise.all(
          interviewIds.map(async (id) => {
            try {
              const response = await api.get(`/interviews/${id}`);
              const status = response.data.data.status;
              return status === 'scored' || status === 'completed';
            } catch (error) {
              console.error(`Error checking status for interview ${id}:`, error);
              return false;
            }
          })
        );
        
        if (statusChecks.every(completed => completed)) {
          return true; // All analyses completed
        }
        
        // Update progress message
        const completedCount = statusChecks.filter(Boolean).length;
        setMessage(`🔄 Analysis in progress... (${completedCount}/${interviewIds.length} completed)`);
        
        await new Promise(resolve => setTimeout(resolve, pollInterval));
      } catch (error) {
        console.error('Error checking analysis status:', error);
        await new Promise(resolve => setTimeout(resolve, pollInterval));
      }
    }
    
    throw new Error('Analysis timeout - please check results later');
  };

  const handleUpload = async () => {
    if (!files || files.length === 0) {
      setMessage("Please select files first");
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    setMessage("");

    // Get AI configuration from localStorage
    const isUsingCustomKey = localStorage.getItem('isUsingCustomKey') === 'true';
    const customApiKey = isUsingCustomKey ? localStorage.getItem('customApiKey') : null;
    const selectedModel = localStorage.getItem('selectedModel') || 'gemini-2.5-flash';

    const formData = new FormData();
    if (files.length === 1) {
      formData.append("file", files[0]);
    } else {
      files.forEach((file) => {
        formData.append("files", file);
      });
    }
    formData.append("userId", user?._id || user?.id || "");
    formData.append("meetingDate", meetingDate);
    
    // Only add custom API key if user explicitly enabled it
    if (isUsingCustomKey && customApiKey) {
      formData.append("customApiKey", customApiKey);
    }
    formData.append("selectedModel", selectedModel);

    try {
      const endpoint =
        files.length === 1 ? "/audio/file" : "/audio/files";
      const response = await api.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total,
          );
          setUploadProgress(percentCompleted);
        },
      });

      if (response.data && response.data.data) {
        // Handle single file response
        if (response.data.data.interview) {
          const interview = response.data.data.interview;
          
          // Add to context immediately
          addInterview(interview);

          // Start tracking this interview for real-time updates
          setProcessingInterviewIds([interview._id]);
          setMessage(getStatusMessage("uploading", interview.fileName));
          pollInterviewStatus([interview._id]);
          
          const transformedData = {
            transcript: {
              fileName: interview.fileName || "Unknown File",
              candidateName: interview.candidateName || "Unknown Candidate",
              status: interview.status || "pending",
              notes: {
                summary:
                  interview.summary?.verdict ||
                  "Analysis completed successfully",
              },
              analytics: {
                overallCommunicationScore:
                  interview.overall_communication_score,
                overallScore: interview.overall_communication_score,
                fluencyScore: interview.language_quality?.fluency_score,
                confidenceScore:
                  interview.communication_skills?.confidence_score,
                clarityScore: interview.language_quality?.clarity_score,
                clarityPronunciation: interview.language_quality?.clarity_score,
                repetitionControl: interview.language_quality?.repetition_control ?? interview.language_quality?.fluency_score ?? 5,
                sentenceCompletion: interview.language_quality?.sentence_completion ?? interview.language_quality?.fluency_score ?? 5,
                speechRate: interview.speech_metrics?.words_per_minute
                  ? Math.min(interview.speech_metrics.words_per_minute / 20, 10)
                  : 7,
                volumeConsistency:
                  interview.communication_skills?.confidence_score,
                voiceModulation:
                  interview.communication_skills?.engagement_score,
                flow: interview.language_quality?.fluency_score,
                vocabularyRichness: interview.language_quality?.grammar_score,
                grammarAccuracy: interview.language_quality?.grammar_score,
                coherence: interview.communication_skills?.structure_score,
                relevance: interview.communication_skills?.relevance_score,
                clarityOfMessage:
                  interview.communication_skills?.structure_score,
                confidenceLevel:
                  interview.communication_skills?.confidence_score,
                engagement: interview.communication_skills?.engagement_score,
                empathyWarmth: interview.communication_skills?.engagement_score,
                emotionalTone: "Professional",
                strengths:
                  interview.coaching_feedback?.what_went_well ||
                  interview.summary?.strengths ||
                  [],
                weakAreas:
                  interview.coaching_feedback?.what_to_improve ||
                  interview.summary?.primary_issues ||
                  [],
              },
            },
          };
          setResults([transformedData]);
          setSelectedResult(transformedData);
        }
        // Handle multiple files response - wait for completion
        else if (response.data.data.results) {
          const uploadedInterviews = response.data.data.results
            .filter((result) => result.status === "success" && result.interview)
            .map((result) => result.interview);
          
          // Add all interviews to context immediately
          uploadedInterviews.forEach(interview => addInterview(interview));
          
          // Track all uploaded interview IDs for real-time updates
          const uploadedIds = uploadedInterviews.map(i => i._id);
          setProcessingInterviewIds(uploadedIds);
          setMessage(`📤 Uploading ${uploadedIds.length} file(s)...`);
          pollInterviewStatus(uploadedIds);
          
          if (uploadedInterviews.length > 0) {
            // Wait for all analyses to complete
            await waitForAnalysisCompletion(uploadedIds);
            
            // Fetch completed results
            const completedResults = await Promise.all(
              uploadedInterviews.map(async (interview) => {
                try {
                  const response = await api.get(`/interviews/${interview._id}`);
                  const completedInterview = response.data.data;
                  
                  // Update the interview in context
                  updateInterview(completedInterview);
                  
                  // Only return results for successfully completed interviews
                  if (completedInterview.status !== 'scored' && completedInterview.status !== 'completed') {
                    return null;
                  }
                  
                  return {
                    transcript: {
                      fileName: completedInterview.fileName || "Unknown File",
                      candidateName: completedInterview.candidateName || "Unknown Candidate",
                      status: completedInterview.status || "pending",
                      notes: {
                        summary: completedInterview.summary?.verdict || "Analysis completed",
                      },
                      analytics: {
                        overallCommunicationScore: completedInterview.overall_communication_score,
                        overallScore: completedInterview.overall_communication_score,
                        fluencyScore: completedInterview.language_quality?.fluency_score,
                        confidenceScore: completedInterview.communication_skills?.confidence_score,
                        clarityScore: completedInterview.language_quality?.clarity_score,
                        clarityPronunciation: completedInterview.language_quality?.clarity_score,
                        repetitionControl: completedInterview.language_quality?.repetition_control ?? completedInterview.language_quality?.fluency_score ?? 5,
                        sentenceCompletion: completedInterview.language_quality?.sentence_completion ?? completedInterview.language_quality?.fluency_score ?? 5,
                        speechRate: completedInterview.speech_metrics?.words_per_minute
                          ? Math.min(completedInterview.speech_metrics.words_per_minute / 20, 10)
                          : 7,
                        volumeConsistency: completedInterview.communication_skills?.confidence_score,
                        voiceModulation: completedInterview.communication_skills?.engagement_score,
                        flow: completedInterview.language_quality?.fluency_score,
                        vocabularyRichness: completedInterview.language_quality?.grammar_score,
                        grammarAccuracy: completedInterview.language_quality?.grammar_score,
                        coherence: completedInterview.communication_skills?.structure_score,
                        relevance: completedInterview.communication_skills?.relevance_score,
                        clarityOfMessage: completedInterview.communication_skills?.structure_score,
                        confidenceLevel: completedInterview.communication_skills?.confidence_score,
                        engagement: completedInterview.communication_skills?.engagement_score,
                        empathyWarmth: completedInterview.communication_skills?.engagement_score,
                        emotionalTone: "Professional",
                        strengths: completedInterview.coaching_feedback?.what_went_well || completedInterview.summary?.strengths || [],
                        weakAreas: completedInterview.coaching_feedback?.what_to_improve || completedInterview.summary?.primary_issues || [],
                      },
                    },
                  };
                } catch (error) {
                  console.error(`Error fetching completed interview:`, error);
                  return null;
                }
              })
            );
            
            const validResults = completedResults.filter(result => result !== null);
            if (validResults.length > 0) {
              setResults(validResults);
              setSelectedResult(validResults[0]);
            } else {
              throw new Error('No completed analyses found');
            }
          }
        } else {
          throw new Error("No interview data received");
        }

        setRefreshTrigger((prev) => prev + 1);
        setMessage("✅ Analysis completed successfully!");
        setFiles([]);
      }
    } catch (error) {
      console.error("Upload error:", error);
      if (error.message.includes('timeout')) {
        setMessage("⏱️ Analysis is taking longer than expected. Please check the Recent History for results.");
      } else if (error.message.includes('No completed analyses')) {
        setMessage("⚠️ Some analyses may still be processing. Please check the Recent History for results.");
      } else {
        setMessage("❌ Upload failed. Please try again.");
      }
    } finally {
      setUploading(false);
      // Keep processing IDs for potential polling even after uploading flag is false
    }
  };

  /**
   * Handle Google Drive file selection
   * Called by GoogleDrivePicker component when file is ready for processing
   */
  const handleGoogleDriveFileSelected = async (fileData) => {
    if (!fileData || !fileData.file) {
      setMessage("❌ Invalid file data from Google Drive");
      return;
    }

    setUploading(true);
    setUploadProgress(50); // Show partial progress for Google Drive processing
    setMessage("");

    try {
      // The backend has already processed the file and returned interview data
      const interview = fileData.file.interview || fileData.file;
      
      const transformedData = {
        transcript: {
          fileName: interview.fileName || fileData.fileName || "Unknown File",
          candidateName: interview.candidateName || "Unknown Candidate",
          status: interview.status || "pending",
          notes: {
            summary:
              interview.summary?.verdict ||
              "Analysis in progress for Google Drive file",
          },
          analytics: {
            overallCommunicationScore:
              interview.overall_communication_score,
            overallScore: interview.overall_communication_score,
            fluencyScore: interview.language_quality?.fluency_score,
            confidenceScore:
              interview.communication_skills?.confidence_score,
            clarityScore: interview.language_quality?.clarity_score,
            clarityPronunciation: interview.language_quality?.clarity_score,
            speechRate: interview.speech_metrics?.words_per_minute
              ? Math.min(interview.speech_metrics.words_per_minute / 20, 10)
              : 7,
            volumeConsistency:
              interview.communication_skills?.confidence_score,
            voiceModulation:
              interview.communication_skills?.engagement_score,
            flow: interview.language_quality?.fluency_score,
            vocabularyRichness: interview.language_quality?.grammar_score,
            grammarAccuracy: interview.language_quality?.grammar_score,
            coherence: interview.communication_skills?.structure_score,
            relevance: interview.communication_skills?.relevance_score,
            clarityOfMessage:
              interview.communication_skills?.structure_score,
            confidenceLevel:
              interview.communication_skills?.confidence_score,
            engagement: interview.communication_skills?.engagement_score,
            empathyWarmth:
              interview.communication_skills?.engagement_score,
            emotionalTone: "Professional",
            strengths:
              interview.coaching_feedback?.what_went_well ||
              interview.summary?.strengths ||
              [],
            weakAreas:
              interview.coaching_feedback?.what_to_improve ||
              interview.summary?.primary_issues ||
              [],
          },
        },
      };
      
      setResults([transformedData]);
      setSelectedResult(transformedData);
      setUploadProgress(100);
      setRefreshTrigger((prev) => prev + 1);
      setMessage("✅ Google Drive file processed successfully!");
    } catch (error) {
      console.error("Google Drive upload error:", error);
      setMessage("❌ Failed to process Google Drive file. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">
            Upload Session
          </h1>
          <p className="mt-2 text-lg text-gray-500 font-medium italic">
            Analyze your communication skills with AI
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-3">
          <InformationCircleIcon className="h-6 w-6 text-blue-500" />
          <span className="text-sm font-bold text-gray-600">
            Supports Video & Audio
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upload Mode Tabs */}
          <div className="flex gap-2 bg-gray-100 p-1 rounded-2xl">
            <button
              onClick={() => {
                setUploadMode("local");
                setMessage("");
              }}
              className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all ${
                uploadMode === "local"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                <CloudArrowUpIcon className="h-5 w-5" />
                <span>Local Upload</span>
              </div>
            </button>
            <button
              onClick={() => {
                setUploadMode("google-drive");
                setMessage("");
              }}
              className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all ${
                uploadMode === "google-drive"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                <SparklesIcon className="h-5 w-5" />
                <span>Google Drive</span>
              </div>
            </button>
          </div>

          {/* Local File Upload */}
          {uploadMode === "local" && (
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-black text-gray-400 uppercase tracking-widest pl-1">
                  Session Date
                </label>
                <div className="relative">
                  <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500" />
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 font-bold text-gray-700"
                  />
                </div>
              </div>
            </div>

            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`relative border-4 border-dashed rounded-3xl p-12 transition-all duration-300 group
                ${dragActive ? "border-blue-500 bg-blue-50" : "border-gray-100 hover:border-blue-200 hover:bg-gray-50"}`}
            >
              <div className="text-center space-y-4">
                <div className="bg-blue-100 h-16 w-16 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                  <CloudArrowUpIcon className="h-8 w-8 text-blue-600" />
                </div>
                <div>
                  <label className="cursor-pointer">
                    <span className="text-xl font-black text-gray-900 block">
                      Drag & Drop File
                    </span>
                    <span className="text-sm text-gray-500 font-medium">
                      or click here to browse files
                    </span>
                    <input
                      type="file"
                      multiple
                      className="sr-only"
                      onChange={handleFileChange}
                      accept="audio/*,video/*"
                    />
                  </label>
                  <p className="mt-2 text-xs text-gray-500">
                    Supported formats: MP3, WAV, OGG, M4A, MP4, MOV, AVI (Max
                    1024MB)
                  </p>
                </div>
                <div className="flex justify-center space-x-2">
                  {["MP4", "MP3", "WAV", "MOV"].map((ext) => (
                    <span
                      key={ext}
                      className="px-3 py-1 bg-white text-[10px] font-black text-gray-400 rounded-lg border border-gray-100"
                    >
                      {ext}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center p-3 bg-blue-50 rounded-2xl border border-blue-100"
                  >
                    <DocumentIcon className="h-8 w-8 text-blue-500 mr-3" />
                    <div className="flex-1">
                      <p className="font-bold text-gray-900">
                        {getTruncatedFileName(file.name)}
                      </p>
                      <p className="text-xs text-blue-600 font-bold">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setFiles(files.filter((_, i) => i !== index))
                      }
                      className="p-2 hover:bg-blue-100 rounded-full text-blue-400"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {uploading && (
              <div className="space-y-3 animate-pulse">
                <div className="flex justify-between text-sm font-black text-blue-600 uppercase tracking-widest">
                  <span>
                    {files.length > 1 ? "Processing Multiple Files..." : "Processing Session..."}
                  </span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-3 w-full bg-blue-50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                {files.length > 1 && (
                  <p className="text-xs text-blue-600 font-medium text-center">
                    Please wait while we analyze all files. This may take a few minutes.
                  </p>
                )}
              </div>
            )}

            {message && (
              <div
                className={`p-4 rounded-2xl font-bold text-sm ${
                  message.includes("✅") || message.includes("completed") 
                    ? "bg-green-50 text-green-700" 
                    : message.includes("🔄") || message.includes("progress")
                    ? "bg-blue-50 text-blue-700"
                    : message.includes("⏱️") || message.includes("⚠️")
                    ? "bg-yellow-50 text-yellow-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {message}
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={files.length === 0 || uploading}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center justify-center space-x-3"
            >
              {uploading ? (
                <>
                  <div className="animate-spin h-5 w-5 border-2 border-white/30 border-t-white rounded-full" />
                  <span>
                    {files.length > 1 ? "Analyzing Multiple Files..." : "AI Analyzing..."}
                  </span>
                </>
              ) : (
                <>
                  <SparklesIcon className="h-6 w-6" />
                  <span>Start Analysis</span>
                </>
              )}
            </button>
            </div>
          )}

          {/* Google Drive Upload */}
          {uploadMode === "google-drive" && (
            <>
              <div className="space-y-2 mb-6">
                <label className="text-sm font-black text-gray-400 uppercase tracking-widest pl-1">
                  Session Date
                </label>
                <div className="relative">
                  <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500" />
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 font-bold text-gray-700"
                  />
                </div>
              </div>
              <GoogleDrivePicker
                onFilesSelected={handleGoogleDriveFileSelected}
                meetingDate={meetingDate}
              />
              {uploading && (
                <div className="space-y-3 animate-pulse">
                  <div className="flex justify-between text-sm font-black text-blue-600 uppercase tracking-widest">
                    <span>Processing Google Drive File...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-3 w-full bg-blue-50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
              {message && (
                <div
                  className={`p-4 rounded-2xl font-bold text-sm ${message.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                >
                  {message}
                </div>
              )}
            </>
          )}

          {/* Results Section */}
          {results.length > 0 && (
            <div ref={resultsRef} className="space-y-8 animate-fadeIn">
              {results.length === 1 ? (
                <>
                  <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6" style={{width:'1024px'}}>
                    <div className="flex items-center space-x-3">
                      <div className="h-1 inline-block w-8 bg-blue-600 rounded-full"></div>
                      <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                        AI Summary for{" "}
                        {results[0].transcript?.candidateName || "Candidate"}
                      </h2>
                    </div>
                    <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 italic text-gray-700 leading-relaxed">
                      "
                      {results[0].transcript?.notes?.summary ||
                        "No summary available."}
                      "
                    </div>
                  </div>

                  <div
                    className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100"
                    style={{ width: "1024px" }}
                  >
                    <div className="flex items-center space-x-3 mb-8">
                      <div className="h-1 inline-block w-8 bg-blue-600 rounded-full"></div>
                      <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                        Communication Metrics
                      </h2>
                    </div>
                    <CommunicationAnalytics data={results[0].transcript} />
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6" style={{width:'1024px'}}>
                    <div className="flex items-center space-x-3">
                      <div className="h-1 inline-block w-8 bg-blue-600 rounded-full"></div>
                      <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                        Analysis Results
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full table-auto border-collapse">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="px-4 py-3 text-left text-sm font-black text-gray-600 uppercase tracking-widest">
                              Person Name
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-black text-gray-600 uppercase tracking-widest">
                              Overall Score
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-black text-gray-600 uppercase tracking-widest">
                              View Details
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.map((result, index) => (
                            <tr
                              key={index}
                              className="border-t border-gray-100 hover:bg-gray-50"
                            >
                              <td className="px-4 py-3 text-gray-900 font-bold">
                                {result.transcript?.candidateName ||
                                  "Candidate"}
                              </td>
                              <td className="px-4 py-3 text-gray-900 font-bold">
                                {result.transcript?.analytics?.overallScore ||
                                  "N/A"}
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  onClick={() => setSelectedResult(result)}
                                  className="text-blue-600 hover:text-blue-800 font-bold underline"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {selectedResult && (
                    <>
                      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6" style={{width:'1024px'}}>
                        <div className="flex items-center space-x-3">
                          <div className="h-1 inline-block w-8 bg-blue-600 rounded-full"></div>
                          <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                            AI Summary for{" "}
                            {selectedResult.transcript?.candidateName ||
                              "Candidate"}
                          </h2>
                        </div>
                        <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 italic text-gray-700 leading-relaxed">
                          "
                          {selectedResult.transcript?.notes?.summary ||
                            "No summary available."}
                          "
                        </div>
                      </div>

                      <div
                        className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100"
                        style={{ width: "1024px" }}
                      >
                        <div className="flex items-center space-x-3 mb-8">
                          <div className="h-1 inline-block w-8 bg-blue-600 rounded-full"></div>
                          <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                            Communication Metrics
                          </h2>
                        </div>
                        <CommunicationAnalytics
                          data={selectedResult.transcript}
                        />
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Side History */}
        <div className="space-y-6" style={{ height: "570px" }}>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-black text-gray-900 flex items-center">
                <ClockIcon className="h-5 w-5 mr-2 text-blue-600" />
                Recent History
              </h2>
            </div>
            <ActivitiesList
              onSelectTranscript={(t) => {
                setResults([{ transcript: t }]);
                setSelectedResult({ transcript: t });
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;
