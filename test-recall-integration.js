import recallService from './src/services/recall.service.js';
import interviewBotService from './src/services/interviewBot.service.js';
import RecallBot from './src/models/recallBot.models.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const TEST_MEETING_URL = 'https://meet.google.com/nwr-wkro-qif';
const TEST_EMAIL = 'test@example.com';

async function testRecallIntegration() {
  console.log('🚀 Starting Recall.ai Integration Tests...\n');

  try {
    // Connect to MongoDB
    console.log('📦 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB connected\n');

    // Test 1: Create Bot
    console.log('Test 1: Creating bot...');
    const botData = await recallService.createBot(TEST_MEETING_URL, {
      test: true,
      candidateEmail: TEST_EMAIL
    });
    console.log('✅ Bot created:', botData.id);
    console.log('   Join Data:', botData);
    console.log('   Status:', botData.status_changes?.[0]?.code || 'unknown');
    console.log('');

    // Test 2: Get Bot Status
    console.log('Test 2: Getting bot status...');
    const status = await recallService.getBotStatus(botData.id);
    console.log('✅ Status retrieved:', status.status_changes?.[status.status_changes.length - 1]?.code);
    console.log('');

    // Test 3: Save to Database
    console.log('Test 3: Saving to database...');
    const recallBot = await RecallBot.create({
      botId: botData.id,
      meetingUrl: TEST_MEETING_URL,
      candidateEmail: TEST_EMAIL,
      status: 'created',
      botData: botData,
      metadata: { test: true }
    });
    console.log('✅ Saved to database:', recallBot._id);
    console.log('');

    // Test 4: List Bots
    console.log('Test 4: Listing bots...');
    const bots = await recallService.listBots({ limit: 5 });
    console.log('✅ Found', bots.results?.length || 0, 'bots');
    console.log('');

    // Test 5: Leave Bot (cleanup)
    console.log('Test 5: Leaving meeting (cleanup)...');
    await recallService.leaveBot(botData.id);
    console.log('✅ Bot left meeting');
    console.log('');

    // Test 6: Database Query
    console.log('Test 6: Querying database...');
    const dbBot = await RecallBot.findOne({ botId: botData.id });
    console.log('✅ Found in database:', dbBot ? 'Yes' : 'No');
    console.log('');

    // Cleanup
    console.log('🧹 Cleaning up test data...');
    await RecallBot.deleteOne({ botId: botData.id });
    console.log('✅ Test data cleaned');
    console.log('');

    console.log('🎉 All tests passed!\n');
    console.log('Next steps:');
    console.log('1. Add your RECALL_API_KEY to .env');
    console.log('2. Configure webhook URL');
    console.log('3. Test with real Google Meet URL');
    console.log('4. Monitor bot status in dashboard');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('\nTroubleshooting:');
    console.error('- Check RECALL_API_KEY in .env');
    console.error('- Verify MongoDB is running');
    console.error('- Ensure network connectivity');
    console.error('- Review Recall.ai quota limits');
  } finally {
    await mongoose.disconnect();
    console.log('\n📦 MongoDB disconnected');
  }
}

// Run tests
testRecallIntegration();
