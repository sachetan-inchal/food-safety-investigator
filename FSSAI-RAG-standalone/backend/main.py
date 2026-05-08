import os
import re
import numpy as np
import faiss
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from openai import OpenAI
import traceback
from dotenv import load_dotenv

# Load environment variables from the root .env.local file
root_env = os.path.join(os.path.dirname(__file__), "..", "..", ".env.local")
load_dotenv(root_env)

# --- CONFIGURATION ---
GROK_API_KEY = os.getenv("GROQ_API_KEY")
DATA_FILE = os.path.join(os.path.dirname(__file__), "FSSAIdataAI.txt")
MODEL_NAME = "all-MiniLM-L6-v2"
GROK_MODEL = "llama-3.3-70b-versatile"

# --- INITIALIZATION ---
app = FastAPI(title="Standalone FSSAI RAG Bot")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = OpenAI(
    api_key=GROK_API_KEY,
    base_url="https://api.groq.com/openai/v1",
)

# --- RAG ENGINE ---
class FSSAIRag:
    def __init__(self):
        print("Initializing RAG Engine...")
        self.model = SentenceTransformer(MODEL_NAME)
        self.chunks = []
        self.index = None
        self._build_index()

    def _build_index(self):
        if not os.path.exists(DATA_FILE):
            print(f"Error: {DATA_FILE} not found!")
            return

        with open(DATA_FILE, "r", encoding="utf-8") as f:
            text = f.read()

        # Split by category headers (e.g., 1.0, 1.1.1)
        # We look for lines starting with a number and a dot
        raw_chunks = re.split(r'\n(?=\d+\.\d+)', text)
        
        # Filter and clean chunks, keeping them larger to maintain context
        self.chunks = [c.strip() for c in raw_chunks if len(c.strip()) > 40]
        
        if not self.chunks:
            self.chunks = [p.strip() for p in text.split('\n\n') if len(p.strip()) > 40]

        print(f"Indexing {len(self.chunks)} chunks...")
        embeddings = self.model.encode(self.chunks)
        dimension = embeddings.shape[1]
        
        self.index = faiss.IndexFlatL2(dimension)
        self.index.add(np.array(embeddings).astype('float32'))
        print("RAG Index built successfully.")

    def query(self, text, k=8):
        if not self.index:
            return []
        
        # 1. Semantic Search
        query_vec = self.model.encode([text])
        distances, indices = self.index.search(np.array(query_vec).astype('float32'), k)
        semantic_chunks = [self.chunks[i] for i in indices[0] if i != -1]
        
        # 2. Keyword Boost (for category codes like 3.0, 1.1.1)
        # We look for anything that looks like a category number
        codes = re.findall(r'\d+\.\d+(?:\.\d+)*', text)
        keyword_chunks = []
        if codes:
            for chunk in self.chunks:
                for code in codes:
                    # Check if the code is at the start or prominently in the chunk
                    if chunk.startswith(code) or f" {code} " in chunk:
                        keyword_chunks.append(chunk)
                        break
        
        # 3. Combine and Prioritize Keywords
        combined = keyword_chunks + semantic_chunks
        
        # Deduplicate while preserving order
        unique_chunks = []
        seen = set()
        for c in combined:
            if c not in seen:
                unique_chunks.append(c)
                seen.add(c)
        
        return unique_chunks[:k]

rag = FSSAIRag()

# --- API ENDPOINTS ---
class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []

@app.get("/")
def health():
    return {"status": "online", "chunks_indexed": len(rag.chunks)}


@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        # 1. Retrieve Context
        print(f"Querying: {request.message}")
        context_chunks = rag.query(request.message)
        context_str = "\n\n---\n\n".join(context_chunks)

        # 2. Prepare Prompt
        system_prompt = f"""You are the FSSAI Regulatory Intelligence Assistant, a professional investigator specializing in Indian food safety standards.
Your goal is to help users learn about and navigate the FSSAI Appendix A Food Category System.

### RESPONSE STRUCTURE:
1.  **Bold Title**: Always start with a relevant bold title (e.g., **Introduction to Food Categories** or **Analysis of Category [X.X]**).
2.  **Contextual Overview**: Provide a brief, professional explanation of the topic.
3.  **Detailed Classification**: Use bullet points and bold category codes to list regulations and descriptions.
4.  **Investigative Insights**: Proactively mention related categories or sub-categories to provide a complete picture.

### STYLE GUIDELINES:
- **Natural Flow**: Answer directly and expertly. Do NOT use phrases like "According to the excerpts" or "The context mentions".
- **Markdown Support**: Use **bolding** and headers to make the information highly structured and readable.
- **Investigative Persona**: Maintain a helpful, authoritative, and analytical tone.

### FSSAI APPENDIX A CONTEXT:
{context_str}
"""

        messages = [{"role": "system", "content": system_prompt}]
        for msg in request.history:
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": request.message})

        # 3. Call Grok
        print(f"Calling Grok API (Model: {GROK_MODEL})...")
        try:
            completion = client.chat.completions.create(
                model=GROK_MODEL,
                messages=messages,
                temperature=0.3
            )
            answer = completion.choices[0].message.content
            return {
                "answer": answer,
                "sources": context_chunks
            }
        except Exception as api_err:
            print(f"API Error with {GROK_MODEL}: {api_err}")
            return {
                "answer": f"API Error: {str(api_err)}",
                "sources": context_chunks
            }

    except Exception as e:
        print("CRITICAL ERROR IN /CHAT:")
        traceback.print_exc()
        return {"answer": f"Backend Error: {str(e)}", "sources": []}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
