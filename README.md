# Personal AI Expense Tracker

This project uses Google's `gemini-3.1-flash-lite-preview` model to automatically analyze receipts and bank statements, extract transaction data, and present an interactive financial dashboard.

## Architecture

* **Frontend:** React + TypeScript + Vite + Tailwind CSS + Recharts
* **Backend:** FastAPI (Python) + SQLite + SQLAlchemy
* **AI:** Google Generative AI (`gemini-3.1-flash-lite-preview`)

## Prerequisites

1. Python 3.9+
2. Node.js 18+
3. A Google AI API Key

## Setup & Run Instructions

### 1. Start the Backend API

Open a terminal in the `backend` folder:
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```
*The backend will run on `http://localhost:8000`*

### 2. Start the Frontend UI

Open a new terminal in the `frontend` folder:
```bash
cd frontend
npm install
npm run dev
```
*The frontend will run on `http://localhost:5173`*

### 3. Usage

1. Open the frontend URL in your browser.
2. Enter your Gemini API Key in the UI header.
3. Drag and drop a receipt image.
4. The AI will parse it and the dashboard will update automatically!
