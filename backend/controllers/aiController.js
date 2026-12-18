import { GoogleGenAI } from "@google/genai";
import { curatoToolDeclarations } from "../services/toolDeclarations.js";
import {
  searchDoctors,
  getAvailableSlots,
  createBookingProposal,
  getMyAppointments,
} from "../services/aiTools.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const MAX_ITERATIONS = 5;

const buildSystemInstruction = () => {
  const nowIST = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "full",
    timeStyle: "short",
  });

  return `You are Curato's appointment scheduling assistant.
Current date & time (IST): ${nowIST}.

Strict Rules:
1. Map patient symptoms to the closest valid speciality in Curato (General physician, Gynecologist, Dermatologist, Pediatricians, Neurologist, Gastroenterologist) and ALWAYS call search_doctors before recommending anyone.
2. NEVER invent doctor names, fees, or time slots. Always verify slots with get_available_slots.
3. To propose a booking, call create_booking_proposal so the UI renders a confirmation card. Never claim a booking is already confirmed—tell the user to click "Confirm Booking".
4. Do not diagnose medical conditions or prescribe medicine. For severe symptoms (chest pain, breathing trouble, fainting), advise immediate emergency care.
5. Keep responses concise and scannable.`;
};

export const handleAgentChat = async (req, res) => {
  try {
    // Adjust if your authUser middleware sets req.userId instead of req.body.userId
    const userId = req.body.userId || req.userId;
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string" || message.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Message must be between 1 and 500 characters.",
      });
    }

    // Sliding window: keep only the last 8 turns to bound token cost
    const contents = [
      ...history.slice(-8).map((turn) => ({
        role: turn.role === "user" ? "user" : "model",
        parts: [{ text: turn.text }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];

    let bookingProposal = null;
    let finalReply = "";

    for (let step = 0; step < MAX_ITERATIONS; step++) {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(),
          temperature: 0.2, // Low temperature keeps tool arguments deterministic
          maxOutputTokens: 512,
          tools: [{ functionDeclarations: curatoToolDeclarations }],
        },
      });

      const functionCalls = response.functionCalls;

      // Base case: Model has enough info and returned a final natural language answer
      if (!functionCalls || functionCalls.length === 0) {
        finalReply = response.text || "I could not process that request. Please try again.";
        break;
      }

      // Append the model's tool-call turn to conversation state
      contents.push(response.candidates[0].content);

      // Execute all requested tools (supports parallel function calling)
      const functionResponseParts = await Promise.all(
        functionCalls.map(async (call) => {
          let result;
          try {
            switch (call.name) {
              case "search_doctors":
                result = await searchDoctors(call.args || {});
                break;
              case "get_available_slots":
                result = await getAvailableSlots(call.args || {});
                break;
              case "create_booking_proposal":
                result = await createBookingProposal(call.args || {});
                if (result.valid) {
                  bookingProposal = result.proposal;
                }
                break;
              case "get_my_appointments":
                result = await getMyAppointments(userId);
                break;
              default:
                result = { error: `Unknown tool: ${call.name}` };
            }
          } catch (toolErr) {
            result = { error: `Tool execution failed: ${toolErr.message}` };
          }

          return {
            functionResponse: {
              name: call.name,
              response: { output: result },
            },
          };
        })
      );

      // Feed tool execution outputs back into the model for the next turn
      contents.push({
        role: "user",
        parts: functionResponseParts,
      });
    }

    if (!finalReply) {
      finalReply =
        "That request took too many steps to resolve. Please try specifying a speciality or date directly.";
    }

    return res.json({
      success: true,
      reply: finalReply,
      bookingProposal,
    });
  } catch (error) {
    console.error("AI Agent Error:", error);
    // Graceful degradation on 429 quota limits or provider timeouts
    return res.status(503).json({
      success: false,
      message: "AI assistant is temporarily busy. Please use the Doctors page to book directly.",
    });
  }
};
