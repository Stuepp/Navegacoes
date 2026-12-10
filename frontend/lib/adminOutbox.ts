import {
  CharacterCreate,
  ExpeditionCreate,
  PatronCreate,
  StopCreate,
  VesselClassCreate,
  VesselCreate,
} from '@/types/api';

export const ADMIN_OUTBOX_KEY = 'navegacoes_admin_outbox';

export type OutboxItem =
  | { id: string; createdAt: string; kind: 'create_stop'; payload: StopCreate }
  | { id: string; createdAt: string; kind: 'update_stop'; targetId: number; payload: StopCreate }
  | { id: string; createdAt: string; kind: 'delete_stop'; targetId: number }
  | { id: string; createdAt: string; kind: 'create_character'; payload: CharacterCreate }
  | { id: string; createdAt: string; kind: 'update_character'; targetId: number; payload: CharacterCreate }
  | { id: string; createdAt: string; kind: 'delete_character'; targetId: number }
  | { id: string; createdAt: string; kind: 'create_patron'; payload: PatronCreate }
  | { id: string; createdAt: string; kind: 'update_patron'; targetId: number; payload: PatronCreate }
  | { id: string; createdAt: string; kind: 'delete_patron'; targetId: number }
  | { id: string; createdAt: string; kind: 'create_vessel'; payload: VesselCreate }
  | { id: string; createdAt: string; kind: 'create_vessel_class'; payload: VesselClassCreate }
  | {
      id: string;
      createdAt: string;
      kind: 'create_expedition';
      payload: ExpeditionCreate;
      intermediateStopIds?: number[];
    }
  | {
      id: string;
      createdAt: string;
      kind: 'update_expedition';
      targetId: number;
      payload: ExpeditionCreate;
    }
  | { id: string; createdAt: string; kind: 'delete_expedition'; targetId: number };

type NewOutboxItem = {
  [K in OutboxItem['kind']]: Omit<Extract<OutboxItem, { kind: K }>, 'id' | 'createdAt'>;
}[OutboxItem['kind']];

export function loadAdminOutbox(): OutboxItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ADMIN_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OutboxItem[]) : [];
  } catch {
    return [];
  }
}

export function saveAdminOutbox(items: OutboxItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(ADMIN_OUTBOX_KEY);
    } else {
      window.localStorage.setItem(ADMIN_OUTBOX_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueAdminOutbox(item: NewOutboxItem): OutboxItem[] {
  const existing = loadAdminOutbox();
  const nextItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  } as OutboxItem;
  const updated = [...existing, nextItem];
  saveAdminOutbox(updated);
  return updated;
}

export function clearAdminOutbox(): void {
  saveAdminOutbox([]);
}
