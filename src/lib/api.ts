const API_BASE = import.meta.env.VITE_API_URL || "/api";

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || "API error");
  }
  return res.json();
}

export async function getRpSignature(action: string) {
  return fetchApi<{ sig: string; nonce: string; created_at: number; expires_at: number }>(
    "/rp-signature",
    { method: "POST", body: JSON.stringify({ action }) }
  );
}

export async function verifyProof(rpId: string, idkitResponse: unknown) {
  return fetchApi<{ success?: boolean }>("/verify-proof", {
    method: "POST",
    body: JSON.stringify({ rp_id: rpId, idkitResponse }),
  });
}

export async function getStorachaDelegation(did: string): Promise<ArrayBuffer> {
  const res = await fetch(`${API_BASE}/storacha-delegation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ did }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || "Failed to get delegation");
  }
  return res.arrayBuffer();
}

export interface Inscription {
  id: string;
  cid: string;
  title: string;
  excerpt: string;
  location: string;
  category: string;
  content_hash: string;
  nullifier_hash: string;
  author_hash: string;
  evidence_paths: string | null;
  created_at: string;
  vouches: number;
}

export async function listInscriptions(category?: string): Promise<Inscription[]> {
  const q = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
  return fetchApi<Inscription[]>(`/inscriptions${q}`);
}

export async function createInscription(data: {
  cid: string;
  title: string;
  excerpt: string;
  location: string;
  category?: string;
  contentHash: string;
  nullifierHash: string;
  authorHash: string;
  evidencePaths?: string[];
}) {
  return fetchApi<{ id: string; cid: string }>("/inscriptions", {
    method: "POST",
    body: JSON.stringify({
      cid: data.cid,
      title: data.title,
      excerpt: data.excerpt,
      location: data.location,
      category: data.category || "All",
      contentHash: data.contentHash,
      nullifierHash: data.nullifierHash,
      authorHash: data.authorHash,
      evidencePaths: data.evidencePaths,
    }),
  });
}

export async function vouch(inscriptionId: string, nullifierHash: string) {
  return fetchApi<{ vouches: number }>(`/inscriptions/${inscriptionId}/vouch`, {
    method: "POST",
    body: JSON.stringify({ nullifierHash }),
  });
}
