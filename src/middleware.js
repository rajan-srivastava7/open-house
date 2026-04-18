import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth'; 
import { validatePlanSelection } from './lib/plan-utils';

export async function middleware(req) {
  const path = req.nextUrl.pathname;
  const searchParams= req.nextUrl.searchParams

  if (path === "/signup") {
    const planType = searchParams.get("plan")
    const billingCycle = searchParams.get("billing")

    const validation = validatePlanSelection(planType, billingCycle)

    if (!validation.isValid) {
      const pricingUrl = new URL("/#pricing", req.url)
      return NextResponse.redirect(pricingUrl)
    }
  }

  
  if (path.startsWith('/api/auth/') || path === '/') {
    return NextResponse.next();
  }
  
  if (path.startsWith('/api/webhooks')) {
    return NextResponse.next();
  }

 if (path.startsWith('/api/guest')) {
    return NextResponse.next();
  }

  if (path.startsWith('/api/')) {
   const token = req.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return new NextResponse(
        JSON.stringify({ success: false, message: 'Authentication required: No token provided.' }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      );
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return new NextResponse(
        JSON.stringify({ success: false, message: 'Authentication failed: Invalid token.' }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      );
    }
    
    if (path.startsWith('/api/admin') && payload.role !== 'admin') {
      return new NextResponse(
        JSON.stringify({ success: false, message: 'Authorization failed: Admin access required.' }),
        { status: 403, headers: { 'content-type': 'application/json' } }
      );
    }
    
    if (path.startsWith('/api/agent') && payload.role !== 'agent') {
      return new NextResponse(
        JSON.stringify({ success: false, message: 'Authorization failed: Agent access required.' }),
        { status: 403, headers: { 'content-type': 'application/json' } }
      );
    }

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-user-id', payload.id);
    requestHeaders.set('x-user-email', payload.email);
    requestHeaders.set('x-user-role', payload.role);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
    