import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const dashboardFor = (role: unknown) =>
  role === "EMPLOYER" ? "/employer/dashboard" : role === "JOBSEEKER" ? "/jobseeker/dashboard" : "/";

export async function middleware(req: NextRequest) {
  const token = await getToken({ req });
  const { pathname, search } = req.nextUrl;

  // Home page: logged-in users go straight to their own dashboard
  if (pathname === "/") {
    return token ? NextResponse.redirect(new URL(dashboardFor(token.role), req.url)) : NextResponse.next();
  }

  // Everything else matched below needs a login: job listings and data are only for members.
  // After logging in, the user comes back to the page they asked for.
  if (!token) {
    const login = new URL("/auth/login", req.url);
    login.searchParams.set("callbackUrl", pathname + search);
    if (pathname.startsWith("/employer")) login.searchParams.set("role", "employer");
    return NextResponse.redirect(login);
  }

  // Each portal is for its own role
  if (pathname.startsWith("/employer") && token.role !== "EMPLOYER") {
    return NextResponse.redirect(new URL(dashboardFor(token.role), req.url));
  }
  if (pathname.startsWith("/jobseeker") && token.role !== "JOBSEEKER") {
    return NextResponse.redirect(new URL(dashboardFor(token.role), req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/jobseeker/:path*", "/employer/:path*", "/jobs/:path*"] };
