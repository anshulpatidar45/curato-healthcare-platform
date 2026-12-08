# Curato — Full-Stack Healthcare Appointment Platform

A production-ready **MERN Stack** web application for booking and managing doctor appointments, featuring dedicated interfaces and Role-Based Access Control (RBAC) for **Patients**, **Doctors**, and **Admins**.

## Live Deployments

- **Patient Portal (Frontend):** [https://curato-healthcare-platform.vercel.app/](https://curato-healthcare-platform.vercel.app/)
- **Admin & Doctor Dashboard:** [https://curato-healthcare-platform-h3eq.vercel.app/](https://curato-healthcare-platform-h3eq.vercel.app/)
- **Backend API (Render):** [https://curato-healthcare-platform.onrender.com/](https://curato-healthcare-platform.onrender.com/)

> **Note:** The backend is hosted on Render's free tier, which spins down after 15 minutes of inactivity. The initial API request may take 30–50 seconds to wake up the server.

---

## Key Features

### Patient Portal
- **Authentication & Profile Management:** Secure JWT-based registration, login, and profile updates with Cloudinary-hosted profile pictures.
- **Doctor Discovery:** Filter doctors by medical speciality and view detailed profiles, experience, fees, and availability.
- **Dynamic 7-Day Slot Scheduling:** Real-time 30-minute rolling time-slot generator that automatically filters out past and already-booked slots.
- **Appointment Management:** Book and cancel appointments with instant global state synchronization across the UI and database.
- **Online Payments:** Integrated **Razorpay** checkout flow for secure appointment fee processing.

### Admin & Doctor Panel
- **Role-Based Access Control (RBAC):** Separate protected login flows and dashboards for Admins and Doctors.
- **Admin Controls:** Add new doctor profiles (with `multipart/form-data` image uploads via Multer + Cloudinary), toggle doctor availability, view platform-wide metrics, and manage/cancel appointments.
- **Doctor Controls:** View assigned appointments, track earnings, mark appointments as completed, cancel bookings, and update profile/availability settings.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend & Admin UI** | React.js (Vite), Tailwind CSS, React Router, Axios, React Toastify |
| **Backend** | Node.js, Express.js, RESTful APIs |
| **Database** | MongoDB Atlas, Mongoose (with strict schema validation) |
| **Authentication** | JSON Web Tokens (JWT), bcrypt |
| **Third-Party Services** | Cloudinary (Media Storage), Multer (File Parsing), Razorpay (Payments) |
| **Deployment** | Vercel (Frontend & Admin), Render (Backend) |

---

## Project Structure

```text
curato-healthcare-platform/
├── frontend/          # Patient-facing React application
│   ├── src/
│   │   ├── components/
│   │   ├── context/   # Global AppContext (auth, doctors, backend URL)
│   │   └── pages/     # Home, Doctors, Appointment, MyAppointments, MyProfile
├── admin/             # Admin & Doctor management dashboard
│   ├── src/
│   │   ├── components/
│   │   ├── context/   # AdminContext & DoctorContext
│   │   └── pages/     # Admin & Doctor specific views
└── backend/           # Express REST API & MongoDB models
    ├── config/        # MongoDB & Cloudinary configuration
    ├── controllers/   # Business logic (admin, doctor, user)
    ├── middlewares/   # JWT auth guards & Multer file handling
    ├── models/        # Mongoose schemas (User, Doctor, Appointment)
    └── routes/        # Modular Express routers
```

---

## Core API Endpoints

| Route Prefix | Access | Description |
| :--- | :--- | :--- |
| `/api/user/*` | Public / Patient JWT | Register, login, profile CRUD, book/list/cancel appointments, Razorpay payment & verification |
| `/api/doctor/*` | Public / Doctor JWT | Fetch doctor list, doctor login, manage assigned appointments, toggle availability, profile updates |
| `/api/admin/*` | Admin JWT | Admin login, add doctors (with image upload), view all appointments, dashboard analytics, cancel bookings |

---

## Local Development Setup

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas account
- Cloudinary account
- Razorpay account (Test Mode keys)

### 1. Clone the Repository
```bash
git clone [https://github.com/anshulpatidar45/curato-healthcare-platform.git](https://github.com/anshulpatidar45/curato-healthcare-platform.git)
cd curato-healthcare-platform
```

### 2. Install Dependencies
Install packages inside all three directories:
```bash
cd backend && npm install
cd ../frontend && npm install
cd ../admin && npm install
```

### 3. Configure Environment Variables

Create a `.env` file in `backend/`:
```env
PORT=4000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key

CLOUDINARY_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_SECRET_KEY=your_cloudinary_secret_key

ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
CURRENCY=INR
```

Create a `.env` file in `frontend/`:
```env
VITE_BACKEND_URL=http://localhost:4000
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

Create a `.env` file in `admin/`:
```env
VITE_BACKEND_URL=http://localhost:4000
```

### 4. Run the Application
Start each service in a separate terminal:
```bash
# Terminal 1 — Backend
cd backend
npm run server

# Terminal 2 — Patient Frontend
cd frontend
npm run dev

# Terminal 3 — Admin & Doctor Panel
cd admin
npm run dev
```

---

## Author

**Anshul Patidar**  
GitHub: [@anshulpatidar45](https://github.com/anshulpatidar45)
