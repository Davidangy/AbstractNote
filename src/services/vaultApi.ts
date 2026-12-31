import { Note, Notebook, NoteSnapshot, NoteTemplate } from '../types/note';

export interface VaultPayload {
  notes: Note[];
  notebooks: Notebook[];
  templates: NoteTemplate[];
  snapshots: NoteSnapshot[];
}

export async function checkVaultStatus(): Promise<{ active: boolean; vaultPath?: string }> {
  if (!import.meta.env.DEV) return { active: false };
  try {
    const res = await fetch('/api/vault/status');
    if (!res.ok) return { active: false };
    return (await res.json()) as { active: boolean; vaultPath?: string };
  } catch {
    return { active: false };
  }
}

export async function loadVault(): Promise<
  ({ initialized: true } & VaultPayload) | { initialized: false } | null
> {
  try {
    const res = await fetch('/api/vault/load');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function syncVault(payload: VaultPayload): Promise<boolean> {
  try {
    const res = await fetch('/api/vault/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveVaultAsset(dataUrl: string, prefix = 'boceto'): Promise<string> {
  if (!import.meta.env.DEV) return dataUrl;
  try {
    const res = await fetch('/api/vault/asset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, prefix }),
    });
    if (res.ok) {
      const data = (await res.json()) as { url: string };
      return data.url;
    }
  } catch {
    // Fallback to inline data URL when running without local vault server
  }
  return dataUrl;
}
