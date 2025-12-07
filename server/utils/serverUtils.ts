import jwt from 'jsonwebtoken'
import { H3Event, getHeader, createError } from 'h3'

export type UserPayload = {
  sub?: string
  email: string
  role: 'employee' | 'manager'
  [k: string]: any
}

export function decodeJWT(token: string | null | undefined): UserPayload | null {
  if (!token) return null
  try {
    const secret = process.env.SUPABASE_JWT_SECRET
    if (!secret) throw new Error('SUPABASE_JWT_SECRET not set')

    const raw = token.startsWith('Bearer ') ? token.split(' ')[1] : token
    const payload: any = jwt.verify(raw, secret)

    console.log('Decoded JWT payload:', payload)

    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.user_metadata?.role || 'employee',
      ...payload,
    }
  } catch (err) {
    return null
  }
}


function extractAuthHeaderFromEvent(event: H3Event): string | null {
  const header = getHeader(event, 'authorization')
  if (header) return Array.isArray(header) ? header[0] : String(header)

  const rawHeaders = event.req?.headers || event.node?.req?.headers
  if (rawHeaders) {
    const auth = rawHeaders.authorization || rawHeaders.Authorization
    if (auth) return Array.isArray(auth) ? auth[0] : String(auth)
  }

  return null
}

export async function getUserFromEvent(event: H3Event) {
  const authHeader = extractAuthHeaderFromEvent(event)
  if (!authHeader) return null

  const token = authHeader.replace('Bearer ', '')

  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null

  return {
    sub: user.id,
    email: user.email!,
    role: user.user_metadata?.role || 'employee',
    ...user
  }
}

export function requireRole(user: any, role: 'employee' | 'manager') {
  const actualRole = user.role === 'employee' || user.role === 'manager'
    ? user.role
    : user.user_metadata?.role

  if (!user || actualRole !== role) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }
  return user
}

export function requireAnyRole(user: any, roles: Array<'employee' | 'manager'>) {
  if (!user) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  const actualRole =
    user.role === 'employee' || user.role === 'manager'
      ? user.role
      : user.user_metadata?.role

  if (!actualRole || !roles.includes(actualRole)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  return user
}

