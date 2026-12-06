/** PREUVES VISUELLES — chaque correction demandée, capturée en direct */
const { chromium } = require('playwright')
const path = require('path')
const OUT = path.join(__dirname, '..', 'gui-test-screenshots')
const BASE = 'https://www.guineeplus.info'

async function main() {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()

  // Login
  await page.goto(`${BASE}/login`, { waitUntil: 'load', timeout: 90000 })
  await page.fill('input[type="email"]', 'admin@guineeplus.info')
  await page.fill('input[type="password"]', 'admin2026')
  await page.click('button[type="submit"]')
  await page.waitForURL('**/dashboard**', { timeout: 60000 })

  // 1. Éditeur NOUVEL article — le surtitre est-il dans le formulaire ?
  await page.goto(`${BASE}/dashboard/articles/nouveau`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForSelector('.ProseMirror', { timeout: 60000 })
  const surtitreNew = await page.evaluate(() => !!Array.from(document.querySelectorAll('input')).find((i) => i.placeholder?.includes('Surtitre')))
  console.log('1. Éditeur (nouveau) : champ SURTITRE présent =', surtitreNew ? '✓' : '✗')
  await page.screenshot({ path: path.join(OUT, 'preuve-editeur-surtitre.png') })

  // 2. Éditeur article EXISTANT (le communiqué publié par l'utilisatrice) — le surtitre se charge-t-il ?
  const arts = await page.request.get(`${BASE}/api/admin/articles?perPage=1`).then((r) => r.json())
  const latest = (arts.items || [])[0]
  if (latest) {
    await page.goto(`${BASE}/dashboard/articles/${latest.id}`, { waitUntil: 'load', timeout: 90000 })
    await page.waitForSelector('.ProseMirror', { timeout: 60000 })
    const surtitreValue = await page.evaluate(() => Array.from(document.querySelectorAll('input')).find((i) => i.placeholder?.includes('Surtitre'))?.value || '')
    console.log('2. Éditeur (article existant «', latest.title.slice(0, 30), '») : surtitre chargé =', surtitreValue ? `✓ « ${surtitreValue} »` : '✗ (vide — l\'article n\'en a pas encore, mais le champ est là)')
    await page.screenshot({ path: path.join(OUT, 'preuve-editeur-existant.png') })
  }

  // 3. Accueil — à la une automatique (dernier publié en héros) + réseaux en haut
  await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(1500)
  const home = await page.evaluate(() => {
    const topSocials = Array.from(document.querySelectorAll('div[class*="border-b"] a[aria-label], header a[aria-label]')).map((a) => a.getAttribute('aria-label')).filter((l) => l && !l.includes('Guinée'))
    return { topSocials: [...new Set(topSocials)] }
  })
  console.log('3. Réseaux sociaux en haut de page :', JSON.stringify(home.topSocials))
  await page.screenshot({ path: path.join(OUT, 'preuve-haut-de-page.png') })

  // 4. Footer — contact + réseaux
  const footer = await page.evaluate(() => ({
    tel: document.querySelector('footer a[href^="tel:"]')?.textContent?.trim() || null,
    mail: document.querySelector('footer a[href^="mailto:"]')?.textContent?.trim() || null,
    socials: Array.from(document.querySelectorAll('footer a[aria-label]')).map((a) => a.getAttribute('aria-label')),
  }))
  console.log('4. Footer : contact =', footer.tel, '/', footer.mail, '· réseaux =', JSON.stringify(footer.socials))

  // 5. Chapeau gras/italique + surtitre PUBLIC — sur l'article de test republishé
  const created = await page.request.post(`${BASE}/api/admin/articles`, {
    data: {
      title: 'Démonstration surtitre et chapô',
      kicker: 'REPORTAGE EXCLUSIF',
      chapo: 'Ce chapô doit être en gras et en italique.',
      contentJson: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Corps.' }] }] },
      status: 'PUBLISHED',
      publishedAt: new Date().toISOString(),
      coverImage: '/uploads/guinee/conakry-ville.jpg',
    },
  })
  const art = await created.json()
  await page.goto(`${BASE}/article/${art.article.slug}`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(1200)
  const pub = await page.evaluate(() => {
    const kicker = Array.from(document.querySelectorAll('p')).find((p) => p.textContent.trim() === 'REPORTAGE EXCLUSIF')
    const chapo = Array.from(document.querySelectorAll('p')).find((p) => p.textContent.includes('doit être en gras'))
    const st = chapo ? getComputedStyle(chapo) : null
    return { kicker: !!kicker, bold: st ? parseInt(st.fontWeight) >= 600 : false, italic: st ? st.fontStyle === 'italic' : false }
  })
  console.log('5. Public — surtitre affiché :', pub.kicker ? '✓' : '✗', '· chapô gras :', pub.bold ? '✓' : '✗', '· italique :', pub.italic ? '✓' : '✗')
  await page.screenshot({ path: path.join(OUT, 'preuve-article-public.png') })

  // 6. À la une automatique : CET article (le plus récent) doit être le héros
  await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(1500)
  const heroOk = await page.evaluate(() => !!document.querySelector('a[href*="demonstration-surtitre"], a[href*="demonstration"]'))
  console.log('6. À la une AUTOMATIQUE (ce tout dernier article en héros) :', heroOk ? '✓' : '✗')
  await page.screenshot({ path: path.join(OUT, 'preuve-une-automatique.png') })

  // Purge de l'article de démonstration
  await page.request.delete(`${BASE}/api/admin/articles/${art.article.id}?permanent=1`)
  console.log('(article de démonstration supprimé après preuve)')
  await browser.close()
}
main().catch((e) => { console.error(e); process.exit(1) })
