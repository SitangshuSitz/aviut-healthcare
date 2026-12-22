import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX } from "@/lib/limits";
import { confirmVerificationCode } from "@/lib/verify-email";

const schema = z.object({
  email: z.string().trim().toLowerCase().max(MAX.email).email(),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter the 6-digit code" }, { status: 400 });

  const result = await confirmVerificationCode(parsed.data.email, parsed.data.code);
  if (result === "ok") return NextResponse.json({ ok: true });
  return NextResponse.json(
    { error: result === "wrong" ? "That code isn't right. Please check it and try again." : "This code has expired. Please ask for a new one." },
    { status: 400 },
  );
}
