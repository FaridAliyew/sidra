import type { ProductBasicData } from "./product-basic-model";

export const JEWELLERY_DRAFT_PREFIX = "sidra-product-jewellery-v1:";
export const metals = ["Yellow Gold", "White Gold", "Rose Gold", "Silver", "Platinum", "Palladium", "Stainless Steel", "Other"] as const;
export const purities: Record<string, string[]> = {
  "Yellow Gold": ["9K (375)", "10K (417)", "14K (585)", "18K (750)", "22K (916)", "24K (999)"],
  "White Gold": ["9K (375)", "10K (417)", "14K (585)", "18K (750)"],
  "Rose Gold": ["9K (375)", "10K (417)", "14K (585)", "18K (750)"],
  Silver: ["925 Sterling", "999 Fine Silver"], Platinum: ["950 Platinum", "900 Platinum"],
  Palladium: ["950 Palladium", "500 Palladium"], "Stainless Steel": ["Not applicable"], Other: ["Not specified"],
};
export const finishes = ["Polished", "Brushed", "Matte", "Satin", "Hammered"];
export const gemstones = ["Diamond", "Sapphire", "Ruby", "Emerald", "Pearl", "Amethyst", "Moissanite", "Cubic Zirconia", "Other", "None"];
export const origins = ["Natural", "Lab-grown", "Synthetic", "Treated", "Unknown"];
export const shapes = ["Round Brilliant", "Round", "Oval", "Princess", "Cushion", "Emerald", "Pear", "Marquise", "Radiant", "Heart", "Asscher", "Other"];
export const cuts = ["Excellent", "Very Good", "Good", "Fair", "Poor", "Not graded"];
export const colors = [..."DEFGHIJKLMNOPQRSTUVWXYZ", "Fancy", "Not graded"];
export const clarities = ["FL", "IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1", "I2", "I3", "Not graded"];
export const settings = ["Solitaire", "Prong", "Bezel", "Pavé", "Channel", "Halo", "Cluster", "Tension", "Bar", "Invisible", "Other"];
export const hallmarks = ["375 (9K)", "417 (10K)", "585 (14K)", "750 (18K)", "916 (22K)", "999 (Fine Gold / Silver)", "925 (Sterling Silver)", "950 (Platinum)", "Other"];
export const agencies = ["GIA", "IGI", "HRD", "AGS", "Other"];
export type CertificateMetadata = { name: string; size: number; type: string };
export type ProductJewelleryData = {
  productId: string; metal: string; purity: string; finish: string; gemstone: string; origin: string; carats: string;
  shape: string; cut: string; color: string; clarity: string; stones: string; setting: string;
  weight: string; stoneSize: string; width: string; thickness: string;
  hallmark: string; agency: string; certificateNumber: string; certificate: CertificateMetadata | null;
  sourcing: string; care: string;
};

export function jewelleryDraftKey(productId: string): string {
  return JEWELLERY_DRAFT_PREFIX + productId;
}

export function jewelleryReadyKey(productId: string): string {
  return "sidra-product-jewellery-ready-v1:" + productId;
}

export function emptyJewellery(productId = ""): ProductJewelleryData {
  return { productId, metal: "Yellow Gold", purity: "18K (750)", finish: "Polished", gemstone: "Diamond", origin: "Natural", carats: "", shape: "Round Brilliant", cut: "Excellent", color: "D", clarity: "VS1", stones: "1", setting: "Solitaire", weight: "", stoneSize: "", width: "", thickness: "", hallmark: "", agency: "", certificateNumber: "", certificate: null, sourcing: "", care: "" };
}

