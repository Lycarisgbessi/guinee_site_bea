import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession, hashPassword, verifyPassword } from '@/lib/auth'
import { logActivity } from '@/lib/activity'

// ---------- GET /api/admin/me/profile — profil courant (pré-remplissage) ----------
export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { name: true, email: true, bio: true, avatar: true, role: true },
  })
  if (!user) return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 })
  return NextResponse.json({ profile: user })
}

// ---------- PUT /api/admin/me/profile — profil + mot de passe ----------
export async function PUT(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const user = await db.user.findUnique({ where: { id: session.userId } })
  if (!user) return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 })

  const data: Record<string, string> = {}
  if (typeof body?.name === 'string' && body.name.trim().length >= 2) data.name = body.name.trim()
  if (typeof body?.bio === 'string') data.bio = body.bio
  if (typeof body?.avatar === 'string') data.avatar = body.avatar

  if (body?.newPassword) {
    // 72 caractères : limite interne de bcrypt (au-delà, troncature silencieuse)
    if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || body.newPassword.length > 72) {
      return NextResponse.json(
        { error: 'Le nouveau mot de passe doit contenir entre 8 et 72 caractères.' },
        { status: 400 },
      )
    }
    if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
      return NextResponse.json(
        { error: 'Saisissez votre mot de passe actuel pour en définir un nouveau.' },
        { status: 400 },
      )
    }
    const ok = await verifyPassword(body.currentPassword, user.password)
    if (!ok) return NextResponse.json({ error: 'Mot de passe actuel incorrect.' }, { status: 403 })
    if (await verifyPassword(body.newPassword, user.password)) {
      return NextResponse.json({ error: 'Le nouveau mot de passe est identique à l’actuel.' }, { status: 400 })
    }
    data.password = await hashPassword(body.newPassword)
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Aucune modification fournie.' }, { status: 400 })
  }

  await db.user.update({ where: { id: session.userId }, data })
  await logActivity(data.password ? 'PASSWORD_CHANGE' : 'PROFILE_UPDATE', user.email)
  return NextResponse.json({ ok: true })
}
