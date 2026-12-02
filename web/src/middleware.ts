import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = 'upc_session';

/** Sin cookie de sesión no se entra a la app; con sesión no tiene sentido ver el login. */
export function middleware(req: NextRequest) {
  const hasSession = req.cookies.has(SESSION_COOKIE);
  const isLogin = req.nextUrl.pathname === '/login';
  if (!hasSession && !isLogin) return NextResponse.redirect(new URL('/login', req.url));
  if (hasSession && isLogin && !req.nextUrl.searchParams.has('reason')) {
    return NextResponse.redirect(new URL('/products', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
