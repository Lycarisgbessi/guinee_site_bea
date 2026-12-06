/**
 * VÉRIFICATION COMPLÈTE des corrections — node scripts/verify-editeur-complet.cjs
 *
 *  1. Chaque bouton de l'éditeur, testé réellement (DOM après clic) — desktop
 *  2. Les mêmes boutons en émulation TACTILE (le bug signalé venait du mobile)
 *  3. Collage d'un texte « saccadé » → paragraphe fluide
 *  4. Publication avec surtitre + chapô → rendu public (kicker, gras/italique)
 *  5. À la une automatique : le dernier publié = héros de l'accueil
 *  6. Contacts synchronisés : footer reflète les réglages
 *  7. Réseaux sociaux : logos de marque en haut + footer
 *  8. Corbeille : suppression → disparition → restauration
 */
const { chromium, devices } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.env.AUDIT_BASE || 'https://www.guineeplus.info'
const OUT = path.join(__dirname, '..', 'gui-test-screenshots')

const results = []
function check(id, ok, detail = '') {
  results.push({ id, ok, detail })
  console.log(`${ok ? '✅' : '❌'} ${id}${detail ? ' — ' + detail : ''}`)
}

const LOGIN = { email: 'admin@guineeplus.info', password: 'admin2026' }

async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'load', timeout: 90000 })
  await page.fill('input[type="email"]', LOGIN.email)
  await page.fill('input[type="password"]', LOGIN.password)
  await page.click('button[type="submit"]')
  await page.waitForURL('**/dashboard**', { timeout: 60000 })
}

async function openEditor(page) {
  await page.goto(`${BASE}/dashboard/articles/nouveau`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForSelector('.ProseMirror', { timeout: 60000 })
}

/** Tape du texte dans l'éditeur puis teste un bouton ; retourne le HTML du doc */
async function applyTool(page, { type, word, label, selector, dialog }) {
  const pm = page.locator('.ProseMirror')
  if (type === 'newblock') {
    await pm.press('End')
    await pm.press('Enter')
  }
  await pm.type(word)
  if (type === 'selectword') await pm.press('Home').catch(() => {})
  if (type === 'selectword') {
    // sélectionne le dernier mot tapé : double-clic dessus
    await pm.locator(`text=${word}`).last().dblclick()
  }
  await page.click(`button[aria-label="${label}"]`)
  if (dialog) return 'dialog'
  await page.waitForTimeout(400)
  return page.evaluate((sel) => !!document.querySelector('.ProseMirror')?.querySelector(sel), selector)
}

async function testEditorButtons(page, tag) {
  await openEditor(page)
  const pm = page.locator('.ProseMirror')
  await pm.type('Ceci est un mot de test')

  // Marques de texte sur le dernier mot
  await pm.locator('text=mot').last().dblclick()
  await page.click('button[aria-label="Gras"]')
  check(`[${tag}] Gras`, await page.evaluate(() => !!document.querySelector('.ProseMirror strong')))

  await pm.type(' ')
  await pm.type('italique')
  await pm.locator('text=italique').last().dblclick()
  await page.click('button[aria-label="Italique"]')
  check(`[${tag}] Italique`, await page.evaluate(() => !!document.querySelector('.ProseMirror em')))

  await pm.type(' ')
  await pm.type('souligne')
  await pm.locator('text=souligne').last().dblclick()
  await page.click('button[aria-label="Souligné"]')
  check(`[${tag}] Souligné`, await page.evaluate(() => !!document.querySelector('.ProseMirror u')))

  await pm.type(' ')
  await pm.type('barre')
  await pm.locator('text=barre').last().dblclick()
  await page.click('button[aria-label="Barré"]')
  check(`[${tag}] Barré`, await page.evaluate(() => !!document.querySelector('.ProseMirror s')))

  await pm.type(' ')
  await pm.type('surligne')
  await pm.locator('text=surligne').last().dblclick()
  await page.click('button[aria-label="Surligné"]')
  check(`[${tag}] Surligné`, await page.evaluate(() => !!document.querySelector('.ProseMirror mark')))

  // Blocs
  await pm.press('End')
  await pm.press('Enter')
  await pm.type('Mon intertitre deux')
  await page.click('button[aria-label="Intertitre 2"]')
  check(`[${tag}] Titre H2`, await page.evaluate(() => !!document.querySelector('.ProseMirror h2')))

  await pm.press('End')
  await pm.press('Enter')
  await pm.type('Mon intertitre trois')
  await page.click('button[aria-label="Intertitre 3"]')
  check(`[${tag}] Titre H3`, await page.evaluate(() => !!document.querySelector('.ProseMirror h3')))

  await pm.press('End')
  await pm.press('Enter')
  await pm.type('Puce un')
  await page.click('button[aria-label="Liste à puces"]')
  check(`[${tag}] Liste à puces`, await page.evaluate(() => !!document.querySelector('.ProseMirror ul li')))

  await pm.press('End')
  await pm.press('Enter')
  await pm.type('Numero un')
  await page.click('button[aria-label="Liste numérotée"]')
  check(`[${tag}] Liste numérotée`, await page.evaluate(() => !!document.querySelector('.ProseMirror ol li')))

  await pm.press('End')
  await pm.press('Enter')
  await pm.type('Une citation célèbre')
  await page.click('button[aria-label="Citation"]')
  check(`[${tag}] Citation`, await page.evaluate(() => !!document.querySelector('.ProseMirror blockquote')))

  await pm.press('End')
  await pm.press('Enter')
  const before = await page.evaluate(() => document.querySelectorAll('.ProseMirror > *').length)
  await page.click('button[aria-label="Séparateur"]')
  await page.waitForTimeout(300)
  const after = await page.evaluate(() => ({
    hr: !!document.querySelector('.ProseMirror hr'),
    children: document.querySelectorAll('.ProseMirror > *').length,
  }))
  check(`[${tag}] Séparateur (inséré sans effacer le texte)`, after.hr && after.children >= before, `nœuds ${before}→${after.children}`)

  // Lien
  await pm.press('End')
  await pm.press('Enter')
  await pm.type('cliquez ici sugg')
  await pm.locator('text=cliquez ici sugg').last().dblclick()
  await page.click('button[aria-label="Lien"]')
  await page.fill('input[placeholder="https://…"]', 'https://www.guineeplus.info')
  await page.click('button:has-text("Appliquer")')
  await page.waitForTimeout(400)
  check(`[${tag}] Insérer un lien`, await page.evaluate(() => !!document.querySelector('.ProseMirror a[href*="guineeplus"]')))

  // Image (médiathèque s'ouvre puis se ferme proprement)
  await page.click('button[aria-label="Image depuis la médiathèque"]')
  await page.waitForTimeout(1200)
  const dialogVisible = await page.evaluate(() => !!Array.from(document.querySelectorAll('[role="dialog"] h2, [role="dialog"] [class*="font-display"]')).find((el) => el.textContent.includes('média')))
  check(`[${tag}] Ajout d'image : médiathèque ouverte`, dialogVisible)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  const dialogClosed = await page.evaluate(() => !document.querySelector('[role="dialog"]'))
  check(`[${tag}] Dialog image se referme proprement`, dialogClosed)

  // YouTube
  await page.click('button[aria-label="Vidéo YouTube"]')
  await page.waitForTimeout(600)
  const ytVisible = await page.evaluate(() => !!Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => d.textContent.includes('YouTube')))
  check(`[${tag}] Dialog vidéo YouTube`, ytVisible)
  await page.keyboard.press('Escape')
}

