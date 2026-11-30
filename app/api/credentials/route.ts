import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { credentialSchema } from "@/lib/credentials";
import { prisma } from "@/lib/prisma";

// Candidate adds a licence / certification / degree.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "JOBSEEKER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const profile = await prisma.jobSeekerProfile.findUnique({ where: { userId: session.user.id }, select: { id: true } });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const parsed = credentialSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });

  const count = await prisma.credential.count({ where: { jobSeekerId: profile.id } });
  if (count >= 30) return NextResponse.json({ error: "You can add up to 30 entries" }, { status: 400 });

  const credential = await prisma.credential.create({ data: { ...parsed.data, jobSeekerId: profile.id } });
  return NextResponse.json({ credential });
}
