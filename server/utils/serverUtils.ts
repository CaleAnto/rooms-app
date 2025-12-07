import jwt from 'jsonwebtoken'
import { H3Event, getHeader, createError } from 'h3'

type UserPayload = {
  sub?: string
  email?: string
  role?: 'employee' | 'manager' | string
  [k: string]: any
}

export function decodeJWT(token: string | null | undefined): UserPayload | null {
  if (!token) return null
  try {
    const secret = process.env.SUPABASE_JWT_SECRET
    if (!secret) throw new Error('SUPABASE_JWT_SECRET not set')

    const raw = token.startsWith('Bearer ') ? token.split(' ')[1] : token
    const payload: any = jwt.verify(raw, secret)

    // Берем роль из user_metadata или raw_user_meta_data
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.user_metadata?.role || payload.raw_user_meta_data?.role || 'employee',
      ...payload,
    }
  } catch (err) {
    return null
  }
}

function extractAuthHeaderFromEvent(event: H3Event): string | null {
  const headerViaGetHeader = getHeader(event, 'authorization')
  if (headerViaGetHeader) return Array.isArray(headerViaGetHeader) ? headerViaGetHeader[0] : String(headerViaGetHeader)
    
  const rawHeaders = event.req?.headers || event.node?.req?.headers
  if (rawHeaders) {
    const auth = rawHeaders.authorization || rawHeaders.Authorization
    if (auth) return Array.isArray(auth) ? auth[0] : String(auth)
  }

  // @ts-ignore
  const maybeReq = event.node?.req
  if (maybeReq && typeof maybeReq.headers?.get === 'function') {
    // @ts-ignore
    const v = maybeReq.headers.get('authorization')
    if (v) return v
  }

  return null
}

export function getUserFromEvent(event: H3Event) {
  const authHeader = extractAuthHeaderFromEvent(event)
  if (!authHeader) return null

  const payload = decodeJWT(authHeader)
  if (!payload) return null

  return {
    sub: payload.sub,
    role: payload.user_metadata?.role || payload.role,
    email: payload.email
  }
}

export function requireRole(user: UserPayload | null, role: 'employee' | 'manager') {
  if (!user || user.role !== role) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }
  return user
}

export function requireAnyRole(user: UserPayload | null, roles: Array<'employee' | 'manager'>) {
  if (!user || !roles.includes(user.role as any)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }
  return user
}
