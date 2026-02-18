import React, { useState } from 'react';
import axios from 'axios';

const InterviewScheduler = () => {
  const [formData, setFormData] = useState({
    meetingUrl: '',
    candidateEmail: '',
    jobDescription: '',
    questions: [''],
    scheduledTime: ''
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/v1/interview-scheduler/schedule`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setResult(response.data);
      alert('Interview scheduled successfully!');
    } catch (error) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => {
    setFormData({ ...formData, questions: [...formData.questions, ''] });
  };

  const updateQuestion = (index, value) => {
    const newQuestions = [...formData.questions];
    newQuestions[index] = value;
    setFormData({ ...formData, questions: newQuestions });
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-6">Schedule AI Interview</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Google Meet URL</label>
          <input
            type="url"
            required
            className="w-full px-3 py-2 border rounded-lg"
            placeholder="https://meet.google.com/xxx-yyyy-zzz"
            value={formData.meetingUrl}
            onChange={(e) => setFormData({ ...formData, meetingUrl: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Candidate Email</label>
          <input
            type="email"
            required
            className="w-full px-3 py-2 border rounded-lg"
            placeholder="candidate@example.com"
            value={formData.candidateEmail}
            onChange={(e) => setFormData({ ...formData, candidateEmail: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Job Description</label>
          <textarea
            required
            rows={3}
            className="w-full px-3 py-2 border rounded-lg"
            placeholder="Senior Software Engineer..."
            value={formData.jobDescription}
            onChange={(e) => setFormData({ ...formData, jobDescription: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Interview Questions</label>
          {formData.questions.map((q, i) => (
            <input
              key={i}
              type="text"
              className="w-full px-3 py-2 border rounded-lg mb-2"
              placeholder={`Question ${i + 1}`}
              value={q}
              onChange={(e) => updateQuestion(i, e.target.value)}
            />
          ))}
          <button
            type="button"
            onClick={addQuestion}
            className="text-blue-600 text-sm"
          >
            + Add Question
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Scheduled Time (Optional)</label>
          <input
            type="datetime-local"
            className="w-full px-3 py-2 border rounded-lg"
            value={formData.scheduledTime}
            onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Scheduling...' : 'Schedule Interview'}
        </button>
      </form>

      {result && (
        <div className="mt-6 p-4 bg-green-50 rounded-lg">
          <h3 className="font-semibold text-green-800">Interview Scheduled!</h3>
          <p className="text-sm text-green-700 mt-2">
            Bot ID: {result.data.bot.botId}
          </p>
          <p className="text-sm text-green-700">
            Status: {result.data.bot.status}
          </p>
        </div>
      )}
    </div>
  );
};

export default InterviewScheduler;
