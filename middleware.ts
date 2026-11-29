import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// Logged-in users who open the home page go straight to their own dashboard.
// (Removed for the static GitHub Pages build — see .github/workflows/pages.yml.)
export async function middleware(req: NextRequest) {
  const token = await getToken({ req });
  if (token?.role === "EMPLOYER") return NextResponse.redirect(new URL("/employer/dashboard", req.url));
  if (token?.role === "JOBSEEKER") return NextResponse.redirect(new URL("/jobseeker/dashboard", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/"] };
