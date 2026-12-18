import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";

// Converts ISO "2026-12-09" -> Curato's slotDate key format ("9_12_2026")
// Adjust padding if your Appointment.jsx uses zero-padded keys like "09_12_2026"
const isoToSlotDate = (isoDate) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day}_${month}_${year}`;
};

// Replicates your deterministic 30-min slot window (10:00 AM - 8:30 PM) on the server
const generateAvailableSlotsForDate = (isoDate, bookedSlots = []) => {
  const target = new Date(`${isoDate}T00:00:00+05:30`);
  const now = new Date();
  const isToday = target.toDateString() === now.toDateString();

  const slots = [];
  const start = new Date(target);
  start.setHours(10, 0, 0, 0);

  const end = new Date(target);
  end.setHours(21, 0, 0, 0);

  const cursor = new Date(start);
  while (cursor < end) {
    if (!isToday || cursor > now) {
      const formatted = cursor.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      if (!bookedSlots.includes(formatted)) {
        slots.push(formatted);
      }
    }
    cursor.setMinutes(cursor.getMinutes() + 30);
  }
  return slots;
};

// Tool 1: Search Doctors
export const searchDoctors = async ({ speciality, maxFee, nameQuery }) => {
  const filter = { available: true };

  if (speciality) {
    filter.speciality = { $regex: speciality, $options: "i" };
  }
  if (typeof maxFee === "number") {
    filter.fees = { $lte: maxFee };
  }
  if (nameQuery) {
    filter.name = { $regex: nameQuery, $options: "i" };
  }

  const doctors = await doctorModel
    .find(filter)
    .select("_id name speciality degree experience fees about image")
    .limit(5)
    .lean();

  if (!doctors.length) {
    return { found: false, message: "No available doctors matched those filters." };
  }

  return {
    found: true,
    doctors: doctors.map((d) => ({
      doctorId: d._id.toString(),
      name: d.name,
      speciality: d.speciality,
      experience: d.experience,
      fees: d.fees,
      about: d.about?.slice(0, 160), // Keep token usage tight
    })),
  };
};

// Tool 2: Get Real-Time Available Slots
export const getAvailableSlots = async ({ doctorId, isoDate }) => {
  const doctor = await doctorModel
    .findById(doctorId)
    .select("name available slots_booked fees")
    .lean();

  if (!doctor || !doctor.available) {
    return { error: "Doctor not found or currently unavailable." };
  }

  const slotDate = isoToSlotDate(isoDate);
  const bookedForDay = doctor.slots_booked?.[slotDate] || [];
  const availableSlots = generateAvailableSlotsForDate(isoDate, bookedForDay);

  return {
    doctorId,
    doctorName: doctor.name,
    isoDate,
    slotDate,
    availableSlots,
  };
};

// Tool 3: Validate & Build Booking Proposal (Read-Only, No DB Write!)
export const createBookingProposal = async ({ doctorId, isoDate, slotTime }) => {
  const doctor = await doctorModel
    .findById(doctorId)
    .select("_id name speciality fees image available slots_booked")
    .lean();

  if (!doctor || !doctor.available) {
    return { valid: false, reason: "Doctor is unavailable." };
  }

  const slotDate = isoToSlotDate(isoDate);
  const bookedForDay = doctor.slots_booked?.[slotDate] || [];

  if (bookedForDay.includes(slotTime)) {
    return { valid: false, reason: `Slot ${slotTime} is already booked.` };
  }

  return {
    valid: true,
    proposal: {
      docId: doctor._id.toString(),
      doctorName: doctor.name,
      speciality: doctor.speciality,
      fees: doctor.fees,
      image: doctor.image,
      slotDate,
      slotTime,
    },
  };
};

// Tool 4: Fetch Logged-in User's Appointments (userId injected from JWT)
export const getMyAppointments = async (userId) => {
  const appointments = await appointmentModel
    .find({ userId, cancelled: false })
    .sort({ date: -1 })
    .limit(5)
    .lean();

  return {
    count: appointments.length,
    appointments: appointments.map((a) => ({
      doctorName: a.docData?.name,
      speciality: a.docData?.speciality,
      slotDate: a.slotDate,
      slotTime: a.slotTime,
      payment: a.payment ? "Paid" : "Pending",
    })),
  };
};
