import express from "express";
import { googleAuthCallback, googleAuthUrl, getCurrentUser, logout, getGoogleDriveToken, refreshAccessToken } from "../controllers/auth.controllers.js";
import authMiddleware from "../middlewares/auth.middlewares.js";
import { authenticate } from "../middlewares/authenticate.js";

const router = express.Router();

router.get("/google", googleAuthUrl);
router.get("/google/callback", googleAuthCallback);
router.post("/refresh", refreshAccessToken); // New: Refresh token endpoint
router.get("/me", authenticate, getCurrentUser);
router.post("/logout", authenticate, logout);
router.get("/google-drive-token", authenticate, getGoogleDriveToken);

export default router;