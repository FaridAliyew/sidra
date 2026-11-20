import { NextResponse } from "next/server";

const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = body?.email?.trim();

    if (!email) {
      return NextResponse.json({ message: "E-poçt ünvanı daxil edilməlidir" }, { status: 400 });
    }

    const res = await fetch(`${USER_API}/api/v1/home/newsletter/subscribe`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email }),
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 200 || res.status === 201) {
      return NextResponse.json(
        { message: data.message || "Bülletenimizə uğurla abunə oldunuz!" },
        { status: 200 }
      );
    }

    if (res.status === 409) {
      return NextResponse.json(
        { message: data.message || "Bu e-poçt ünvanı artıq abunə olub." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: data.message || "Xəta baş verdi. Zəhmət olmasa bir az sonra yenidən cəhd edin." },
      { status: res.status }
    );
  } catch (err: any) {
    return NextResponse.json(
      { message: err?.message || "Serverlə əlaqə yaradılarkən xəta baş verdi" },
      { status: 500 }
    );
  }
}
