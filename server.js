import app from "./src/app.js";
import { connectDB } from "./src/config/db.js";
import { config } from "./src/config/config.js";
// import { startNgrokTunnel } from "./src/utils/ngrokTunnel.js";

const HOST = '127.0.0.1'
const PORT = config.PORT;
const MONGO_URI = config.MONGO_URI;

// Start server immediately
app.listen(PORT, async () => {
  console.log(`Server is running on ${config.BACKEND_URL}`);
  
  // Ngrok tunnel disabled - uncomment below to enable
  // if (process.env.BOT_WEBPAGE_PORT) {
  //   try {
  //     const ngrokUrl = await startNgrokTunnel(process.env.BOT_WEBPAGE_PORT);
  //     console.log(`🌐 Ngrok tunnel: ${ngrokUrl}`);
  //     console.log(`📝 Update BOT_WEBPAGE_URL in .env to: ${ngrokUrl}/interview-bot.html`);
  //   } catch (error) {
  //     console.error('Failed to start ngrok tunnel:', error.message);
  //   }
  // }
});

// Connect to database separately
connectDB(MONGO_URI).then(() => {
  console.log("Database connected successfully");
}).catch((error) => {
  console.error("Failed to connect to the database:", error);
});