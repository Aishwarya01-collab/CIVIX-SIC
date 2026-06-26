# Civix – Digital Grievance Redressal System

A smart complaint management platform that connects citizens with government officers and automatically prioritizes public issues using AI and Blockchain-like tracking.

## Features (Phase 1, 2 & 3)
- **Role-based Dashboards:** Dedicated panels for Citizens, Officers, and a Public transparency view with advanced charts.
- **AI Classification & Translation:** Automatic department prediction and English translations. (Mocked via Python Flask).
- **Voice & Multimedia:** Dictate complaints via microphone (Web Speech API) and upload image evidence (Multer).
- **Real-time Chat & History:** Persistent Socket.io discussion rooms between Citizens and assigned Officers.
- **SLA Timers & Escalation Workflow:** Visual timeline tracking (Green/Yellow/Red) enforcing 24h acknowledgement and 7-day resolution deadlines. A background node-cron job escalates overdue complaints to both the citizen and officer.
- **Real-time Notifications:** Socket.io powered Notification bell for both Citizens and Officers. Officers get instantly notified if a citizen marks a resolved issue as "Not Resolved".
- **Priority System:** Issue priority increases with community upvotes.
- **Simulated Blockchain:** Tamper-proof logging simulation using cryptographic hashing for status changes.

## Tech Stack
- **Frontend:** React + Vite + TailwindCSS + Recharts + i18next
- **Backend:** Node.js + Express + MongoDB + Socket.io + Multer
- **AI Service:** Python + Flask

## Project Setup & Running

This project consists of 3 separate services. You will need 3 terminal windows to run them concurrently.

### 1. MongoDB Setup
Ensure you have MongoDB running locally on `mongodb://127.0.0.1:27017` or update the connection string in `backend/config/db.js`.

### 2. Backend Service
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies (if not already installed):
   ```bash
   npm install
   ```
3. Start the server (runs on `http://localhost:5000`):
   ```bash
   node server.js
   ```

### 3. AI Service
1. Open a new terminal and navigate to the AI service folder:
   ```bash
   cd ai-service
   ```
2. Activate the virtual environment (Windows):
   ```bash
   .\venv\Scripts\activate
   ```
   *(On Mac/Linux, use `source venv/bin/activate`)*
3. Install dependencies:
   ```bash
   pip install flask flask-cors
   ```
4. Start the Flask server (runs on `http://localhost:8000`):
   ```bash
   python app.py
   ```

### 4. Frontend Service
1. Open a third terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development environment:
   ```bash
   npm run dev
   ```
4. Access the web app in your browser (usually `http://localhost:5173`).

## Usage Guide
1. **Register as a Citizen:** Create an account to report issues, upvote existing community problems, and chat with officers.
2. **Report Issue:** The AI service will mock-predict the responsible government department based on keywords in your complaint description (e.g. "road", "water", "electricity").
3. **Register as an Officer:** Create an account and specify your department. Your dashboard will show you issues assigned to or relevant to your department. You can update statuses which simulate a blockchain-ledger hash change.
4. **Public Dashboard:** View aggregate stats of all reported issues.

Enjoy testing the Future of Civic Governance!
