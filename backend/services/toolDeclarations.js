import { Type } from "@google/genai";

export const curatoToolDeclarations = [
  {
    name: "search_doctors",
    description:
      "Search available doctors in Curato by medical speciality, maximum consultation fee, or doctor name.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        speciality: {
          type: Type.STRING,
          description:
            "Medical speciality such as 'General physician', 'Gynecologist', 'Dermatologist', 'Pediatricians', 'Neurologist', or 'Gastroenterologist'.",
        },
        maxFee: {
          type: Type.NUMBER,
          description: "Maximum consultation fee in INR.",
        },
        nameQuery: {
          type: Type.STRING,
          description: "Partial or full doctor name.",
        },
      },
    },
  },
  {
    name: "get_available_slots",
    description:
      "Fetch real-time unbooked 30-minute appointment slots for a specific doctor on a given date.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        doctorId: {
          type: Type.STRING,
          description: "The exact MongoDB doctorId returned by search_doctors.",
        },
        isoDate: {
          type: Type.STRING,
          description: "Date in strict YYYY-MM-DD format (e.g., 2026-12-09).",
        },
      },
      required: ["doctorId", "isoDate"],
    },
  },
  {
    name: "create_booking_proposal",
    description:
      "Validate a chosen doctor, date, and time slot to generate a Booking Confirmation Card for the user. Only call this AFTER checking get_available_slots and when the user has expressed intent to book.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        doctorId: {
          type: Type.STRING,
          description: "Exact doctorId from search_doctors.",
        },
        isoDate: {
          type: Type.STRING,
          description: "Date in strict YYYY-MM-DD format.",
        },
        slotTime: {
          type: Type.STRING,
          description: "Exact slot time string returned by get_available_slots (e.g., '06:30 PM').",
        },
      },
      required: ["doctorId", "isoDate", "slotTime"],
    },
  },
  {
    name: "get_my_appointments",
    description:
      "Fetch the authenticated user's active upcoming appointments. Takes no arguments.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
];
