import { NextResponse, type NextRequest } from "next/server"

/**
 * HTTP Basic Auth in front of /admin. Set ADMIN_USER and ADMIN_PASSWORD in the environment.
 * With neither set, /admin is disabled entirely (returns 404) so it can never be left open by accident.
 */
export default function proxy(request: NextRequest) {
  const user = process.env.ADMIN_USER
  const pass = process.env.ADMIN_PASSWORD
  if (!user || !pass) {
    return new NextResponse("Not found", { status: 404 })
  }

  const header = request.headers.get("authorization") || ""
  const [scheme, encoded] = header.split(" ")
  if (scheme === "Basic" && encoded) {
    try {
      const decoded = atob(encoded)
      const idx = decoded.indexOf(":")
      const u = decoded.slice(0, idx)
      const p = decoded.slice(idx + 1)
      if (u === user && p === pass) return NextResponse.next()
    } catch {
      // fall through to 401
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="TopicalMD Admin", charset="UTF-8"' },
  })
}

export const config = {
  matcher: ["/admin/:path*"],
}
