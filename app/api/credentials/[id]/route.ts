import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { credentialSchema } from "@/lib/credentials";
import { prisma } from "@/lib/prisma";

async function ownCredential(id: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "JOBSEEKER") return null;
  const credential = await prisma.credential.findUnique({ where: { id }, include: { jobSeeker: { select: { userId: true } } } });
  return credential && credential.jobSeeker.userId === session.user.id ? credential : null;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const credential = await ownCredential(params.id);
  if (!credential) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = credentialSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });

  const updated = await prisma.credential.update({
    where: { id: credential.id },
    data: parsed.data,
  });
  return NextResponse.json({ credential: updated });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const credential = await ownCredential(params.id);
  if (!credential) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.credential.delete({ where: { id: credential.id } });
  return NextResponse.json({ ok: true });
}
