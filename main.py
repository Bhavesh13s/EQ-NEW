import os
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pypdf import PdfReader
import google.generativeai as genai
from pydantic import BaseModel
import json

# --- CONFIGURATION ---
# Replace with your actual key from Google AI Studio
GOOGLE_API_KEY = "AIzaSyC9EN83nDaTK8DWs3klfWgUc-lK8o6u3fE" 

genai.configure(api_key=GOOGLE_API_KEY)
model = genai.GenerativeModel('gemini-1.5-flash')

app = FastAPI()

# Allow your HTML frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace * with your specific URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- DATA MODELS ---
class QuizResponse(BaseModel):
    summary: str
    quiz: list

# --- HELPER FUNCTIONS ---
def extract_text_from_pdf(file_path):
    reader = PdfReader(file_path)
    text = ""
    for page in reader.pages:
        text += page.extract_text()
    return text

# --- API ENDPOINTS ---

@app.get("/")
def home():
    return {"status": "EduQuiz AI Brain is Active"}

@app.post("/generate-quiz")
async def generate_quiz(file: UploadFile = File(...)):
    # 1. Save the uploaded file temporarily
    temp_filename = f"temp_{file.filename}"
    with open(temp_filename, "wb") as buffer:
        buffer.write(await file.read())

    try:
        # 2. Extract Text
        pdf_text = extract_text_from_pdf(temp_filename)
        
        # 3. Construct the AI Prompt
        # We ask Gemini to return strictly JSON data
        prompt = f"""
        You are an expert engineering tutor. Analyze the following text from a textbook/notes:
        
        {pdf_text[:10000]}  # Limit text to first 10k chars for speed
        
        Task:
        1. Write a concise 3-sentence summary of the key concepts.
        2. Create 3 multiple-choice quiz questions based on the text.
        
        Output Format (JSON ONLY):
        {{
            "summary": "The summary string...",
            "questions": [
                {{
                    "id": 1,
                    "question": "The question text?",
                    "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
                    "correct_answer": "B) Option 2"
                }}
            ]
        }}
        """

        # 4. Call Gemini AI
        response = model.generate_content(prompt, generation_config={"response_mime_type": "application/json"})
        
        # 5. Parse and Return
        data = json.loads(response.text)
        return data

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Cleanup
        if os.path.exists(temp_filename):
            os.remove(temp_filename)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)