import { scoreInterview } from './src/services/interviewScoring.services.js';

const testTranscript = `
Interviewer: Tell me about yourself.
Candidate: Um, well, I'm a software developer with, uh, about 5 years of experience. I've worked on, you know, various projects and, um, I really enjoy coding.
Interviewer: What are your strengths?
Candidate: I think, um, my main strength is, uh, problem solving. I'm good at, you know, finding solutions and, um, working with teams.
`;

console.log('🧪 Testing LLM Response for Fluency Metrics...\n');

scoreInterview(testTranscript)
  .then(result => {
    console.log('\n✅ LLM Response Received\n');
    console.log('📊 Full language_quality object:');
    console.log(JSON.stringify(result.language_quality, null, 2));
    console.log('\n🔍 Specific Fields:');
    console.log('repetition_control:', result.language_quality?.repetition_control);
    console.log('sentence_completion:', result.language_quality?.sentence_completion);
    console.log('fluency_score:', result.language_quality?.fluency_score);
    
    if (result.language_quality?.repetition_control !== undefined && 
        result.language_quality?.sentence_completion !== undefined) {
      console.log('\n✅ SUCCESS: Both fields are present!');
    } else {
      console.log('\n❌ FAILURE: Fields are missing from LLM response!');
      console.log('This means the LLM is NOT following the prompt correctly.');
    }
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  });
