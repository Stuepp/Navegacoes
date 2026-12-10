import json
import os
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from auth.security import require_admin
from characters.models import Character
from db import get_db
from expeditions import services as expeditions_services
from expeditions.models import Expedition
from patrons.models import Patron
from stops.models import Stop
from vessels.models import VesselClass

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


class DraftRequest(BaseModel):
    name: str
    start_location: str = ""
    end_location: str = ""
    year: str = ""
    locale: str = "pt-BR"


class DraftResponse(BaseModel):
    historical_context: str
    primary_source_quote: str
    primary_source_ref: str
    indigenous_local_perspective: str
    model: str


SUPPORTED_LOCALES = ("pt-BR", "en", "es")

_LOCALE_LABELS = {
    "pt-BR": "Portuguese (pt-BR)",
    "en": "English (en)",
    "es": "Spanish (es)",
}

_ENTITY_CONFIG = {
    "expedition": (
        Expedition,
        (
            "name",
            "description",
            "historical_context",
            "primary_source_quote",
            "primary_source_ref",
            "indigenous_local_perspective",
        ),
    ),
    "stop": (Stop, ("location", "description", "indigenous_local_perspective")),
    "character": (Character, ("name", "char_class", "description")),
    "patron": (Patron, ("name", "title", "kingdom_or_institution", "era", "description")),
    "vessel_class": (VesselClass, ("name", "size", "description")),
}


class TranslateRequest(BaseModel):
    entity_type: Literal["expedition", "stop", "character", "patron", "vessel_class"] | None = None
    entity_id: int | None = None
    source_locale: str = "pt-BR"
    target_locales: list[str] = ["en", "es"]
    fields: dict[str, str] | None = None


class TranslateResponse(BaseModel):
    translations: dict[str, dict[str, str]]
    cached: bool
    model: str


def _locale_label(locale: str) -> str:
    if locale in _LOCALE_LABELS:
        return _LOCALE_LABELS[locale]
    if locale.startswith("pt"):
        return "Portuguese (pt-BR)"
    if locale.startswith("es"):
        return "Spanish (es)"
    return "English (en)"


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
    lang_hint = _locale_label(payload.locale)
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


@router.post("/draft", response_model=DraftResponse, dependencies=[Depends(require_admin)])
def suggest_historical_draft(payload: DraftRequest):
    """Generate a draft of historical context and sources for human review in /admin."""
    api_key = _get_gemini_api_key()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Contextual AI assistant is not configured (GEMINI_API_KEY missing).",
        )

    name = payload.name.strip()
    if not name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Expedition name cannot be empty.",
        )

    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="google-genai SDK is not installed on the server.",
        ) from exc

    lang_hint = _locale_label(payload.locale)
    prompt = (
        f"Prepare an educational historical draft in {lang_hint} for the maritime expedition:\n"
        f"- Name: {name}\n"
        f"- Start: {payload.start_location or 'Unknown'}\n"
        f"- End: {payload.end_location or 'Unknown'}\n"
        f"- Period/Date: {payload.year or 'Age of Sail (15th-17th c.)'}\n\n"
        "Return ONLY valid JSON with keys: "
        '"historical_context", "primary_source_quote", "primary_source_ref", "indigenous_local_perspective". '
        "Keep each value concise (1-3 sentences) and historically accurate."
    )
    model_name = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2,
            ),
        )
        raw_text = (getattr(response, "text", None) or "{}").strip()
        parsed = json.loads(raw_text)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API request failed: {exc}",
        ) from exc

    return DraftResponse(
        historical_context=str(parsed.get("historical_context") or ""),
        primary_source_quote=str(parsed.get("primary_source_quote") or ""),
        primary_source_ref=str(parsed.get("primary_source_ref") or ""),
        indigenous_local_perspective=str(parsed.get("indigenous_local_perspective") or ""),
        model=model_name,
    )


def _call_gemini_translate(
    api_key: str,
    model_name: str,
    source_locale: str,
    target_locales: list[str],
    fields: dict[str, str],
) -> dict[str, dict[str, str]]:
    """Call Gemini to translate non-empty historical fields into requested target locales."""
    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="google-genai SDK is not installed on the server.",
        ) from exc

    target_desc = ", ".join(f"{loc} ({_locale_label(loc)})" for loc in target_locales)
    prompt = (
        f"You are a scholarly historical translator for a maritime history atlas.\n"
        f"Translate the JSON object below from {_locale_label(source_locale)} into: {target_desc}.\n"
        "Preserve historical proper nouns, vessel names, dates, and archival citations accurately.\n"
        "Return ONLY valid JSON where top-level keys are the exact target locale codes "
        f"({json.dumps(target_locales)}), and each value is an object with the exact same keys as the input.\n\n"
        f"INPUT FIELDS:\n{json.dumps(fields, ensure_ascii=False)}"
    )

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1,
            ),
        )
        raw_text = (getattr(response, "text", None) or "{}").strip()
        parsed = json.loads(raw_text)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API request failed: {exc}",
        ) from exc

    normalized: dict[str, dict[str, str]] = {}
    for loc in target_locales:
        loc_obj = parsed.get(loc)
        if isinstance(loc_obj, dict):
            normalized[loc] = {
                k: str(v) for k, v in loc_obj.items() if k in fields and isinstance(v, str) and v.strip()
            }
    return normalized


@router.post("/translate", response_model=TranslateResponse)
def translate_content(payload: TranslateRequest, db: Session = Depends(get_db)):
    """Translate historical entity fields on demand, caching results on the DB record."""
    requested_targets = [
        loc for loc in payload.target_locales
        if loc in SUPPORTED_LOCALES and loc != payload.source_locale
    ]
    if not requested_targets:
        return TranslateResponse(translations={}, cached=True, model="cache")

    entity = None
    entity_fields: dict[str, str] = {}
    if payload.entity_type and payload.entity_id is not None:
        model_cls, field_names = _ENTITY_CONFIG[payload.entity_type]
        entity = db.query(model_cls).filter(model_cls.id == payload.entity_id).first()
        if not entity:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entity not found.")
        for fname in field_names:
            val = getattr(entity, fname, None)
            if isinstance(val, str) and val.strip():
                entity_fields[fname] = val

    existing: dict[str, dict[str, str]] = {}
    if entity and isinstance(getattr(entity, "translations", None), dict):
        for loc, mapping in entity.translations.items():
            if isinstance(mapping, dict):
                existing[loc] = dict(mapping)

    source_fields = {
        k: v.strip()
        for k, v in (payload.fields if payload.fields is not None else entity_fields).items()
        if isinstance(v, str) and v.strip()
    }

    missing_locales = [
        loc for loc in requested_targets
        if not existing.get(loc) or not any(str(v).strip() for v in existing[loc].values())
    ]

    if not missing_locales or not source_fields:
        return TranslateResponse(translations=existing, cached=True, model="cache")

    api_key = _get_gemini_api_key()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Contextual AI assistant is not configured (GEMINI_API_KEY missing).",
        )

    model_name = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
    generated = _call_gemini_translate(
        api_key=api_key,
        model_name=model_name,
        source_locale=payload.source_locale,
        target_locales=missing_locales,
        fields=source_fields,
    )

    merged = {**existing}
    for loc, mapping in generated.items():
        merged[loc] = {**(merged.get(loc) or {}), **mapping}

    if entity is not None:
        entity.translations = merged
        db.commit()
        db.refresh(entity)

    return TranslateResponse(translations=merged, cached=False, model=model_name)
