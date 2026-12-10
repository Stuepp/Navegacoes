/**
 * API Service for Navegações Backend (FastAPI)
 * 
 * NOTE FOR YOU:
 * This file contains the function blueprints for connecting to your FastAPI backend at http://localhost:8000.
 * To let you code the API connections yourself as requested, template functions are provided below.
 * You can write the actual `fetch()` / `axios` requests here, or use the initial mock handlers!
 */

import {
  Stop,
  StopCreate,
  Character,
  CharacterCreate,
  Patron,
  PatronCreate,
  Vessel,
  VesselCreate,
  VesselClass,
  VesselClassCreate,
  Expedition,
  ExpeditionCreate,
} from '@/types/api';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('/static/')) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export async function uploadImage(file: File): Promise<{ url: string; filename: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE_URL}/uploads/images`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });
  handleUnauthorized(res);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to upload image');
  }
  return res.json();
}

const ADMIN_TOKEN_KEY = 'navegacoes_admin_token';

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {}
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getAdminToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

function handleUnauthorized(res: Response): void {
  if (res.status === 401) {
    setAdminToken(null);
    throw new Error('Unauthorized: please sign in again');
  }
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  username: string;
}

export async function loginAdmin(username: string, password: string): Promise<AuthTokenResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'Invalid username or password' : 'Login failed');
  }
  const data: AuthTokenResponse = await res.json();
  setAdminToken(data.access_token);
  return data;
}

export async function fetchCurrentAdmin(): Promise<{ username: string }> {
  const res = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to verify session');
  return res.json();
}

export function logoutAdmin(): void {
  setAdminToken(null);
}

// ==========================================
// 1. STOPS CRUD
// Endpoints: /stops/
// ==========================================

export async function fetchStops(): Promise<Stop[]> {
  const res = await fetch(`${API_BASE_URL}/stops/`);
  if (!res.ok) throw new Error('Failed to fetch stops');
  return res.json();
}

export async function createStop(payload: StopCreate): Promise<Stop> {
  const res = await fetch(`${API_BASE_URL}/stops/`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to create stop');
  return res.json();
}

export async function updateStop(id: number, payload: StopCreate): Promise<Stop> {
  const res = await fetch(`${API_BASE_URL}/stops/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to update stop #${id}`);
  return res.json();
}

export async function deleteStop(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/stops/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to delete stop #${id}`);
}

// ==========================================
// 2. CHARACTERS CRUD
// Endpoints: /characters/
// ==========================================

export async function fetchCharacters(): Promise<Character[]> {
  const res = await fetch(`${API_BASE_URL}/characters/`);
  if (!res.ok) throw new Error('Failed to fetch characters');
  return res.json();
}

