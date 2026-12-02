/**
 * TEST E2E — changement de mot de passe admin en autonomie
 * node scripts/verify-password-change.cjs
 *
 * 1. Login admin2026 → Paramètres → Profil : UI (2 cartes, pré-remplissage)
 * 2. Changement GUI admin2026 → MdpDeTest-2026! (avec confirmation)
 * 3. Vérifie : ancien refusé, nouveau accepté, session courante intacte
 * 4. Restaure admin2026 (l'utilisatrice ne doit pas être verrouillée)
 */
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.env.AUDIT_BASE || 'https://guinee-site-bea.vercel.app'
const OUT = path.join(__dirname, '..', 'gui-test-screenshots')
const OLD_PWD = 'admin2026'
const NEW_PWD = 'MdpDeTest-2026!'

const results = []
function check(id, ok, detail = '') {
  results.push({ id, ok, detail })
  console.log(`${ok ? '✅' : '❌'} ${id}${detail ? ' — ' + detail : ''}`)
}

async function loginViaApi(ctx, email, password) {
  const res = await ctx.request.post(`${BASE}/api/auth/login`, {
    data: { email, password },
  })
  return res
}

async function main() {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()

  // ---------- 1. GUI : login → Paramètres → Profil ----------
  await page.goto(`${BASE}/login`, { waitUntil: 'load', timeout: 90000 })
  await page.fill('input[type="email"]', 'admin@guineeplus.info')
  await page.fill('input[type="password"]', OLD_PWD)
  await page.click('button[type="submit"]')
  await page.waitForURL('**/dashboard**', { timeout: 60000 })
  check('1.1 login initial', true)

  await page.goto(`${BASE}/dashboard/parametres`, { waitUntil: 'load', timeout: 90000 })
  await page.click('button[role="tab"]:has-text("Profil")')
  await page.waitForTimeout(800)
  const ui = await page.evaluate(() => ({
    prefilledName: (document.querySelector('input[placeholder*="Guinée"], input[placeholder*="guinee"]') || {}).value || '',
    hasPwdCard: !!Array.from(document.querySelectorAll('p')).find((p) => p.textContent.includes('Changer le mot de passe')),
    fields: Array.from(document.querySelectorAll('input[type="password"]')).length,
    toggleBtn: !!Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Afficher')),
  }))
  check('1.2 carte « Changer le mot de passe » présente', ui.hasPwdCard)
  check('1.3 trois champs mot de passe (actuel + nouveau + confirmation)', ui.fields === 3, `${ui.fields} champs`)
  check('1.4 bouton afficher/masquer', ui.toggleBtn)
  check('1.5 profil pré-rempli (nom)', ui.prefilledName.length > 0, `nom = « ${ui.prefilledName} »`)
  await page.screenshot({ path: path.join(OUT, 'pwd-avant.png') })

  // ---------- 2. Changement GUI ----------
  const pwdInputs = page.locator('input[type="password"]')
  await pwdInputs.nth(0).fill(OLD_PWD)
  await pwdInputs.nth(1).fill(NEW_PWD)
  await pwdInputs.nth(2).fill(NEW_PWD)
  await page.click('button:has-text("Changer le mot de passe")')
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(OUT, 'pwd-apres.png') })

  // Session courante toujours valide ?
  const me = await ctx.request.get(`${BASE}/api/admin/me/profile`)
  check('2.1 session courante restée valide après changement', me.ok())

  // ---------- 3. Ancien refusé / nouveau accepté ----------
  const oldTry = await loginViaApi(await browser.newContext(), 'admin@guineeplus.info', OLD_PWD)
  check('3.1 ancien mot de passe refusé', oldTry.status() === 401, `HTTP ${oldTry.status()}`)

  const newTry = await loginViaApi(await browser.newContext(), 'admin@guineeplus.info', NEW_PWD)
  check('3.2 nouveau mot de passe accepté', newTry.status() === 200, `HTTP ${newTry.status()}`)

  // ---------- 4. Restauration admin2026 ----------
  const restoreCtx = await browser.newContext()
  await loginViaApi(restoreCtx, 'admin@guineeplus.info', NEW_PWD)
  const res = await restoreCtx.request.put(`${BASE}/api/admin/me/profile`, {
    data: { currentPassword: NEW_PWD, newPassword: OLD_PWD },
  })
  check('4.1 mot de passe restauré à admin2026', res.ok(), `HTTP ${res.status()}`)
  await restoreCtx.close()
  const finalTry = await loginViaApi(await browser.newContext(), 'admin@guineeplus.info', OLD_PWD)
  check('4.2 connexion admin2026 fonctionnelle', finalTry.status() === 200, `HTTP ${finalTry.status()}`)

  // ---------- 5. Journal d'activité ----------
  const logsCtx = await browser.newContext()
  await loginViaApi(logsCtx, 'admin@guineeplus.info', OLD_PWD)
  const logs = await logsCtx.request.get(`${BASE}/api/admin/me/logs`).then((r) => r.json())
  const hasPwdLog = (logs.items || []).some((l) => l.action === 'PASSWORD_CHANGE')
  check('5.1 journal contient PASSWORD_CHANGE', hasPwdLog)

  const fails = results.filter((r) => !r.ok)
  console.log(`\n=== BILAN : ${results.length - fails.length}/${results.length} OK ===`)
  fs.writeFileSync(path.join(OUT, 'verif-password.json'), JSON.stringify(results, null, 2))
  await browser.close()
  process.exit(fails.length ? 1 : 0)
}

main().catch((e) => {
  console.error('ERREUR SCRIPT', e)
  process.exit(2)
})
