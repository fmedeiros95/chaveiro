import { NextResponse, type NextRequest } from "next/server";
import { isLocalHost } from "@/lib/local-host";

export function proxy(request: NextRequest) {
  if (!isLocalHost(request.headers.get("host"))) {
    return new NextResponse("O Chaveiro só responde em localhost.", { status: 403 });
  }
  return NextResponse.next();
}
