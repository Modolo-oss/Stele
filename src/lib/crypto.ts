/**
 * Mesin Hashing — Kriptografi Lokal
 * Menghasilkan SHA-256 hash dari file untuk digunakan sebagai Signal World ID.
 * Atomic Binding: Proof hanya valid untuk file dengan hash ini.
 * Ubah 1 pixel → hash beda → sistem STELE nolak.
 */
export async function generateFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
