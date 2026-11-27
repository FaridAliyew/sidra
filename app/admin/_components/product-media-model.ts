export type MediaKind = "image" | "video" | "model";
export const mediaViews = ["Front View", "Side View", "Macro / Close-up", "On-hand View", "Setting Detail", "Engraving", "Packaging", "Certificate", "Other"] as const;
export type MediaView = (typeof mediaViews)[number];
export type ProductMediaAsset = {
  id: string; kind: MediaKind; name: string; type: string; size: number;
  width: number; height: number; duration: number; view: MediaView; alt: string; blob: Blob;
};
export const mediaLimits = { image: { count: 50, size: 10 * 1024 * 1024 }, video: { count: 10, size: 100 * 1024 * 1024 }, model: { count: 5, size: 50 * 1024 * 1024 } };
export const mediaAccept = { image: ".jpg,.jpeg,.png,.webp", video: ".mp4,.mov", model: ".glb,.gltf" };

export function mediaFileIssue(file: { name: string; type: string; size: number }, kind: MediaKind): string {
  if (typeof file.name !== "string" || typeof file.type !== "string") return "Invalid media file.";
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const types: Record<MediaKind, Record<string, string[]>> = {
    image: { jpg: ["image/jpeg"], jpeg: ["image/jpeg"], png: ["image/png"], webp: ["image/webp"] },
    video: { mp4: ["video/mp4"], mov: ["video/quicktime"] },
    model: { glb: ["model/gltf-binary", "application/octet-stream", ""], gltf: ["model/gltf+json", "application/json", "application/octet-stream", ""] },
  };
  if (!types[kind][ext]?.includes(file.type)) return `Choose a supported ${kind} file (${mediaAccept[kind]}).`;
  if (!Number.isFinite(file.size) || file.size <= 0) return "This file is empty.";
  if (file.size > mediaLimits[kind].size) return `Maximum ${kind} size is ${mediaLimits[kind].size / 1024 / 1024} MB.`;
  return "";
}

export function reorderImages<T extends { id: string; kind: MediaKind }>(assets: T[], source: string, target: string): T[] {
  const images = assets.filter((asset) => asset.kind === "image");
  const from = images.findIndex((asset) => asset.id === source);
  const to = images.findIndex((asset) => asset.id === target);
  if (from < 0 || to < 0 || from === to) return assets;
  images.splice(to, 0, images.splice(from, 1)[0]);
  let index = 0;
  return assets.map((asset) => asset.kind === "image" ? images[index++] : asset);
}

export function mediaReadiness(assets: ProductMediaAsset[]) {
  const images = assets.filter((asset) => asset.kind === "image");
  const required = [
    { title: "At least 4 product images", ready: images.length >= 4, count: `${images.length}/4` },
    ...(["Front View", "Side View", "Macro / Close-up"] as const).map((view) => ({ title: `${view} (required)`, ready: images.some((image) => image.view === view), count: "" })),
  ];
  const recommendations = [
    { title: "On-hand or scale view (recommended)", ready: images.some((image) => image.view === "On-hand View") },
    { title: "Min. resolution 1080 × 1440", ready: images.length > 0 && images.every((image) => image.width >= 1080 && image.height >= 1440) },
    { title: "Consistent aspect ratio (3:4)", ready: images.length > 0 && images.every((image) => Math.abs(image.width / image.height - .75) < .03) },
  ];
  const missing = required.filter((item) => !item.ready).map((item) => item.title);
  return { required, recommendations, missing, ready: missing.length === 0 };
}

function openMediaDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("sidra-product-media-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("products", { keyPath: "productId" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Media storage is unavailable."));
    request.onblocked = () => reject(new Error("Close other seller tabs and retry saving."));
  });
}

export async function loadProductMedia(productId: string): Promise<ProductMediaAsset[]> {
  if (!productId) return [];
  const db = await openMediaDatabase();
  try {
    const record = await new Promise<{ productId: string; assets: ProductMediaAsset[] } | undefined>((resolve, reject) => {
      const tx = db.transaction("products", "readonly");
      const request = tx.objectStore("products").get(productId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!record || record.productId !== productId || !Array.isArray(record.assets)) return [];
    const seen = new Set<string>();
    const counts: Record<MediaKind, number> = { image: 0, video: 0, model: 0 };
    return record.assets.filter((item) => {
      if (!item || !["image", "video", "model"].includes(item.kind) || typeof item.id !== "string" || !item.id || seen.has(item.id) || !(item.blob instanceof Blob) || item.blob.size !== item.size || item.blob.type !== item.type || mediaFileIssue(item, item.kind) || typeof item.alt !== "string" || item.alt.length > 160 || !mediaViews.includes(item.view) || ![item.width, item.height, item.duration].every((value) => Number.isFinite(value) && value >= 0) || (item.kind === "image" && (!item.width || !item.height)) || (item.kind === "video" && (!item.duration || item.duration > 60)) || counts[item.kind] >= mediaLimits[item.kind].count) return false;
      seen.add(item.id); counts[item.kind] += 1; return true;
    });
  } finally { db.close(); }
}

export async function saveProductMedia(productId: string, assets: ProductMediaAsset[]): Promise<void> {
  if (!productId) throw new Error("Save Basic Info first.");
  const db = await openMediaDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("products", "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Saving media was cancelled."));
      tx.objectStore("products").put({ productId, assets, savedAt: new Date().toISOString() });
    });
  } finally { db.close(); }
}
