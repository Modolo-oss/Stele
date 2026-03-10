import { Shield, Upload, Loader2, ExternalLink, Plus } from "lucide-react";
import { useState, useCallback } from "react";
import { IDKitRequestWidget, orbLegacy, type RpContext } from "@worldcoin/idkit";
import { generateFileHash } from "@/lib/crypto";
import { getRpSignature, verifyProof, createInscription } from "@/lib/api";
import { inscribeToIPFS } from "@/lib/storacha";

const WORLD_ID_APP_ID = import.meta.env.VITE_WORLD_ID_APP_ID || "";
const WORLD_ID_RP_ID = import.meta.env.VITE_WORLD_ID_RP_ID || "";
const WORLD_ID_ACTION = import.meta.env.VITE_WORLD_ID_ACTION || "inscribe-news";
const WORLD_ID_ENV = (import.meta.env.VITE_WORLD_ID_ENV || "production") as "production" | "staging";
const IPFS_GATEWAY = "storacha.link";

function getNullifierFromProof(proof: unknown): string {
  const r = proof as {
    responses?: { nullifier?: string; nullifier_hash?: string; session_nullifier?: string }[];
    nullifier_hash?: string;
  };
  const first = r.responses?.[0];
  return first?.nullifier ?? first?.nullifier_hash ?? first?.session_nullifier ?? r.nullifier_hash ?? "";
}

