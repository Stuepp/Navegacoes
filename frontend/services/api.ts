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
  Vessel,
  VesselCreate,
  VesselClass,
  VesselClassCreate,
  Expedition,
  ExpeditionCreate,
} from '@/types/api';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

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
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create stop');
  return res.json();
}

export async function updateStop(id: number, payload: StopCreate): Promise<Stop> {
  const res = await fetch(`${API_BASE_URL}/stops/${id}`, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Failed to update stop #${id}`);
  return res.json();
}

export async function deleteStop(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/stops/${id}`, {
    method: 'DELETE',
  });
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create character');
  return res.json();
}

export async function updateCharacter(id: number, payload: CharacterCreate): Promise<Character> {
  const res = await fetch(`${API_BASE_URL}/characters/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Failed to update character #${id}`);
  return res.json();
}

export async function deleteCharacter(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/characters/${id}`, {
    method: 'DELETE',
  });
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(basePayload),
  });
  if (!res.ok) throw new Error('Failed to create expedition');
  return res.json();
}

export async function updateExpedition(id: number, payload: ExpeditionCreate): Promise<Expedition> {
  const { intermediate_stop_ids, ...basePayload } = payload;
  const res = await fetch(`${API_BASE_URL}/expeditions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(basePayload),
  });
  if (!res.ok) throw new Error(`Failed to update expedition #${id}`);
  return res.json();
}

export async function deleteExpedition(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(`Failed to delete expedition #${id}`);
}

// Relation linking:
// Add / Remove Stop Waypoints
export async function addStopToExpedition(expeditionId: number, stopId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/stops/${stopId}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to add stop to expedition');
  return res.json();
}

export async function removeStopFromExpedition(expeditionId: number, stopId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/stops/${stopId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to remove stop from expedition');
  return res.json();
}

// Add / Remove Vessels from Fleet
export async function addVesselToExpedition(expeditionId: number, vesselId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/vessels/${vesselId}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to add vessel to expedition');
  return res.json();
}

export async function removeVesselFromExpedition(expeditionId: number, vesselId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/vessels/${vesselId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to remove vessel from expedition');
  return res.json();
}

// Add / Remove Named Characters (Crew Officers)
export async function addCharacterToExpedition(expeditionId: number, characterId: number, role: string): Promise<Expedition> {
  // FastAPI expects `role: str = Body(...)`, so we pass JSON.stringify(role) with Content-Type application/json
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/characters/${characterId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(role),
  });
  if (!res.ok) throw new Error('Failed to add character to expedition');
  return res.json();
}

export async function removeCharacterFromExpedition(expeditionId: number, characterId: number): Promise<Expedition> {
  const res = await fetch(`${API_BASE_URL}/expeditions/${expeditionId}/characters/${characterId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to remove character from expedition');
  return res.json();
}