import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth;
  const role = req.auth?.user?.role;

  // Public routes
  if (pathname === "/" || pathname === "/login") {
    if (isLoggedIn) {
      if (role === "ADMIN") return NextResponse.redirect(new URL("/admin", req.url));
      if (role === "STUDENT") return NextResponse.redirect(new URL("/student", req.url));
    }
    return NextResponse.next();
  }

  // Admin routes
  if (pathname.startsWith("/admin")) {
    if (!isLoggedIn) return NextResponse.redirect(new URL("/login", req.url));
    if (role !== "ADMIN") return NextResponse.redirect(new URL("/unauthorized", req.url));
    return NextResponse.next();
  }

  // Student routes
  if (pathname.startsWith("/student")) {
    if (!isLoggedIn) return NextResponse.redirect(new URL("/login", req.url));
    if (role !== "STUDENT") return NextResponse.redirect(new URL("/unauthorized", req.url));
    return NextResponse.next();
  }

  // Attendance route - allow both logged in and not logged in
  if (pathname.startsWith("/attendance")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api")) return NextResponse.next();

  if (!isLoggedIn && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|uploads).*)"],
};
