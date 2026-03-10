import { Shield, MapPin, Clock, CheckCircle, Copy, Search, Loader2, AlertCircle } from "lucide-react";
import type { Inscription } from "@/lib/api";
import { toast } from "sonner";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { verifyContentHashMultiple } from "@/lib/contentHash";

const IPFS_GATEWAY = "storacha.link";
const GATEWAY_URL = (cid: string, path: string) =>
  `https://${cid}.ipfs.${IPFS_GATEWAY}/${path}`;

const SteleCard = ({ post }: { post: Inscription }) => {
  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectStatus, setInspectStatus] = useState<"idle" | "loading" | "verified" | "failed">("idle");

  const shortCid = `${post.cid.slice(0, 12)}...${post.cid.slice(-6)}`;
  const timeAgo = getTimeAgo(post.created_at);

  const copyCid = () => {
    navigator.clipboard.writeText(post.cid);
    toast.success("CID copied to clipboard");
  };

  const runInspect = async () => {
    setInspectStatus("loading");
    try {
      const metaRes = await fetch(GATEWAY_URL(post.cid, "metadata.json"));
      if (!metaRes.ok) throw new Error("Failed to fetch metadata");
      const meta = await metaRes.json();
      const contentHash = meta.contentHash || meta.content_hash || post.content_hash;
      const evidencePaths = meta.evidencePaths || (meta.evidence_paths ? JSON.parse(meta.evidence_paths) : null) || ["evidence"];

      const paths = Array.isArray(evidencePaths) ? evidencePaths : [evidencePaths];
      const blobs: { name: string; data: ArrayBuffer }[] = [];

      for (const p of paths) {
        const path = p.startsWith("evidence/") ? p : `evidence/${p}`;
        const res = await fetch(GATEWAY_URL(post.cid, path));
        if (!res.ok) {
          const altRes = await fetch(GATEWAY_URL(post.cid, p));
          if (!altRes.ok) throw new Error(`Failed to fetch evidence: ${p}`);
          blobs.push({ name: p, data: await altRes.arrayBuffer() });
        } else {
          blobs.push({ name: p, data: await res.arrayBuffer() });
        }
      }

      if (blobs.length === 0) {
        const res = await fetch(GATEWAY_URL(post.cid, "evidence"));
        if (res.ok) blobs.push({ name: "evidence", data: await res.arrayBuffer() });
      }

      if (blobs.length === 0) throw new Error("No evidence found");

      const valid = await verifyContentHashMultiple(blobs, contentHash);
      setInspectStatus(valid ? "verified" : "failed");
    } catch (err) {
      console.error("Inspect error:", err);
      setInspectStatus("failed");
    }
  };

  return (
    <>
      <article className="group p-6 bg-card stele-border rounded-sm hover:stele-glow transition-all duration-300">
        <div className="flex items-start justify-between mb-4">
          <span className="px-2 py-1 text-[10px] font-mono tracking-widest uppercase text-stele-gold bg-secondary rounded-sm">
            {post.category}
          </span>
          <div className="flex items-center gap-1 text-stele-verified">
            <CheckCircle className="w-3.5 h-3.5" />
            <span className="text-[10px] font-mono uppercase tracking-wider">Human Verified</span>
          </div>
        </div>

        <h3 className="font-display text-xl font-semibold mb-3 text-foreground leading-tight group-hover:text-stele-inscription transition-colors">
          {post.title}
        </h3>

        <p className="text-sm text-muted-foreground leading-relaxed mb-5">{post.excerpt}</p>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mb-4">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {post.location}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {timeAgo}
          </span>
          <span className="flex items-center gap-1 font-mono text-[10px]">
            <Shield className="w-3 h-3 text-stele-gold-dim" />
            {post.author_hash}
          </span>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-border gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              onClick={copyCid}
              className="flex items-center gap-1.5 text-[10px] font-mono text-stele-gold-dim hover:text-stele-gold transition-colors"
            >
              <Copy className="w-3 h-3" />
              {shortCid}
            </button>
            <button
              onClick={() => {
                setInspectOpen(true);
                setInspectStatus("idle");
              }}
              className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-mono stele-border rounded-sm hover:bg-secondary transition-colors"
            >
              <Search className="w-3 h-3" />
              Inspect
            </button>
          </div>
          <button className="flex items-center gap-2 px-3 py-1.5 stele-border rounded-sm text-xs font-body font-medium text-stele-inscription hover:bg-secondary hover:text-foreground transition-all">
            <Shield className="w-3 h-3" />
            Vouch · {post.vouches ?? 0}
          </button>
        </div>
      </article>

      <Dialog open={inspectOpen} onOpenChange={setInspectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Inspect Stele</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {inspectStatus === "idle" && (
              <p className="text-sm text-muted-foreground">
                Verify content integrity by fetching from IPFS and recomputing the hash.
              </p>
            )}
            {inspectStatus === "loading" && (
              <div className="flex items-center gap-2 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Fetching from IPFS...
              </div>
            )}
            {inspectStatus === "verified" && (
              <div className="flex items-center gap-2 p-4 rounded-sm bg-stele-verified/20 border border-stele-verified/50">
                <CheckCircle className="w-5 h-5 text-stele-verified" />
                <span className="font-semibold text-stele-verified">TRUE HUMAN WITNESS</span>
              </div>
            )}
            {inspectStatus === "failed" && (
              <div className="flex items-center gap-2 p-4 rounded-sm bg-destructive/20 border border-destructive/50">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <span className="font-semibold text-destructive">Verification failed</span>
              </div>
            )}
            {inspectStatus !== "loading" && (
              <button
                onClick={inspectStatus === "idle" ? runInspect : () => setInspectOpen(false)}
                className="w-full py-2 bg-primary text-primary-foreground rounded-sm font-medium text-sm"
              >
                {inspectStatus === "idle" ? "Run Integrity Check" : "Close"}
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

function getTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default SteleCard;
