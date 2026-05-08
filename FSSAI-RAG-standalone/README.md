# FSSAI Classifications RAG Bot

An investigative AI assistant designed to help users learn about and navigate the FSSAI Appendix A Food Category System. This project uses a Retrieval-Augmented Generation (RAG) approach powered by Llama 3.3 and Groq.

## 🚀 Quick Start

The easiest way to run the project is using the provided batch script:

1.  **Run the Launcher**:
    Double-click `run.bat` in the root directory.
    
    This will:
    *   Install necessary Python dependencies.
    *   Start the FastAPI backend on `http://localhost:8001`.
    *   Open the frontend `index.html` in your default browser.

## 🛠️ Manual Setup

If you prefer to run the components manually:

### 1. Backend Setup
Navigate to the `backend` folder and install dependencies:
```bash
pip install fastapi uvicorn openai sentence-transformers faiss-cpu numpy python-multipart
```

Start the backend server:
```bash
python main.py
```

### 2. Frontend Setup
Simply open `frontend/index.html` in any modern web browser. The frontend is built with Tailwind CSS and uses `marked.js` for markdown rendering.

## 📂 Project Structure

-   `backend/`: Contains the FastAPI server, RAG engine, and data files.
    -   `main.py`: The core API and RAG logic (Keyword-boosted retrieval).
    -   `FSSAIdataAI.txt`: The regulatory data source.
-   `frontend/`: The glassmorphism-inspired chat interface.
    -   `index.html`: The main UI.
-   `run.bat`: Automated launcher script.

## ⚙️ Configuration

-   **API Key**: The project currently uses a Groq API key hardcoded in `backend/main.py`.
-   **Model**: Powered by `llama-3.3-70b-versatile` via Groq for high-speed, accurate responses.
-   **RAG Engine**: Uses `SentenceTransformer` (all-MiniLM-L6-v2) and `FAISS` for semantic search, with a custom keyword-matching layer for category codes.

## 🎓 Learning about FSSAI
Once the app is running, you can ask questions like:
-   "What is Category 3.0?"
-   "Explain the rules for dairy products."
-   "Give me an introduction to food categories."
-   "What are the sub-categories of snacks?"