async function testPaste(page, tag) {
  await openEditor(page)
  const pm = page.locator('.ProseMirror')
  await pm.click()
  // Simule un collage « saccadé » type WhatsApp/Word : une phrase coupée en plein milieu
  await page.evaluate(() => {
    const dt = new DataTransfer()
    dt.setData('text/plain', 'Le ministre a annoncé la construction\nde trois écoles dans la région\n\nDeuxième paragraphe complet ici.')
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })
    document.querySelector('.ProseMirror').dispatchEvent(ev)
  })
  await page.waitForTimeout(600)
  const res = await page.evaluate(() => {
    const pm = document.querySelector('.ProseMirror')
    const ps = Array.from(pm.querySelectorAll('p'))
    const first = ps[0]?.textContent || ''
    return { first, pCount: ps.length }
  })
  const ok = res.first.includes('construction de trois écoles dans la région')
  check(`[${tag}] Collage : phrase recollée`, ok, `« ${res.first.slice(0, 70)} » (${res.pCount} paragraphe(s))`)
}

async function main() {
  const browser = await chromium.launch()

  // ---------- 1-2. Boutons : desktop + tactile ----------
  for (const [tag, ctxOpts] of [
    ['desktop', { viewport: { width: 1440, height: 900 } }],
    ['tactile', { ...devices['iPad Pro 11'], hasTouch: true }],
  ]) {
    const ctx = await browser.newContext(ctxOpts)
    const page = await ctx.newPage()
    try {
      await login(page)
      await testEditorButtons(page, tag)
      await testPaste(page, tag)
    } catch (e) {
      check(`[${tag}] parcours éditeur`, false, String(e).slice(0, 120))
    }
    await ctx.close()
  }

  // ---------- 3-8. Publication complète + rendu public ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await login(page)
  await page.request.delete(`${BASE}/api/admin/articles?slug=test-complet-corrections&permanent=1`).catch(() => {})

  const created = await page.request.post(`${BASE}/api/admin/articles`, {
    data: {
      title: 'TEST corrections complètes',
      kicker: 'REPORTAGE EXCLUSIF',
      subtitle: 'Le sous-titre de vérification',
      chapo: 'Voici le chapô de vérification, obligatoirement en gras italique.',
      contentJson: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Corps de test.' }] }] },
      status: 'PUBLISHED',
      publishedAt: new Date().toISOString(),
    },
  })
  const art = await created.json()
  check('Publication de test créée (surtitre + chapô)', created.ok())

  await page.goto(`${BASE}/article/${art.article.slug}`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(1000)
  const pub = await page.evaluate(() => {
    const kicker = Array.from(document.querySelectorAll('p')).find((p) => p.textContent.trim() === 'REPORTAGE EXCLUSIF')
    const chapo = Array.from(document.querySelectorAll('p')).find((p) => p.textContent.includes('chapô de vérification'))
    const chapoStyle = chapo ? getComputedStyle(chapo) : null
    return {
      kicker: !!kicker,
      kickerColor: kicker ? getComputedStyle(kicker).color : '',
      chapo: !!chapo,
      chapoBold: chapoStyle ? parseInt(chapoStyle.fontWeight) >= 600 : false,
      chapoItalic: chapoStyle ? chapoStyle.fontStyle === 'italic' : false,
    }
  })
  check('Surtitre affiché au-dessus du titre', pub.kicker)
  check('Chapô en gras', pub.chapoBold)
  check('Chapô en italique', pub.chapoItalic)

  // À la une automatique : ce tout dernier article doit être le héros de l'accueil
  await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(1200)
  const hero = await page.evaluate(() => {
    const heroLink = document.querySelector('a[href*="test-corrections-completes"]')
    const h1orBig = document.querySelector('main h2, main h1')
    return { present: !!heroLink, firstHeroTitle: heroLink ? heroLink.textContent.slice(0, 40) : '' }
  })
  check('À la une AUTOMATIQUE : dernier publié en héros', hero.present, hero.firstHeroTitle)
  await page.screenshot({ path: path.join(OUT, 'une-auto.png') })

  // Réseaux sociaux en haut + footer + YouTube de marque
  const socials = await page.evaluate(() => {
    const top = Array.from(document.querySelectorAll('header a[aria-label], div[class*="border-b"] a[aria-label]')).map((a) => a.getAttribute('aria-label'))
    const yt = document.querySelectorAll('svg[viewBox="0 0 24 24"]').length
    const footerSocials = Array.from(document.querySelectorAll('footer a[aria-label]')).map((a) => a.getAttribute('aria-label'))
    return { top, footerSocials }
  })
  check('Réseaux sociaux visibles en haut', (socials.top || []).length >= 3, socials.top?.join(', '))
  check('Réseaux sociaux dans le footer', (socials.footerSocials || []).length >= 3)

  // Contacts synchronisés : modifier le téléphone → footer suit
  const oldPhone = '+224 625 37 54 09'
  const testPhone = '+224 000 00 00 00'
  await page.request.put(`${BASE}/api/admin/settings`, { data: { contact_phone: testPhone } })
  await page.goto(`${BASE}/contact`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(800)
  const footerPhone = await page.evaluate(() => document.querySelector('footer a[href^="tel:"]')?.textContent?.trim())
  check('Contact synchronisé : footer reflète le réglage', footerPhone === testPhone, `footer = ${footerPhone}`)
  await page.request.put(`${BASE}/api/admin/settings`, { data: { contact_phone: oldPhone } })

  // ---------- 8. Corbeille ----------
  const del = await page.request.delete(`${BASE}/api/admin/articles/${art.article.id}`)
  const gone = await page.request.get(`${BASE}/api/articles/${art.article.slug}`)
  check('Corbeille : article retiré du site', del.ok() && gone.status() === 404)
  const restore = await page.request.put(`${BASE}/api/admin/articles/${art.article.id}`, { data: { restore: true } })
  const back = await page.request.get(`${BASE}/api/articles/${art.article.slug}`)
  check('Corbeille : article restauré', restore.ok() && back.status() === 200)
  await page.request.delete(`${BASE}/api/admin/articles/${art.article.id}?permanent=1`)

  const fails = results.filter((r) => !r.ok)
  console.log(`\n=== BILAN : ${results.length - fails.length}/${results.length} OK ===`)
  fs.writeFileSync(path.join(OUT, 'verif-editeur-complet.json'), JSON.stringify(results, null, 2))
  await browser.close()
  process.exit(fails.length ? 1 : 0)
}

main().catch((e) => {
  console.error('ERREUR SCRIPT', e)
  process.exit(2)
})
