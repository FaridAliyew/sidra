import { NextResponse } from "next/server";

const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export async function GET() {
  try {
    const res = await fetch(`${USER_API}/api/v1/brands`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return NextResponse.json({ total: 0, groups: [] }, { status: res.status });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ total: 0, groups: [], error: err.message }, { status: 500 });
  }
}
