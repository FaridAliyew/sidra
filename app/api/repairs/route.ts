import { NextResponse } from "next/server";

const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authentication required", message: "Zəhmət olmasa daxil olun" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { serviceType, itemDescription, storeLocation, appointmentDate } = body;

    if (!serviceType || !itemDescription) {
      return NextResponse.json(
        { error: "Validation error", message: "Xidmət növü və məmulat təsviri tələb olunur" },
        { status: 400 }
      );
    }

    const res = await fetch(`${USER_API}/api/v1/repairs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        serviceType: serviceType || "GENERAL_REPAIR",
        itemDescription: itemDescription.trim(),
        storeLocation: storeLocation || "Port Baku Mall",
        appointmentDate: appointmentDate || new Date(Date.now() + 86400000).toISOString(),
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(
        {
          error: data.message || "Xidmət sifarişi yaradıla bilmədi",
          details: data.details,
        },
        { status: res.status }
      );
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server xətası baş verdi" },
      { status: 500 }
    );
  }
}
