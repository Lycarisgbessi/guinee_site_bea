import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const runtime = 'nodejs'

/**
 * GET /api/media/[id] — sert un média stocké en base (repli sans Cloudinary).
 * Les blobs sont immuables : cache public longue durée.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const blob = await db.mediaBlob.findUnique({ where: { id } }).catch(() => null)
  if (!blob) return NextResponse.json({ error: 'Média introuvable' }, { status: 404 })

  const body = new Uint8Array(blob.data)
  return new Response(body, {
    headers: {
      'Content-Type': blob.mime,
      'Content-Length': String(body.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Access-Control-Allow-Origin': '*',
    },
  })
}