export function parseJewelleryDraft(raw: string, productId: string): ProductJewelleryData {
  const result = emptyJewellery(productId);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return result;
    const data = parsed as Record<string, unknown>;
    if (data.productId !== productId) return result;
    const enums = { metal: metals, finish: finishes, gemstone: gemstones, origin: origins, shape: shapes, cut: cuts, color: colors, clarity: clarities, setting: settings, hallmark: ["", ...hallmarks], agency: ["", ...agencies] };
    for (const key of Object.keys(enums) as (keyof typeof enums)[]) if (typeof data[key] === "string" && (enums[key] as readonly string[]).includes(data[key])) result[key] = data[key];
    result.purity = typeof data.purity === "string" && purities[result.metal].includes(data.purity) ? data.purity : purities[result.metal][0];
    for (const key of ["carats", "stones", "weight", "stoneSize", "width", "thickness"] as const) if (typeof data[key] === "string") result[key] = data[key].slice(0, 16);
    for (const key of ["sourcing", "care", "certificateNumber"] as const) if (typeof data[key] === "string") result[key] = data[key].slice(0, key === "certificateNumber" ? 80 : 500);
    if (data.certificate && typeof data.certificate === "object") {
      const file = data.certificate as Record<string, unknown>;
      if (typeof file.name === "string" && file.name.length > 0 && typeof file.size === "number" && file.size > 0 && file.size <= 10 * 1024 * 1024 && ["application/pdf", "image/jpeg", "image/png"].includes(String(file.type))) result.certificate = { name: file.name.slice(0, 255), size: file.size, type: String(file.type) };
    }
  } catch { /* Use an empty jewellery specification form. */ }
  return result;
}

export function positiveMeasurement(value: string, max: number): boolean {
  return /^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(value) && Number.isFinite(Number(value)) && Number(value) > 0 && Number(value) <= max;
}

export function jewelleryIssues(data: ProductJewelleryData, basic: Pick<ProductBasicData, "type" | "category">, hasCertificate: boolean): string[] {
  const issues: string[] = [];
  if (basic.type !== "physical" && basic.type !== "custom") return issues;
  if (!metals.some((metal) => metal === data.metal)) issues.push("Choose a metal type.");
  if (!Object.hasOwn(purities, data.metal) || !purities[data.metal].includes(data.purity)) issues.push("Choose a purity for the selected metal.");
  if (!finishes.includes(data.finish)) issues.push("Choose a finish.");
  if (!gemstones.includes(data.gemstone)) issues.push("Choose a gemstone type.");
  if (!positiveMeasurement(data.weight, 100000)) issues.push("Enter a positive item weight in grams (up to 100000 g).");
  if (basic.category === "Rings" && !positiveMeasurement(data.width, 1000)) issues.push("Enter a positive band width in millimetres.");
  else if (data.width && !positiveMeasurement(data.width, 1000)) issues.push("Enter a valid width in millimetres.");
  if (data.thickness && !positiveMeasurement(data.thickness, 1000)) issues.push("Enter a positive band thickness in millimetres.");
  if (data.gemstone !== "None") {
    if (!origins.includes(data.origin)) issues.push("Choose the gemstone origin.");
    if (!positiveMeasurement(data.carats, 10000)) issues.push("Enter a positive total carat weight (up to 10000 ct).");
    if (!positiveMeasurement(data.stoneSize, 1000)) issues.push("Enter a positive stone size in millimetres.");
    if (!shapes.includes(data.shape)) issues.push("Choose a stone shape.");
    if (!/^[1-9]\d{0,3}$/.test(data.stones) || Number(data.stones) > 1000) issues.push("Enter a stone count from 1 to 1000.");
    if (!settings.includes(data.setting)) issues.push("Choose a setting style.");
    if (data.gemstone === "Diamond" && (!cuts.includes(data.cut) || !colors.includes(data.color) || !clarities.includes(data.clarity))) issues.push("Complete the diamond cut, color and clarity details.");
  }
  if (data.agency || data.certificateNumber.trim() || data.certificate || hasCertificate) {
    if (!agencies.includes(data.agency)) issues.push("Select the certification agency.");
    if (!data.certificateNumber.trim()) issues.push("Enter the certificate number.");
    if (!hasCertificate) issues.push("Select your certificate file again before continuing.");
  }
  return issues;
}
