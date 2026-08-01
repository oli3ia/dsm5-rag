# DSM-5 RAG Assistant

A mobile AI assistant that lets you query the DSM-5 (Diagnostic and Statistical Manual of Mental Disorders, Fifth Edition) using natural language. Ask about diagnostic criteria, disorder classifications, specifiers, differential diagnoses, and more — and get answers grounded directly in the DSM-5 text, with page citations.

---

## How It Works

This app uses a technique called **Retrieval-Augmented Generation (RAG)**:

1. **Ingestion** — The DSM-5 PDF is split into small text chunks and converted into numerical representations (embeddings) using the `nomic-embed-text` model. These embeddings are stored in a local vector database (ChromaDB).

2. **Retrieval** — When you ask a question, the app searches ChromaDB for the most relevant DSM-5 passages by comparing the meaning of your question against all stored chunks.

3. **Generation** — The retrieved passages are passed to a local Llama language model (via Ollama), which reads them and generates a precise, clinically-grounded answer. The model is instructed to answer only from what the DSM-5 actually says — no hallucination, no speculation.

4. **Mobile UI** — A React Native (Expo) chat interface on your phone sends your question to the backend API and displays the answer alongside the source page numbers.

```
iPhone (Expo Go)
      │
      │ HTTP POST /chat
      ▼
FastAPI Backend (Python)
      │
      ├── ChromaDB ◄── nomic-embed-text (Ollama)
      │     └── retrieves top 6 relevant DSM-5 chunks
      │
      └── Llama 3.2 (Ollama)
            └── generates answer from retrieved chunks
```

Everything runs **locally on your Mac** — no data is sent to the cloud.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile frontend | React Native + Expo (TypeScript) |
| Backend API | Python + FastAPI |
| RAG framework | LangChain |
| Vector database | ChromaDB (local) |
| LLM | Llama 3.2 via Ollama |
| Embeddings | nomic-embed-text via Ollama |

---

## Project Structure

```
pdf_rag/
├── backend/
│   ├── main.py          # FastAPI server — exposes /chat and /health endpoints
│   ├── ingest.py        # One-time script to embed and store the DSM-5 PDF
│   ├── rag.py           # LangChain retrieval chain logic
│   ├── requirements.txt
│   ├── .env.example     # Configuration template
│   └── chroma_db/       # Generated — local vector database (created after ingestion)
└── mobile/
    └── App.tsx          # Full chat UI — dark themed, shows answers + source citations
```

---

## Setup & Installation

### Prerequisites

- macOS with [Homebrew](https://brew.sh)
- Python 3.12 (`brew install python@3.12`)
- Node.js (`brew install node`)
- [Ollama](https://ollama.com) installed and running
- [Expo Go](https://expo.dev/go) app on your iPhone

---

### 1. Pull the AI models

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

This downloads ~2–4 GB. Make sure Ollama is running in the background.

---

### 2. Set up the Python backend

```bash
cd backend
cp .env.example .env
/opt/homebrew/bin/python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

---

### 3. Ingest the DSM-5 PDF

Place your `dsm5.pdf` file inside the `backend/` folder, then run:

```bash
python ingest.py dsm5.pdf
```

This processes the entire PDF — splitting, embedding, and storing every chunk in ChromaDB. It runs once and takes 10–30 minutes depending on the size of the PDF. You only need to do this once.

---

### 4. Start the API server

```bash
uvicorn main:app --reload --port 8000
```

Verify it's running by visiting `http://localhost:8000/health` — you should see `{"status":"ok"}`.

---

### 5. Configure and run the mobile app

Find your Mac's local IP address:

```bash
ipconfig getifaddr en0
```

Open `mobile/App.tsx` and update this line with your IP:

```ts
const API_BASE = "http://YOUR_LOCAL_IP:8000";
```

Then start Expo:

```bash
cd mobile
npx expo start
```

A QR code will appear in your terminal. Make sure your iPhone is on the **same WiFi network** as your Mac, then scan the QR code with your camera — it will open the app in Expo Go.

---

## Usage Examples

Once the app is running, try asking:

- *"What are the diagnostic criteria for Major Depressive Disorder?"*
- *"How does the DSM-5 differentiate Bipolar I from Bipolar II?"*
- *"What specifiers are available for PTSD?"*
- *"What is the minimum duration for a manic episode?"*
- *"How does the DSM-5 classify autism spectrum disorder?"*

Each answer includes the source page numbers from the DSM-5 so you can verify the reference.

---

## Configuration

All settings are in `backend/.env`:

| Variable | Default | Description |
|---|---|---|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server address |
| `OLLAMA_LLM_MODEL` | `llama3.2` | Model used for generating answers |
| `OLLAMA_EMBED_MODEL` | `nomic-embed-text` | Model used for embeddings |
| `CHROMA_PERSIST_DIR` | `./chroma_db` | Where ChromaDB stores its data |
| `PDF_PATH` | `./dsm5.pdf` | Default PDF path for ingestion |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/chat` | Ask a question, returns answer + sources |
| `POST` | `/chat/stream` | Streaming version of /chat |

### Example request

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the criteria for ADHD in adults?"}'
```

---

## Notes

- The DSM-5 PDF is not included in this repository due to copyright. You must supply your own copy.
- All processing happens locally — no internet connection is required after initial model downloads.
- Ingestion only needs to be run once. The ChromaDB database persists between server restarts.
