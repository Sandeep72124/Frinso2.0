// middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
]

// Routes that don't require authentication
const PUBLIC_ROUTES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/health',
  '/api/scheduling/trigger',
]

export function middleware(req: NextRequest) {
  const origin = req.headers.get('origin') || ''
  const isAllowedOrigin = ALLOWED_ORIGINS.includes(origin)
  const pathname = req.nextUrl.pathname

  console.log('🔥 MIDDLEWARE:', req.method, pathname)

  /* =========================
     CORS – Preflight (OPTIONS)
     ========================= */
  if (req.method === 'OPTIONS') {
    const res = new NextResponse(null, { status: 200 })

    if (isAllowedOrigin) {
      res.headers.set('Access-Control-Allow-Origin', origin)
      res.headers.set('Access-Control-Allow-Credentials', 'true')
    }

    res.headers.set(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, PATCH, OPTIONS'
    )
    res.headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With'
    )

    return res
  }

  /* =========================
     Skip AUTH for Public Routes
     ========================= */
  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname.startsWith(route))
  
  if (isPublicRoute) {
    console.log('✅ Public route, skipping auth:', pathname)
    const response = NextResponse.next()
    
    if (isAllowedOrigin) {
      response.headers.set('Access-Control-Allow-Origin', origin)
      response.headers.set('Access-Control-Allow-Credentials', 'true')
    }
    
    return response
  }

  /* =========================
     AUTH – JWT Check
     ========================= */
  const tokenFromCookie = req.cookies.get('accessToken')?.value
  const tokenFromHeader = req.headers.get('authorization')?.replace('Bearer ', '')
  const token = tokenFromCookie || tokenFromHeader

  // 🔥 DEBUG LOGS - Ye dekhna hai
  console.log('🍪 Token from cookie:', tokenFromCookie ? 'EXISTS ✅' : 'MISSING ❌')
  console.log('🔑 Token from header:', tokenFromHeader ? 'EXISTS ✅' : 'MISSING ❌')
  console.log('📋 All cookies:', req.cookies.getAll().map(c => c.name).join(', ') || 'NONE')

  if (!token) {
    console.log('❌ NO TOKEN - Returning 401 for:', pathname)
    
    const errorResponse = NextResponse.json(
      { success: false, message: 'Unauthorized - No token provided' },
      { status: 401 }
    )
    
    if (isAllowedOrigin) {
      errorResponse.headers.set('Access-Control-Allow-Origin', origin)
      errorResponse.headers.set('Access-Control-Allow-Credentials', 'true')
    }
    
    return errorResponse
  }

  console.log('✅ Token found, allowing:', pathname)

  /* =========================
     Continue Request with CORS
     ========================= */
  const response = NextResponse.next()

  if (isAllowedOrigin) {
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Access-Control-Allow-Credentials', 'true')
  }

  response.headers.set(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, DELETE, PATCH, OPTIONS'
  )
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With'
  )

  return response
}

export const config = {
  matcher: ['/api/:path*'],
}