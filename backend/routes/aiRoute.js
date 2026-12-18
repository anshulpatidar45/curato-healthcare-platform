import express from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import authUser from "../middlewares/authUser.js";
import { handleAgentChat } from "../controllers/aiController.js";

const aiRouter = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour window
  limit: 20,                // 20 requests per user per hour
  keyGenerator: (req) =>
    req.body?.userId || req.userId || ipKeyGenerator(req.ip),
  message: {
    success: false,
    message: "Hourly AI assistant limit reached. You can still book manually.",
  },
});

aiRouter.post("/chat", authUser, aiLimiter, handleAgentChat);

export default aiRouter;
