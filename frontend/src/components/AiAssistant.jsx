import { useContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";

const AiAssistant = () => {
  const { backendUrl, token, getDoctorsData } = useContext(AppContext);
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "model",
      text: "Hi! Tell me your symptoms, preferred speciality, budget, or time—I'll find available doctors and slots for you.",
    },
  ]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    if (!token) {
      toast.warn("Please log in to use the AI booking assistant.");
      return navigate("/login");
    }

    const userText = input.trim();
    const historyPayload = messages.map(({ role, text }) => ({ role, text }));

    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setInput("");
    setLoading(true);

    try {
      const { data } = await axios.post(
        `${backendUrl}/api/ai/chat`,
        { message: userText, history: historyPayload },
        { headers: { token } }
      );

      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: "model",
            text: data.reply,
            bookingProposal: data.bookingProposal || null,
          },
        ]);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Assistant is unavailable right now.");
    } finally {
      setLoading(false);
    }
  };

  // Executes your existing deterministic, atomic booking API
  const confirmBooking = async (proposal) => {
    setBookingLoading(true);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/user/book-appointment`,
        {
          docId: proposal.docId,
          slotDate: proposal.slotDate,
          slotTime: proposal.slotTime,
        },
        { headers: { token } }
      );

      if (data.success) {
        toast.success(data.message);
        getDoctorsData();
        setIsOpen(false);
        navigate("/my-appointments");
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-primary text-white px-5 py-3 rounded-full shadow-lg text-sm font-medium hover:opacity-90 transition"
        >
          AI Booking Assistant
        </button>
      ) : (
        <div className="w-80 sm:w-96 h-[500px] bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b bg-primary text-white rounded-t-xl">
            <span className="font-medium text-sm">Curato AI Assistant</span>
            <button onClick={() => setIsOpen(false)} className="text-xs opacity-80 hover:opacity-100">
              Close ✕
            </button>
          </div>

          {/* Message Feed */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm">
            {messages.map((msg, idx) => (
              <div key={idx} className={msg.role === "user" ? "text-right" : "text-left"}>
                <div
                  className={`inline-block px-3 py-2 rounded-lg max-w-[85%] whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-primary text-white"
                      : "bg-gray-100 text-zinc-800"
                  }`}
                >
                  {msg.text}
                </div>

                {/* Human-in-the-Loop Booking Proposal Card */}
                {msg.bookingProposal && (
                  <div className="mt-2 p-3 border border-indigo-200 rounded-lg bg-indigo-50/50 text-left">
                    <div className="flex items-center gap-3">
                      <img
                        src={msg.bookingProposal.image}
                        alt=""
                        className="w-12 h-12 rounded-full object-cover bg-white"
                      />
                      <div>
                        <p className="font-semibold text-zinc-800">{msg.bookingProposal.doctorName}</p>
                        <p className="text-xs text-zinc-600">{msg.bookingProposal.speciality}</p>
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-zinc-700 space-y-1">
                      <p><strong>Date:</strong> {msg.bookingProposal.slotDate.replaceAll("_", "/")}</p>
                      <p><strong>Time:</strong> {msg.bookingProposal.slotTime}</p>
                      <p><strong>Fee:</strong> ₹{msg.bookingProposal.fees}</p>
                    </div>
                    <button
                      disabled={bookingLoading}
                      onClick={() => confirmBooking(msg.bookingProposal)}
                      className="mt-3 w-full bg-primary text-white py-1.5 rounded-md text-xs font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      {bookingLoading ? "Booking..." : "Confirm Booking"}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && <p className="text-xs text-zinc-400">Checking doctors & live slots...</p>}
          </div>

          {/* Input */}
          <form onSubmit={sendMessage} className="p-2 border-t flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g., Skin specialist tomorrow under ₹600"
              className="flex-1 text-sm border rounded-lg px-3 py-1.5 outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-primary text-white px-3 py-1.5 rounded-lg text-sm disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default AiAssistant;
