
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from dotenv import load_dotenv
from sarvamai import SarvamAI

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

# Sarvam API client
sarvam_api_key = os.getenv("SARVAM_API_KEY")

if not sarvam_api_key:
    raise ValueError("SARVAM_API_KEY missing in backend/.env")

sarvam_client = SarvamAI(
    api_subscription_key=sarvam_api_key
)

# FastAPI application
app = FastAPI(
    title="BhashaConnect AI",
    description="Multilingual AI Voice Translation Application",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://bhasha-connect-ai.vercel.app",
        "https://bhashaconnect-ai-app.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request models
class TranslationRequest(BaseModel):
    text: str
    source_language: str
    target_language: str


class TTSRequest(BaseModel):
    text: str
    target_language: str


# Supported languages
LANGUAGES = {
    "or": "Odia",
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil"
}

LANGUAGE_CODES = {
    "or": "od-IN",
    "en": "en-IN",
    "hi": "hi-IN",
    "te": "te-IN",
    "ta": "ta-IN"
}


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to BhashaConnect AI!",
        "status": "Backend is running"
    }


# Health endpoint
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "BhashaConnect AI"
    }


# Languages endpoint
@app.get("/languages")
def get_languages():
    return {
        "languages": [
            {"name": name, "code": code}
            for code, name in LANGUAGES.items()
        ]
    }


# Sarvam Translation endpoint
@app.post("/translate")
def translate_text(request: TranslationRequest):

    if not request.text.strip():
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty"
        )

    if len(request.text) > 1000:
        raise HTTPException(
            status_code=400,
            detail="Text must be 1000 characters or less"
        )

    source = LANGUAGE_CODES.get(request.source_language)
    target = LANGUAGE_CODES.get(request.target_language)

    if not source or not target:
        raise HTTPException(
            status_code=400,
            detail="Unsupported language"
        )

    if source == target:
        return {
            "original_text": request.text,
            "source_language": request.source_language,
            "target_language": request.target_language,
            "translated_text": request.text
        }

    try:
        response = sarvam_client.text.translate(
            input=request.text,
            source_language_code=source,
            target_language_code=target,
            model="mayura:v1",
            mode="modern-colloquial",
            output_script="fully-native"
        )

        if not response.translated_text:
            raise HTTPException(
                status_code=502,
                detail="Empty translation response"
            )

        return {
            "original_text": request.text,
            "source_language": request.source_language,
            "target_language": request.target_language,
            "translated_text": response.translated_text.strip()
        }

    except HTTPException:
        raise

    except Exception as error:
        print("SARVAM TRANSLATION ERROR:", repr(error), flush=True)
        raise HTTPException(
            status_code=502,
            detail="Translation service failed"
        )


# Sarvam Text-to-Speech endpoint
@app.post("/tts")
def text_to_speech(request: TTSRequest):

    if not request.text.strip():
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty"
        )

    if len(request.text) > 2500:
        raise HTTPException(
            status_code=400,
            detail="Text must be 2500 characters or less"
        )

    target_language = LANGUAGE_CODES.get(
        request.target_language
    )

    if not target_language:
        raise HTTPException(
            status_code=400,
            detail="Unsupported language"
        )

    try:
        response = sarvam_client.text_to_speech.convert(
            text=request.text,
            language_code=target_language,
            model="bulbul:v3",
            speaker="shubh"
        )

        if not response.audios:
            raise HTTPException(
                status_code=502,
                detail="No audio returned by Sarvam"
            )

        return {
            "status": "success",
            "audio": response.audios[0],
            "language": target_language
        }

    except HTTPException:
        raise

    except Exception as error:
        print("SARVAM TTS ERROR:", repr(error), flush=True)
        raise HTTPException(
            status_code=502,
            detail="Speech generation failed"
        )
