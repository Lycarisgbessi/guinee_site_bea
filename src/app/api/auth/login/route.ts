import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { login } from '@/lib/auth'
import { rateLimit } from '@/lib/shared'
import { logActivity } from '@/lib/activity'

/** POST /api/auth/login — connexion au tableau de bord (§6.1) */
export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'anon'
    const rl = rateLimit(`login:${ip}`, 10, 5 * 60_000)
    if (!rl.ok) return NextResponse.json({ error: 'Trop de tentatives. Réessayez dans 5 minutes.' }, { status: 429 })

    const body = await req.json().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    if (!email || !password) return NextResponse.json({ error: 'Email et mot de passe requis.' }, { status: 400 })

    // Compte réellement suspendu : message distinct (les mauvais identifiants
    // gardent un message unique, sans révéler si l'email existe).
    const existing = await db.user.findUnique({ where: { email: email.toLowerCase().trim() }, select: { status: true } })
    if (existing && existing.status !== 'ACTIF') {
      return NextResponse.json({ error: 'Ce compte a été désactivé. Contactez l’administrateur du site.' }, { status: 403 })
    }

    const session = await login(email, password)
    if (!session) {
      return NextResponse.json({ error: 'Email ou mot de passe incorrect.' }, { status: 401 })
    }
    await logActivity('LOGIN', session.email, 'Connexion au tableau de bord')
    return NextResponse.json({ ok: true, user: session })
  } catch (err) {
    // Fail-closed : AUTH_SECRET absent en production → message explicite
    const msg = err instanceof Error && err.message.includes('AUTH_SECRET') ? err.message : 'Erreur serveur.'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
