import os
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db import get_db
from expeditions import services as expeditions_services

router = APIRouter(prefix="/ai", tags=["AI"])


class AiStatusResponse(BaseModel):
    available: bool


class AskRequest(BaseModel):
    expedition_id: int
    question: str
    locale: str = "pt-BR"


class AskResponse(BaseModel):
    answer: str
    expedition_id: int
    model: str


def _get_gemini_api_key() -> str:
    return os.environ.get("GEMINI_API_KEY", "").strip()


def _build_expedition_context(expedition) -> str:
    parts = [
        f"Expedition Name: {expedition.name}",
        f"Period: {expedition.start_date} to {expedition.end_date}",
        f"Description: {expedition.description}",
    ]
    if getattr(expedition, "crew_size", None):
        parts.append(f"Recorded Crew Size: {expedition.crew_size}")

    if getattr(expedition, "start", None):
        parts.append(
            f"Departure: {expedition.start.location} ({expedition.start.data}) - {expedition.start.description}"
        )
    for wp in getattr(expedition, "stops", []) or []:
        parts.append(f"Waypoint: {wp.location} ({wp.data}) - {wp.description}")
    if getattr(expedition, "end", None):
        parts.append(
            f"Destination: {expedition.end.location} ({expedition.end.data}) - {expedition.end.description}"
        )

    for vessel in getattr(expedition, "vessels", []) or []:
        vclass = getattr(vessel, "vessel_class", None)
        class_name = vclass.name if vclass else "Unknown Class"
        parts.append(f"Vessel: {vessel.name} ({class_name})")

    for link in getattr(expedition, "character_links", []) or []:
        char = getattr(link, "character", None)
        if char:
            parts.append(f"Crew Member: {char.name} — Role: {link.role} ({char.title})")

    if getattr(expedition, "primary_source_quote", None):
        ref = getattr(expedition, "primary_source_ref", None) or "Historical archive"
        parts.append(f"Primary Source ({ref}): \"{expedition.primary_source_quote}\"")

    return "\n".join(parts)


@router.get("/status", response_model=AiStatusResponse)
def get_ai_status():
    """Report whether the contextual Gemini assistant is configured."""
    return AiStatusResponse(available=bool(_get_gemini_api_key()))


@router.post("/ask", response_model=AskResponse)
def ask_history_assistant(payload: AskRequest, db: Session = Depends(get_db)):
    """Answer a student/teacher question grounded strictly in the selected expedition's data."""
    api_key = _get_gemini_api_key()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Contextual AI assistant is not configured (GEMINI_API_KEY missing).",
        )

    question = payload.question.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty.",
        )

    expedition = expeditions_services.get_expedition(db, payload.expedition_id)
    if not expedition:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expedition not found.",
        )

    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="google-genai SDK is not installed on the server.",
        ) from exc

    context_text = _build_expedition_context(expedition)
    lang_hint = "Portuguese (pt-BR)" if payload.locale.startswith("pt") else "English"
    system_instruction = (
        "You are a concise, accurate maritime history assistant inside the Navegações educational atlas. "
        "Answer ONLY using the provided expedition record and primary sources. "
        "If the provided record does not contain enough information to answer, state that clearly instead of inventing facts. "
        f"Respond in {lang_hint}."
    )
    prompt = f"EXPEDITION RECORD:\n{context_text}\n\nUSER QUESTION:\n{question}"
    model_name = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.2,
            ),
        )
        answer_text = (getattr(response, "text", None) or "").strip()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API request failed: {exc}",
        ) from exc

    return AskResponse(
        answer=answer_text or "No response generated.",
        expedition_id=payload.expedition_id,
        model=model_name,
    )
