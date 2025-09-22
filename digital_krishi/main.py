import os
import json
import asyncio
import tempfile
from pathlib import Path
from contextlib import asynccontextmanager
from difflib import get_close_matches

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Try importing whisper only if installed; continue gracefully if not.
try:
    import whisper
except Exception:
    whisper = None

# Core model loaders
from core.qa_chain import create_qa_chain
from core.image_model import DiseaseModel

# --- Configuration ---
FAQ_PATH = Path("data/kerala-agri-faq.json")
FAVORITE_PORT = int(os.environ.get("PORT", 8000))
FAV_HOST = "0.0.0.0"

# --- Global State ---
ml_models = {}
FAQ_LIST = []
FAQ_QUESTIONS = []

# --- Helper Functions & Classes ---
class Query(BaseModel):
    question: str

def _load_faq():
    """Load or reload the FAQ file."""
    global FAQ_LIST, FAQ_QUESTIONS
    FAQ_LIST = []
    FAQ_QUESTIONS = []
    try:
        if FAQ_PATH.exists():
            with FAQ_PATH.open("r", encoding="utf-8") as f:
                FAQ_LIST = json.load(f)
                FAQ_QUESTIONS = [q.get("question", "") for q in FAQ_LIST if q.get("question")]
            print(f"INFO: Loaded {len(FAQ_LIST)} FAQs from {FAQ_PATH}")
    except Exception as e:
        print(f"WARNING: could not load or parse FAQ JSON: {e}")

def _find_faq_match(question: str):
    """Find a close match in the FAQ list or return None."""
    matches = get_close_matches(question, FAQ_QUESTIONS, n=1, cutoff=0.8)
    if not matches:
        return None
    for faq in FAQ_LIST:
        if faq.get("question") == matches[0]:
            return faq
    return None

# --- Lifespan Events (Startup/Shutdown) ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load ML models on startup."""
    print("--- Server starting up ---")
    
    _load_faq()

    # Load RAG QA Chain
    try:
        ml_models["qa_chain"] = create_qa_chain()
    except Exception as e:
        ml_models["qa_chain"] = None
        print(f"ERROR: Failed to initialize QA Chain: {e}")

    # Load Disease Detection Model
    try:
        ml_models["disease_model"] = DiseaseModel()
    except Exception as e:
        ml_models["disease_model"] = None
        print(f"ERROR: Failed to initialize Disease Model: {e}")

    # Load Whisper Model
    try:
        if whisper:
            ml_models["whisper_model"] = whisper.load_model("base")
            print("INFO: Whisper model 'base' loaded successfully.")
        else:
            ml_models["whisper_model"] = None
            print("INFO: Whisper not installed, transcription endpoint will be disabled.")
    except Exception as e:
        ml_models["whisper_model"] = None
        print(f"ERROR: Failed to load Whisper model: {e}")

    print("--- Application startup complete. ---")
    yield
    
    print("--- Server shutting down ---")
    ml_models.clear()

# --- FastAPI App Initialization ---
app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- API Endpoints ---
@app.get("/api/health")
def health_check():
    """Health check endpoint to verify service is running."""
    return {
        "status": "ok",
        "models_loaded": {
            "qa_chain": ml_models.get("qa_chain") is not None,
            "disease_model": ml_models.get("disease_model") is not None,
            "whisper_model": ml_models.get("whisper_model") is not None,
        }
    }

@app.post("/api/ask")
async def ask_question(query: Query):
    """Answer a question, first checking FAQ, then falling back to the RAG model."""
    faq_match = _find_faq_match(query.question)
    if faq_match:
        return {
            "question": query.question,
            "answer": faq_match.get("answer", "No answer found in FAQ."),
            "sources": [{"source": faq_match.get("source", "FAQ"), "page": "N/A"}],
            "via": "faq"
        }

    qa_chain = ml_models.get("qa_chain")
    if not qa_chain:
        raise HTTPException(status_code=503, detail="RAG system is not available. Check server startup logs.")
    
    try:
        result = await asyncio.to_thread(qa_chain.invoke, {"query": query.question})
        return {
            "question": query.question,
            "answer": result.get("result", "No answer could be generated."),
            "sources": [
                {
                    "source": os.path.basename(doc.metadata.get('source', 'Unknown')),
                    "page": doc.metadata.get('page', 'N/A')
                } for doc in result.get("source_documents", [])
            ],
            "via": "rag"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"QA invocation failed: {e}")

@app.post("/api/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """Transcribe audio to text using Whisper."""
    whisper_model = ml_models.get("whisper_model")
    if not whisper_model:
        raise HTTPException(status_code=501, detail="Whisper is not installed or available.")

    with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        result = whisper_model.transcribe(tmp_path, fp16=False)
        return {"transcription": result["text"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {e}")
    finally:
        os.remove(tmp_path)

@app.post("/api/predict_image")
async def predict_image(file: UploadFile = File(...)):
    """Predict crop disease from an uploaded image."""
    disease_model = ml_models.get("disease_model")
    if not disease_model:
         raise HTTPException(status_code=503, detail="Disease detection model not available.")

    with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        prediction = disease_model.predict_image(tmp_path)
        return prediction
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")
    finally:
        os.remove(tmp_path)

# --- Static File Serving ---
static_path = Path("frontend/dist")
if static_path.exists():
    app.mount("/", StaticFiles(directory=static_path, html=True), name="static")
else:
    print("WARNING: Frontend build directory 'frontend/dist' not found.")
    @app.get("/")
    def root():
        return {"message": "Backend is running, but the frontend is not built or found."}

if __name__ == "__main__":
    import uvicorn
    print(f"Starting server at http://{FAV_HOST}:{FAVORITE_PORT}")
    uvicorn.run(app, host=FAV_HOST, port=FAVORITE_PORT)