export async function createCharacter(payload: CharacterCreate): Promise<Character> {
  const res = await fetch(`${API_BASE_URL}/characters/`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to create character');
  return res.json();
}

export async function updateCharacter(id: number, payload: CharacterCreate): Promise<Character> {
  const res = await fetch(`${API_BASE_URL}/characters/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to update character #${id}`);
  return res.json();
}

export async function deleteCharacter(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/characters/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to delete character #${id}`);
}

// ==========================================
// 3. VESSELS & VESSEL CLASSES CRUD
// Endpoints: /vessels/, /vessels/classes
// ==========================================

export async function fetchVesselClasses(): Promise<VesselClass[]> {
  const res = await fetch(`${API_BASE_URL}/vessels/classes`);
  if (!res.ok) throw new Error('Failed to fetch vessel classes');
  return res.json();
}

export async function createVesselClass(payload: VesselClassCreate): Promise<VesselClass> {
  const res = await fetch(`${API_BASE_URL}/vessels/classes`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to create vessel class');
  return res.json();
}

export async function fetchVessels(): Promise<Vessel[]> {
  const res = await fetch(`${API_BASE_URL}/vessels/`);
  if (!res.ok) throw new Error('Failed to fetch vessels');
  return res.json();
}

export async function createVessel(payload: VesselCreate): Promise<Vessel> {
  const res = await fetch(`${API_BASE_URL}/vessels/`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to create vessel');
  return res.json();
}

// ==========================================
// 4. EXPEDITIONS CRUD & RELATIONS
// Endpoints: /expeditions/
// ==========================================

export async function fetchExpeditions(): Promise<Expedition[]> {
  const res = await fetch(`${API_BASE_URL}/expeditions/`);
  if (!res.ok) throw new Error('Failed to fetch expeditions');
  return res.json();
}

export async function createExpedition(payload: ExpeditionCreate): Promise<Expedition> {
  // Strip intermediate_stop_ids if backend create schema only expects base fields
  const { intermediate_stop_ids, ...basePayload } = payload;
  const res = await fetch(`${API_BASE_URL}/expeditions/`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(basePayload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to create expedition');
  return res.json();
}

export async function updateExpedition(id: number, payload: ExpeditionCreate): Promise<Expedition> {
  const { intermediate_stop_ids, ...basePayload } = payload;
  const res = await fetch(`${API_BASE_URL}/expeditions/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(basePayload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to update expedition #${id}`);
  return res.json();
}

export async function deleteExpedition(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to delete expedition #${id}`);
}

// Relation linking:
// Add / Remove Stop Waypoints
export async function addStopToExpedition(expeditionId: number, stopId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/stops/${stopId}`, {
    method: 'POST',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to add stop to expedition');
  return res.json();
}

export async function removeStopFromExpedition(expeditionId: number, stopId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/stops/${stopId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to remove stop from expedition');
  return res.json();
}

// Add / Remove Vessels from Fleet
export async function addVesselToExpedition(expeditionId: number, vesselId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/vessels/${vesselId}`, {
    method: 'POST',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to add vessel to expedition');
  return res.json();
}

export async function removeVesselFromExpedition(expeditionId: number, vesselId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/vessels/${vesselId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to remove vessel from expedition');
  return res.json();
}

// Add / Remove Named Characters (Crew Officers)
export async function addCharacterToExpedition(expeditionId: number, characterId: number, role: string): Promise<Expedition> {
  // FastAPI expects `role: str = Body(...)`, so we pass JSON.stringify(role) with Content-Type application/json
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/characters/${characterId}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(role),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to add character to expedition');
  return res.json();
}

export async function removeCharacterFromExpedition(expeditionId: number, characterId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/characters/${characterId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to remove character from expedition');
  return res.json();
}

// ==========================================
// 5. CONTEXTUAL AI HISTORY ASSISTANT
// Endpoints: /ai/status, /ai/ask
// ==========================================

export async function fetchAiStatus(): Promise<{ available: boolean }> {
  const res = await fetch(`${API_BASE_URL}/ai/status`);
  if (!res.ok) return { available: false };
  return res.json();
}

export async function askHistoryAssistant(
  expeditionId: number,
  question: string,
  locale: string
): Promise<{ answer: string; expedition_id: number; model: string }> {
  const res = await fetch(`${API_BASE_URL}/ai/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      expedition_id: expeditionId,
      question,
      locale,
    }),
  });
  if (!res.ok) {
    throw new Error('Failed to query contextual history assistant');
  }
  return res.json();
}

export interface HistoricalDraftSuggestion {
  historical_context: string;
  primary_source_quote: string;
  primary_source_ref: string;
  indigenous_local_perspective: string;
  model: string;
}

export async function suggestHistoricalDraft(params: {
  name: string;
  startLocation?: string;
  endLocation?: string;
  year?: string;
  locale?: string;
}): Promise<HistoricalDraftSuggestion> {
  const res = await fetch(`${API_BASE_URL}/ai/draft`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      name: params.name,
      start_location: params.startLocation ?? '',
      end_location: params.endLocation ?? '',
      year: params.year ?? '',
      locale: params.locale ?? 'pt-BR',
    }),
  });
  handleUnauthorized(res);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Could not generate historical draft');
  }
  return res.json();
}

// ==========================================
// 6. PATRONS CRUD
// Endpoints: /patrons/
// ==========================================

export async function fetchPatrons(): Promise<Patron[]> {
  const res = await fetch(`${API_BASE_URL}/patrons/`);
  if (!res.ok) throw new Error('Failed to fetch patrons');
  return res.json();
}

export async function createPatron(payload: PatronCreate): Promise<Patron> {
  const res = await fetch(`${API_BASE_URL}/patrons/`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error('Failed to create patron');
  return res.json();
}

export async function updatePatron(id: number, payload: PatronCreate): Promise<Patron> {
  const res = await fetch(`${API_BASE_URL}/patrons/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to update patron #${id}`);
  return res.json();
}

export async function deletePatron(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/patrons/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  handleUnauthorized(res);
  if (!res.ok) throw new Error(`Failed to delete patron #${id}`);
}

export interface TranslateContentParams {
  entityType?: 'expedition' | 'stop' | 'character' | 'patron' | 'vessel_class';
  entityId?: number;
  sourceLocale?: string;
  targetLocales?: string[];
  fields?: Record<string, string>;
}

export interface TranslateContentResponse {
  translations: Record<string, Record<string, string>>;
  cached: boolean;
  model: string;
}

export async function translateEntityContent(
  params: TranslateContentParams
): Promise<TranslateContentResponse> {
  const res = await fetch(`${API_BASE_URL}/ai/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      entity_type: params.entityType ?? null,
      entity_id: params.entityId ?? null,
      source_locale: params.sourceLocale ?? 'pt-BR',
      target_locales: params.targetLocales ?? ['en', 'es'],
      fields: params.fields ?? null,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Could not translate content');
  }
  return res.json();
}
