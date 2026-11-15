import { HomeData } from "./types";

const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export async function fetchHomeData(): Promise<HomeData | null> {
  // If running in browser, first try Next.js internal API route to bypass any CORS restriction
  if (typeof window !== "undefined") {
    try {
      const internalRes = await fetch("/api/home");
      if (internalRes.ok) {
        return await internalRes.json();
      }
    } catch {}
  }

  // Direct fetch (server-side or direct API)
  try {
    const res = await fetch(`${USER_API}/api/v1/home`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.productResponse || null;
  } catch (err) {
    console.error("fetchHomeData network error:", err);
    return null;
  }
}
