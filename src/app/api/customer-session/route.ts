import { NextResponse } from "next/server";

const COOKIE_NAME = "tableside_session";

export async function GET(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader.match(new RegExp(`${COOKIE_NAME}=([^;]+)`));

  if (!match) {
    return NextResponse.json({ session: null });
  }

  try {
    const session = JSON.parse(decodeURIComponent(match[1]));
    return NextResponse.json({ session });
  } catch {
    return NextResponse.json({ session: null });
  }
}

export async function POST(request: Request) {
  const session = await request.json();
  const response = NextResponse.json({ ok: true });

  response.cookies.set(COOKIE_NAME, encodeURIComponent(JSON.stringify(session)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
