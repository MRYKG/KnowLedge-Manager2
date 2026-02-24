import recallService from "./recall.service.js";
import RecallBot from "../models/recallBot.models.js";
import { Interview } from "../models/interview.models.js";
import { analyzeCandidateAnswers } from "./candidateAnalysis.services.js";
import { generateInterviewPDF } from "./pdfReportGenerator.services.js";
import { supabase } from "../utils/supabaseClient.js";
import ApiError from "../utils/ApiError.js";
import meetBotInterviewService from "./meetBotInterview.service.js";

class InterviewBotService {
  async scheduleInterview(interviewData) {
    const { meetingUrl, candidateEmail, interviewId, level = 'Mid-Senior' } = interviewData;

    const tempBotId = `temp_${Date.now()}`;
    
    console.log(`[${tempBotId}] Generating audio with ElevenLabs for ${level} level...`);
    const audioUrls = await meetBotInterviewService.prepareInterviewAudio(tempBotId, level);
    const questions = meetBotInterviewService.getQuestionsByLevel(level);
    console.log(`[${tempBotId}] Audio generation complete`);

    const botData = await recallService.createBot(
      meetingUrl, 
      `Interview Bot - ${candidateEmail}`,
      questions,
      audioUrls
    );

    const recallBot = await RecallBot.create({
      botId: botData.id,
      meetingUrl,
      interviewId,
      candidateEmail,
      status: "created",
      botData,
      metadata: { level, questions, audioUrls },
    });

    this.monitorAndConduct(botData.id, questions);

    return recallBot;
  }

  async processCompletedInterview(botId) {
    const bucketName = process.env.SUPABASE_BUCKET_NAME || "supabase-bucket";
    const recallBot = await RecallBot.findOne({ botId }).populate("interviewId");
    if (!recallBot) throw new Error("Bot not found");

    const transcript = await recallService.getTranscript(botId);
    const recording = await recallService.getRecording(botId);

    recallBot.transcript = {
      raw: JSON.stringify(transcript),
      formatted: transcript.words || [],
      speakers: transcript.speakers || [],
    };
    recallBot.recording = {
      videoUrl: recording.video_url,
      audioUrl: recording.audio_url,
      duration: recording.duration,
    };

    const transcriptText = this.formatTranscript(transcript);

    const analysis = await analyzeCandidateAnswers(
      transcriptText,
      recallBot.metadata?.jobDescription || "",
      recallBot.metadata?.questions || [],
    );

    const pdfBuffer = await generateInterviewPDF({
      candidateName: recallBot.candidateEmail,
      interviewDate: recallBot.createdAt,
      fileName: `${botId}_interview`,
      status: "scored",
      overall_communication_score: analysis.overallScore || analysis.overall_communication_score,
      language_quality: analysis.language_quality,
      communication_skills: analysis.communication_skills,
      speech_metrics: analysis.speech_metrics,
      coaching_feedback: analysis.coaching_feedback,
      summary: analysis.summary
    });

    const reportPath = `reports/${botId}_${Date.now()}.pdf`;
    const { data: uploadData, error } = await supabase.storage
      .from(bucketName)
      .upload(reportPath, pdfBuffer, { contentType: "application/pdf" });

    if (error) {
      console.error("Error uploading report:", error);
      throw new ApiError(500, "Failed to upload report: " + error.message);
    }

    const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(reportPath);

    recallBot.analysis = {
      score: analysis.overallScore || analysis.overall_communication_score,
      feedback: JSON.stringify(analysis),
      reportUrl: publicUrl,
    };
    recallBot.status = "completed";
    await recallBot.save();

    if (recallBot.interviewId) {
      await Interview.findByIdAndUpdate(recallBot.interviewId, {
        status: "completed",
        score: analysis.overallScore || analysis.overall_communication_score,
        reportUrl: publicUrl,
      });
    }

    return recallBot;
  }

  formatTranscript(transcript) {
    if (!transcript.words) return "";
    return transcript.words
      .map((word) => `[${word.speaker || "Unknown"}]: ${word.text}`)
      .join("\n");
  }

  async monitorAndConduct(botId, questions) {
    const maxAttempts = 120;
    let attempts = 0;

    const checkStatus = async () => {
      try {
        const status = await recallService.getBotStatus(botId);
        const currentStatus = status.status_changes?.[status.status_changes.length - 1]?.code;

        await RecallBot.findOneAndUpdate(
          { botId },
          { status: currentStatus, botData: status }
        );

        console.log(`[Bot ${botId}] Status: ${currentStatus}`);

        if (currentStatus === "in_call") {
          console.log(`[Bot ${botId}] Bot joined meeting - webpage is now conducting interview`);
        }

        if (currentStatus === "done") {
          console.log(`[Bot ${botId}] Interview completed, processing...`);
          await this.processCompletedInterview(botId);
          return;
        }

        if (currentStatus === "fatal") {
          console.error(`[Bot ${botId}] Fatal error occurred`);
          await RecallBot.findOneAndUpdate({ botId }, { status: "failed", error: "Fatal error" });
          return;
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(checkStatus, 30000);
        }
      } catch (error) {
        console.error(`[Bot ${botId}] Monitoring error:`, error.message);
      }
    };

    checkStatus();
  }
}

export default new InterviewBotService();