function RegisterToFeedForm({
  cid,
  contentHash,
  proof,
  filename,
  onSuccess,
  onCancel,
  isSubmitting,
  setIsSubmitting,
  onError,
}: {
  cid: string;
  contentHash: string;
  proof: unknown;
  filename: string;
  onSuccess: () => void;
  onCancel: () => void;
  isSubmitting: boolean;
  setIsSubmitting: (v: boolean) => void;
  onError: (s: string | null) => void;
}) {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const title = (fd.get("title") as string)?.trim();
    const excerpt = (fd.get("excerpt") as string)?.trim();
    const location = (fd.get("location") as string)?.trim();
    const category = (fd.get("category") as string) || "All";
    if (!title || !excerpt || !location) {
      onError("Isi semua field");
      return;
    }
    const nullifierHash = getNullifierFromProof(proof);
    if (!nullifierHash) {
      onError("Proof tidak mengandung nullifier. Pastikan verifikasi World ID berhasil.");
      return;
    }
    const authorHash = `${nullifierHash.slice(0, 6)}...${nullifierHash.slice(-4)}`;
    setIsSubmitting(true);
    onError(null);
    try {
      await createInscription({
        cid,
        title,
        excerpt,
        location,
        category,
        contentHash,
        nullifierHash,
        authorHash,
        evidencePaths: [filename],
      });
      onSuccess();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Gagal mendaftar");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 pt-6 border-t border-border space-y-4">
      <p className="text-xs text-muted-foreground mb-2">Daftarkan ke Feed agar muncul di Record</p>
      <input
        name="title"
        placeholder="Judul"
        required
        className="w-full px-3 py-2 bg-secondary rounded-sm text-sm font-mono"
      />
      <textarea
        name="excerpt"
        placeholder="Ringkasan"
        required
        rows={2}
        className="w-full px-3 py-2 bg-secondary rounded-sm text-sm font-mono resize-none"
      />
      <input
        name="location"
        placeholder="Lokasi (City, Country)"
        required
        className="w-full px-3 py-2 bg-secondary rounded-sm text-sm font-mono"
      />
      <select
        name="category"
        className="w-full px-3 py-2 bg-secondary rounded-sm text-sm font-mono"
      >
        <option value="All">All</option>
        <option value="Environment">Environment</option>
        <option value="Governance">Governance</option>
        <option value="Conflict">Conflict</option>
        <option value="Misinformation">Misinformation</option>
      </select>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-primary text-primary-foreground text-sm font-mono rounded-sm disabled:opacity-50"
        >
          {isSubmitting ? "..." : "Daftar"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 stele-border text-sm font-mono rounded-sm hover:bg-secondary"
        >
          Batal
        </button>
      </div>
    </form>
  );
}

const Publish = () => {
  const [file, setFile] = useState<File | null>(null);
  const [contentHash, setContentHash] = useState<string | null>(null);
  const [rpContext, setRpContext] = useState<RpContext | null>(null);
  const [idkitOpen, setIdkitOpen] = useState(false);
  const [isCarving, setIsCarving] = useState(false);
  const [rootCid, setRootCid] = useState<string | null>(null);
  const [lastProof, setLastProof] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [registered, setRegistered] = useState(false);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const hash = await generateFileHash(f);
      setFile(f);
      setContentHash(hash);
      setRootCid(null);
      setError(null);
    } catch (err) {
      console.error("Hash failed:", err);
      setFile(null);
      setContentHash(null);
    }
  }, []);

  const handleSuccess = useCallback(
    async (result: unknown) => {
      if (!file || !contentHash) return;

      setIsCarving(true);
      setError(null);

      try {
        const cid = await inscribeToIPFS(file, result, contentHash);
        setRootCid(cid);
        setLastProof(result);
        setShowRegister(true);
      } catch (err) {
        console.error("Inscription failed:", err);
        setError(err instanceof Error ? err.message : "Upload ke IPFS gagal");
      } finally {
        setIsCarving(false);
      }
    },
    [file, contentHash]
  );

  const requestVerification = useCallback(async () => {
    if (!contentHash) return;
    try {
      const sig = await getRpSignature(WORLD_ID_ACTION);
      setRpContext({
        rp_id: WORLD_ID_RP_ID,
        nonce: sig.nonce,
        created_at: sig.created_at,
        expires_at: sig.expires_at,
        signature: sig.sig,
      });
      setIdkitOpen(true);
    } catch (err) {
      console.error("RP signature failed:", err);
      const msg = err instanceof Error ? err.message : "";
      const isConnection = /ECONNREFUSED|Failed to fetch|NetworkError/i.test(msg);
      setError(
        isConnection
          ? "Server API tidak berjalan. Jalankan: npm run dev:all (atau npm run dev:server di terminal lain)"
          : "Gagal menyiapkan verifikasi"
      );
    }
  }, [contentHash]);

  const handleVerify = useCallback(async (result: unknown) => {
    try {
      await verifyProof(WORLD_ID_RP_ID, result);
      setIdkitOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Verifikasi proof gagal";
      setError(msg);
      throw err;
    }
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16 bg-background">
      <div className="container mx-auto px-6 max-w-2xl">
        {/* Header */}
        <div className="mb-12">
          <h1 className="font-mono text-3xl font-bold text-foreground mb-2">
            STELE INSCRIPTION
          </h1>
          <p className="font-mono text-sm text-muted-foreground">
            Atomic Binding: Signal = Hash. Ubah 1 pixel → Proof invalid.
          </p>
        </div>

        {/* Success State — PRASASTI BERHASIL DIPAHAT */}
        {rootCid && (
          <div className="mb-8 p-6 bg-green-500/10 border-2 border-green-500/50 rounded-sm font-mono">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-lg font-bold text-green-400 uppercase tracking-widest">
                PRASASTI BERHASIL DIPAHAT
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-2">Root CID</p>
            <p className="text-sm text-foreground break-all select-all mb-4">
              {rootCid}
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://${rootCid}.ipfs.${IPFS_GATEWAY}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-mono text-sm font-bold uppercase rounded-sm hover:brightness-110 transition-all"
              >
                <ExternalLink className="w-4 h-4" />
                Buka di IPFS
              </a>
              {showRegister && !registered && (
                <button
                  onClick={() => setShowRegister(false)}
                  className="inline-flex items-center gap-2 px-4 py-2 stele-border font-mono text-sm rounded-sm hover:bg-secondary"
                >
                  <Plus className="w-4 h-4" />
                  Tambah ke Feed
                </button>
              )}
            </div>

            {/* Register to Feed form */}
            {!showRegister && !registered && lastProof && (
              <RegisterToFeedForm
                cid={rootCid}
                contentHash={contentHash!}
                proof={lastProof}
                filename={file?.name || "evidence"}
                onSuccess={() => setRegistered(true)}
                onCancel={() => setShowRegister(true)}
                isSubmitting={isRegistering}
                setIsSubmitting={setIsRegistering}
                onError={setError}
              />
            )}
            {registered && (
              <p className="mt-4 text-sm text-green-400">✓ Terdaftar di Feed</p>
            )}
          </div>
        )}

        {/* Loading State — Carving into Stele */}
        {isCarving && (
          <div className="mb-8 p-6 bg-secondary/50 border border-primary/30 rounded-sm font-mono flex items-center gap-3">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <span className="text-sm font-bold uppercase tracking-wider">
              Carving into Stele...
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-8 p-4 bg-destructive/10 border border-destructive/50 rounded-sm font-mono">
            <p className="text-sm text-destructive">{error}</p>
            <p className="text-[10px] text-muted-foreground mt-2">
              Cek terminal server (npm run dev:server) untuk log error lengkap.
            </p>
          </div>
        )}

        {/* File Input */}
        <div className="mb-8">
          <label className="font-mono text-xs text-muted-foreground block mb-3">
            [1] SELECT EVIDENCE
          </label>
          <input
            type="file"
            accept="image/*,video/*,.pdf"
            onChange={handleFileChange}
            className="hidden"
            id="file-input"
            disabled={isCarving}
          />
          <label
            htmlFor="file-input"
            className={`flex flex-col items-center justify-center border-2 border-dashed border-border rounded-sm p-12 cursor-pointer hover:border-primary/50 transition-colors font-mono ${isCarving ? "opacity-50 pointer-events-none" : ""}`}
          >
            <Upload className="w-8 h-8 text-muted-foreground mb-3" />
            <span className="text-sm text-muted-foreground">
              {file ? file.name : "DROP FILE HERE"}
            </span>
          </label>
        </div>

        {/* CRYPTO-LOCKED Indicator */}
        {contentHash && (
          <div className="mb-8 p-4 bg-secondary/50 border border-primary/30 rounded-sm font-mono">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-bold text-primary uppercase tracking-widest">
                CRYPTO-LOCKED
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mb-1">SHA-256 (Signal)</p>
            <p className="text-xs text-foreground break-all select-all">
              {contentHash}
            </p>
          </div>
        )}

        {/* World ID Verify */}
        <div className="mb-8">
          <label className="font-mono text-xs text-muted-foreground block mb-3">
            [2] VERIFY HUMAN
          </label>
          <button
            onClick={requestVerification}
            disabled={!contentHash || !WORLD_ID_APP_ID || isCarving}
            className="inline-flex items-center justify-center gap-2 w-full px-6 py-4 bg-primary text-primary-foreground font-mono text-sm font-bold uppercase tracking-wider rounded-sm hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Shield className="w-4 h-4" />
            Verify with World ID
          </button>
          {!WORLD_ID_APP_ID && (
            <p className="font-mono text-xs text-destructive mt-2">
              Set VITE_WORLD_ID_APP_ID in .env.local
            </p>
          )}
          {WORLD_ID_ENV === "staging" && (
            <p className="font-mono text-xs text-amber-500 mt-2">
              Mode Simulator: Klik Verify → Copy QR → Buka{" "}
              <a href="https://simulator.worldcoin.org" target="_blank" rel="noopener noreferrer" className="underline hover:text-amber-400">
                simulator.worldcoin.org
              </a>{" "}
              → Paste → Selesai
            </p>
          )}
        </div>

        {/* IDKit Widget */}
        {rpContext && (
          <IDKitRequestWidget
            open={idkitOpen}
            onOpenChange={(open) => !open && setIdkitOpen(false)}
            app_id={WORLD_ID_APP_ID}
            action={WORLD_ID_ACTION}
            rp_context={rpContext}
            allow_legacy_proofs={true}
            environment={WORLD_ID_ENV}
            preset={orbLegacy({ signal: contentHash || "" })}
            handleVerify={handleVerify}
            onSuccess={handleSuccess}
            onError={(code) => {
              console.error("World ID error:", code);
              setIdkitOpen(false);
              // failed_by_host_app = handleVerify gagal — error asli sudah di-set di handleVerify, jangan timpa
              if (String(code) === "failed_by_host_app") return;
              const messages: Record<string, string> = {
                generic_error:
                  "Error tak terduga. Cek terminal server untuk log error. Pastikan: RP_SIGNING_KEY benar, action sama dengan VITE_WORLD_ID_ACTION.",
                connection_failed: "Koneksi ke World App gagal. Coba lagi.",
                timeout: "Verifikasi timeout. Coba lagi.",
                cancelled: "Verifikasi dibatalkan.",
                user_rejected: "Verifikasi dibatalkan.",
                verification_rejected: "Verifikasi ditolak.",
              };
              const key = String(code).toLowerCase().replace(/\./g, "_");
              setError(messages[key] ?? `World ID error: ${code}`);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default Publish;
