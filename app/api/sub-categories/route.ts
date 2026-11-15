import { NextResponse } from "next/server";

const SELLER_API = process.env.NEXT_PUBLIC_SELLER_API_URL || "https://seller-api.sidra.gold";

export async function GET() {
  try {
    const res = await fetch(`${SELLER_API}/api/v1/sub-category`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return NextResponse.json([], { status: res.status });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json([], { status: 500 });
  }
}
