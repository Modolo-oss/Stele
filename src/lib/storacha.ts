import * as Client from "@storacha/client";
import * as Delegation from "@storacha/client/delegation";
import { getStorachaDelegation } from "./api";

let clientInstance: Awaited<ReturnType<typeof Client.create>> | null = null;

async function getStorachaClient() {
  if (clientInstance) return clientInstance;
  const client = await Client.create();
  const did = client.agent.did();
  const res = await getStorachaDelegation(did);
  const delegation = await Delegation.extract(new Uint8Array(res));
  if (!delegation.ok) {
    throw new Error("Failed to extract delegation", { cause: delegation.error });
  }
  const space = await client.addSpace(delegation.ok);
  client.setCurrentSpace(space.did());
  clientInstance = client;
  return client;
}

/**
 * Inscription Engine — Memahat berita ke IPFS secara permanen.
 * Membungkus file + World ID Proof ke dalam satu paket (CAR).
 * Metadata identitas manusia nempel permanen dengan file di IPFS.
 * @returns Root CID — bukti bahwa tulisan sudah "Terpahat di Batu"
 */
export async function inscribeToIPFS(
  file: File,
  worldIDProof: unknown,
  contentHash: string
): Promise<string> {
  const client = await getStorachaClient();

  const metadata = {
    contentHash,
    worldIDProof,
    filename: file.name,
    evidencePaths: [file.name],
    timestamp: new Date().toISOString(),
  };

  const metadataBlob = new Blob([JSON.stringify(metadata)], {
    type: "application/json",
  });
  const metadataFile = new File([metadataBlob], "metadata.json");
  const evidenceFile = new File([file], `evidence/${file.name}`);

  const files: File[] = [metadataFile, evidenceFile];
  const rootCid = await client.uploadDirectory(files);

  return rootCid.toString();
}
