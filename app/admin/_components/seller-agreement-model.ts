export const agreementSections = [
  { title: "Services Provided by SIDRA", summary: "Marketplace services, tools and support we provide to sellers.", text: "Sample section: seller tools include catalogue management, order processing, storefront administration and support. The connected agreement service will provide the authoritative service terms." },
  { title: "Restriction, Suspension and Termination", summary: "Cases, process and your rights to appeal.", text: "Sample section: account restrictions show their reason and related reference. Sellers can prepare an appeal with an explanation and supporting documents. No live restriction or appeal is created in this demo." },
  { title: "Fees and How They May Change", summary: "All applicable fees, taxes and change process.", text: "Sample section: the design shows an 8% marketplace commission and 1.8% payment processing fee. These are demonstration settings; the authoritative agreement determines applicable fees and notice requirements." },
  { title: "Ranking & Recommendation Parameters", summary: "How products are ranked and the role of paid placement.", text: "Sample section: product relevance, listing information and promotional placements may be described in the live ranking policy. This interface does not change product ranking or purchase advertising." },
  { title: "Seller Payout Timing and SLA", summary: "Settlement timing, holds and payout process.", text: "Sample section: payout schedules, eligibility checks and holds are presented in Finance & Payouts. The live payment service supplies the actual payout status and schedule." },
  { title: "Internal Communication System", summary: "How the system works and what is considered official notice.", text: "Sample section: agreement notices and support cases are displayed in the seller account. Messages prepared here remain local drafts and are not sent." },
  { title: "Agreement Storage and Access", summary: "Where the agreement is kept and how to access it later.", text: "Sample section: current and previous versions are available from this page. Downloads in this demo are sample documents and do not represent a signed or accepted agreement." },
  { title: "Consumer Withdrawal / Returns", summary: "Withdrawal period and seller responsibilities.", text: "Sample section: the connected policy service supplies applicable return terms. Use Returns & Refunds to review return requests and record inspection drafts." },
  { title: "Intellectual Property and Complaints", summary: "Takedown, objection process and reinstatement timeline.", text: "Sample section: a complaint can include a case reference and related listing. A response may include an explanation and supporting evidence. This demo does not submit complaints or reinstate listings." },
  { title: "Data Access After Termination", summary: "Access to your data after the agreement ends.", text: "Sample section: the live agreement defines data export and access arrangements. This sample page cannot terminate an account or change access permissions." },
];
export const AGREEMENT_CASE_KEY = "sidra-agreement-case-draft-v1";
export type AgreementCase = { category: "appeal" | "support"; message: string; at: string };
export function parseAgreementCase(raw: string): AgreementCase | null { try { const data = JSON.parse(raw); return data && ["appeal", "support"].includes(data.category) && typeof data.message === "string" && data.message.trim() && typeof data.at === "string" && Number.isFinite(Date.parse(data.at)) ? { category: data.category, message: data.message.slice(0, 2000), at: data.at } : null; } catch { return null; } }
export function agreementPdf(version: "current" | "previous") {
  const lines = ["SIDRA - SAMPLE SELLER AGREEMENT", `Version: ${version === "current" ? "v2.3 (current sample)" : "v2.1 (previous sample)"}`, "Demonstration document - not a signed or authoritative agreement.", "", "Sample fee schedule: commission 8% (excluding VAT), processing 1.8%.", "Shipping varies by carrier. Optional services may have separate fees.", ""];
  for (const [index, section] of agreementSections.entries()) { lines.push(`${index + 1}. ${section.title}`, section.summary, ""); }
  lines.push("No acceptance, restriction, fee change or legal commitment is created", "by viewing or downloading this sample. Connect the agreement service", "to obtain the authoritative agreement and acceptance record.");
  const escape = (text: string) => text.replace(/[^\x20-\x7E]/g, " ").replace(/([\\()])/g, "\\$1");
  const stream = `BT /F1 10 Tf 13 TL 42 800 Td ${lines.map((line) => `(${escape(line)}) Tj T*`).join("\n")} ET`;
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdf;
}
