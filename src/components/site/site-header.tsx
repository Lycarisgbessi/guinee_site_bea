'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Archive,
  ArrowRight,
  BookOpen,
  Cpu,
  GraduationCap,
  Globe2,
  HeartPulse,
  Info,
  Landmark,
  LayoutGrid,
  Leaf,
  Mail,
  Map as MapIcon,
  Menu,
  Newspaper,
  Palette,
  Play,
  Search,
  Shield,
  Tags,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { siteMonogram } from '@/lib/shared'
import { ThemeToggle } from './theme-toggle'
import { CommandPalette } from './command-palette'
import { FacebookIcon, InstagramIcon, LinkedInIcon, XIcon, YouTubeIcon } from './social-icons'

export interface HeaderCategory {
  name: string
  slug: string
  color?: string | null
  description?: string | null
  count?: number
  latest?: { title: string; slug: string; image?: string | null }[]
}

interface HeaderSocial {
  facebook?: string
  twitter?: string
  instagram?: string
  linkedin?: string
  youtube?: string
}

const EASE = [0.21, 0.47, 0.32, 0.98] as const

/* Icône de rubrique : déduite du nom/slug (aucune configuration requise) */
function categoryIcon(
  name: string,
  slug: string,
): ComponentType<{ className?: string; style?: React.CSSProperties }> {
  const key = `${name} ${slug}`.toLowerCase()
  if (/polit|institution|justice|assembl/.test(key)) return Landmark
  if (/\u00e9con|econ|entreprise|affaire|finance|business/.test(key)) return TrendingUp
  if (/soci\u00e9t|socie|societe|soci\u00e9/.test(key)) return Users
  if (/cultur|art|musique|litt\u00e9r/.test(key)) return Palette
  if (/sport/.test(key)) return Trophy
  if (/intern|monde|g\u00e9opol|afrique|r\u00e9gion/.test(key)) return Globe2
  if (/sant\u00e9|sante|m\u00e9dic/.test(key)) return HeartPulse
  if (/environnement|nature|climat|agri/.test(key)) return Leaf
  if (/tech|num\u00e9ri|science/.test(key)) return Cpu
  if (/\u00e9duc|educ|formation|\u00e9cole/.test(key)) return GraduationCap
  if (/s\u00e9cur|d\u00e9fense|fense/.test(key)) return Shield
  if (/m\u00e9dia|media|presse/.test(key)) return Newspaper
  return BookOpen
}

/* ------------------------------------------------------------------ */
/* Item de rubrique du nav desktop : hover JS (délai de grâce) +       */
/* méga-panel animé (Framer Motion) avec vignettes d'articles.         */
/* ------------------------------------------------------------------ */
function CategoryNavItem({ category, active }: { category: HeaderCategory; active: boolean }) {
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const enter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpen(true)
  }
  const leave = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpen(false), 170)
  }
  useEffect(() => () => void (closeTimer.current && clearTimeout(closeTimer.current)), [])

  const hasPanel = Boolean(category.description || (category.latest && category.latest.length > 0))
  const accent = category.color || 'var(--brand)'

  return (
    <div className="relative shrink-0" onMouseEnter={enter} onMouseLeave={leave}>
      <Link
        href={`/rubrique/${category.slug}`}
        className={`block rounded-sm px-2.5 py-2 text-[13px] font-medium transition-colors ${
          active || open ? 'text-foreground' : 'text-foreground/75'
        }`}
        onFocus={enter}
        onBlur={leave}
        aria-haspopup={hasPanel || undefined}
        aria-expanded={hasPanel ? open : undefined}
      >
        {category.name}
        {/* Trait d'accent animé (couleur de la rubrique) */}
        <span
          className="absolute inset-x-3 bottom-0 h-0.5 origin-left rounded-full transition-transform duration-300 ease-out"
          style={{ background: accent, transform: open ? 'scaleX(1)' : 'scaleX(0)' }}
          aria-hidden="true"
        />
      </Link>
      {hasPanel && (
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.99 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="absolute left-1/2 top-full z-50 hidden w-[560px] -translate-x-1/2 pt-3 xl:block"
              role="menu"
              aria-label={`Rubrique ${category.name}`}
            >
              <div className="overflow-hidden rounded-lg border border-border/70 bg-background shadow-[0_24px_60px_-24px_rgba(0,0,0,0.4)]">
                {/* Signature tricolore en tête de panel */}
                <div className="tri-bar h-[3px]" aria-hidden="true" />
                <div className="grid grid-cols-[1fr_1.35fr]">
                  {/* Colonne description */}
                  <div className="border-r border-border/60 bg-secondary/30 p-5">
                    <p className="eyebrow flex items-center gap-2" style={{ color: accent }}>
                      {(() => {
                        const Icon = categoryIcon(category.name, category.slug)
                        return <Icon className="h-4 w-4" aria-hidden="true" />
                      })()}
                      {category.name}
                    </p>
                    {category.description && (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{category.description}</p>
                    )}
                    {typeof category.count === 'number' && (
                      <p className="mt-3 text-[11.5px] uppercase tracking-wider text-muted-foreground/80">
                        {category.count} article{category.count > 1 ? 's' : ''} publié{category.count > 1 ? 's' : ''}
                      </p>
                    )}
                    <Link
                      href={`/rubrique/${category.slug}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground transition-colors hover:text-brand"
                    >
                      Voir la rubrique <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  {/* Colonne derniers articles avec vignettes */}
                  <motion.div
                    className="p-4"
                    initial="hidden"
                    animate="show"
                    variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.08 } } }}
                  >
                    <p className="eyebrow px-1 pb-2 text-muted-foreground">Derniers articles</p>
                    {(category.latest ?? []).map((a) => (
                      <motion.div
                        key={a.slug}
                        variants={{
                          hidden: { opacity: 0, x: 12 },
                          show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE } },
                        }}
                      >
                        <Link
                          href={`/article/${a.slug}`}
                          className="group flex items-center gap-3 rounded-md p-1.5 transition-colors hover:bg-secondary/60"
                        >
                          {a.image ? (
                             
                            <img
                              src={a.image}
                              alt=""
                              loading="lazy"
                              className="h-11 w-16 shrink-0 rounded-sm object-cover"
                            />
                          ) : (
                            <span className="h-11 w-16 shrink-0 rounded-sm bg-secondary" aria-hidden="true" />
                          )}
                          <span className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground/85 transition-colors group-hover:text-brand">
                            {a.title}
                          </span>
                        </Link>
                      </motion.div>
                    ))}
                    {!category.latest?.length && (
                      <p className="px-1 py-2 text-[13px] text-muted-foreground">Aucun article pour le moment.</p>
                    )}
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Lien simple du nav (À propos, Contact) — soulignement tricolore     */
/* ------------------------------------------------------------------ */
function SimpleNavLink({ href, label, active, className = '' }: { href: string; label: string; active: boolean; className?: string }) {
  return (
    <Link
      href={href}
      className={`group relative block rounded-sm px-2.5 py-2 text-[13px] font-medium transition-colors hover:text-foreground ${className} ${
        active ? 'text-brand' : 'text-foreground/75'
      }`}
    >
      {label}
      <span
        className="absolute inset-x-3 bottom-0 h-0.5 origin-left scale-x-0 rounded-full tri-gradient transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-within:scale-x-100"
        aria-hidden="true"
      />
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/* Menu « Explorer » : pages transversales du site (rubriques,          */
/* archives, mots-clés, plan, newsletter) dans un panneau animé.        */
/* ------------------------------------------------------------------ */
const EXPLORER_LINKS = [
  { href: '/rubriques', label: 'Toutes les rubriques', desc: 'Le sommaire éditorial complet', Icon: LayoutGrid },
  { href: '/archives', label: 'Archives', desc: 'Parcourir par date et rubrique', Icon: Archive },
  { href: '/tags', label: 'Mots-clés', desc: 'Explorer par sujet', Icon: Tags },
  { href: '/plan-du-site', label: 'Plan du site', desc: 'Vue d’ensemble de la plateforme', Icon: MapIcon },
  { href: '/newsletter', label: 'Newsletter', desc: 'Recevoir nos enquêtes par email', Icon: Mail },
  { href: '/a-propos', label: 'À propos', desc: 'La charte et l’équipe de la rédaction', Icon: Info },
  { href: '/contact', label: 'Contact', desc: 'Nous écrire ou proposer un sujet', Icon: Mail },
]

function ExplorerNavItem({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const enter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpen(true)
  }
  const leave = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpen(false), 170)
  }
  useEffect(() => () => void (closeTimer.current && clearTimeout(closeTimer.current)), [])

  return (
    <div className="relative shrink-0" onMouseEnter={enter} onMouseLeave={leave}>
      <button
        className={`block rounded-sm px-2.5 py-2 text-[13px] font-medium transition-colors ${
          active || open ? 'text-foreground' : 'text-foreground/75'
        }`}
        onFocus={enter}
        onBlur={leave}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        Explorer
        <span
          className="absolute inset-x-3 bottom-0 h-0.5 origin-left rounded-full tri-gradient transition-transform duration-300 ease-out"
          style={{ transform: open ? 'scaleX(1)' : 'scaleX(0)' }}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.99 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="absolute left-1/2 top-full z-50 hidden w-[340px] -translate-x-1/2 pt-3 xl:block"
            role="menu"
            aria-label="Explorer le site"
          >
            <div className="overflow-hidden rounded-lg border border-border/70 bg-background shadow-[0_24px_60px_-24px_rgba(0,0,0,0.4)]">
              <div className="tri-bar h-[3px]" aria-hidden="true" />
              <motion.div
                className="p-2"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.06 } } }}
              >
                {EXPLORER_LINKS.map(({ href, label, desc, Icon }) => (
                  <motion.div
                    key={href}
                    variants={{
                      hidden: { opacity: 0, x: 12 },
                      show: { opacity: 1, x: 0, transition: { duration: 0.32, ease: EASE } },
                    }}
                  >
                    <Link
                      href={href}
                      className="group flex items-start gap-3 rounded-md p-2.5 transition-colors hover:bg-secondary/60"
                    >
                      <span
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-secondary transition-all duration-300 group-hover:bg-brand/10"
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4 text-foreground/70 transition-colors group-hover:text-brand" />
                      </span>
                      <span>
                        <span className="block text-[13.5px] font-semibold text-foreground/90 transition-colors group-hover:text-brand">
                          {label}
                        </span>
                        <span className="block text-[12px] text-muted-foreground">{desc}</span>
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function SiteHeader({
  siteName,
  slogan,
  categories,
  today,
  logoUrl,
  social,
}: {
  siteName: string
  slogan: string
  categories: HeaderCategory[]
  today: string
  logoUrl?: string
  social?: HeaderSocial
}) {
  const monogram = siteMonogram(siteName)
  const [open, setOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    const raf = requestAnimationFrame(onScroll)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  // Ferme le menu à la navigation
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setOpen(false)
      setPaletteOpen(false)
    })
    return () => cancelAnimationFrame(raf)
  }, [pathname])

  // Raccourci global ⌘K / Ctrl+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const mobileItem = {
    hidden: { opacity: 0, x: -14 },
    show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE } },
  }

  return (
    <>
      {/* Barre tricolore signature (rouge → or → vert) */}
      <div className="tri-bar h-[3px]" aria-hidden="true" />
      {/* Barre supérieure */}
      <div className="hidden border-b border-border/60 bg-secondary/40 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          <span>{today}</span>
          <span className="font-display italic normal-case tracking-normal">{slogan}</span>
          <div className="flex items-center gap-3">
            {/* Réseaux sociaux — bien visibles en tête de page, aux couleurs de marque */}
            {social && (
              <div className="flex items-center gap-1.5 normal-case tracking-normal">
                {([
                  ['Facebook', social.facebook, FacebookIcon],
                  ['X / Twitter', social.twitter, XIcon],
                  ['Instagram', social.instagram, InstagramIcon],
                  ['LinkedIn', social.linkedin, LinkedInIcon],
                  ['YouTube', social.youtube, YouTubeIcon],
                ] as const).filter(([, href]) => href).map(([label, href, Icon]) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-foreground/70 transition-all hover:-translate-y-0.5 hover:text-[color:var(--brand)]"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            )}
            <Link href="/dashboard" className="transition-colors hover:text-foreground">
              Espace rédaction
            </Link>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 overflow-x-clip border-b border-border/60 backdrop-blur-md transition-all duration-300 ${
          scrolled ? 'bg-background/95 shadow-[0_2px_24px_-10px_rgba(0,0,0,0.22)]' : 'bg-background/85'
        }`}
      >
        <div
          className={`mx-auto flex max-w-6xl items-center gap-4 px-4 transition-all duration-300 md:px-6 ${
            scrolled ? 'scale-y-[0.96]' : ''
          }`}
          style={{ transformOrigin: 'top' }}
        >
          {/* Menu mobile */}
          <button
            className="inline-flex h-10 w-10 items-center justify-center transition-transform active:scale-90 md:hidden"
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Logo (image personnalisée si définie dans les paramètres, sinon monogramme).
              Chip blanc : le logo officiel a un fond blanc, il reste lisible en mode sombre. */}
          <Link href="/" className="flex items-center gap-2.5 py-2" aria-label={`${siteName} — Accueil`}>
            {logoUrl ? (
              <span className="flex items-center rounded-lg bg-white px-2 py-1 shadow-[0_1px_6px_rgba(0,0,0,0.10)] ring-1 ring-black/5">
                <img src={logoUrl} alt={`${siteName} — logo`} className="h-10 w-auto max-w-[210px] object-contain" />
              </span>
            ) : (
              <span
                className="flex h-9 w-9 items-center justify-center rounded-md font-display text-xl font-bold"
                style={{ background: 'var(--brand)', color: 'var(--brand-foreground)' }}
              >
                {monogram}
              </span>
            )}
            {logoUrl ? null : <span className="font-display text-[25px] font-bold leading-none tracking-tight">{siteName}</span>}
          </Link>

          {/* Navigation desktop : rubriques (méga-menu) + liens éditoriaux.
              Budget de largeur (ligne max-w-6xl = 1152 px) : logo ~150 +
              actions ~270 → la nav doit rester ≤ ~680 px. Les rubriques seules
              tiennent dès lg ; Explorer/Vidéos n'apparaissent qu'à partir de
              xl ; À propos/Contact vivent dans le panneau Explorer (et le
              footer + menu mobile) — jamais de débordement horizontal. */}
          <nav
            className="ml-4 hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto scrollbar-none overscroll-x-contain lg:flex xl:overflow-visible"
            aria-label="Rubriques"
          >
            {categories.map((c) => (
              <CategoryNavItem key={c.slug} category={c} active={pathname === `/rubrique/${c.slug}`} />
            ))}

            {/* Séparateur + liens éditoriaux (xl uniquement) */}
            <span className="mx-2.5 hidden h-5 w-px shrink-0 bg-border/70 xl:block" aria-hidden="true" />
            <span className="hidden xl:block">
              <ExplorerNavItem active={pathname.startsWith('/rubriques') || pathname.startsWith('/archives') || pathname.startsWith('/tags') || pathname.startsWith('/plan-du-site') || pathname.startsWith('/newsletter')} />
            </span>
            <SimpleNavLink href="/videos" label="Vidéos" active={pathname === '/videos'} className="hidden xl:block" />
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {/* Bouton S'abonner doré (desktop) */}
            <Link
              href="/newsletter"
              className="sheen-host hidden items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[#231a02] shadow-md transition-all duration-300 hover:scale-[1.04] hover:shadow-lg active:scale-95 lg:inline-flex"
              style={{ background: 'linear-gradient(120deg, var(--brand-gold), var(--brand-gold-deep))' }}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              S’abonner
            </Link>
            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Rechercher (Ctrl+K)"
              title="Rechercher (Ctrl+K)"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-border/60 pl-3 pr-2 text-foreground/70 transition-all hover:scale-105 hover:text-foreground active:scale-95"
            >
              <Search className="h-4 w-4" />
              <kbd className="hidden rounded border border-border/60 bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground xl:block">
                Ctrl K
              </kbd>
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Menu mobile : cascade animée en deux sections */}
        <AnimatePresence>
          {open && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="overflow-hidden border-t border-border/60 bg-background lg:hidden"
              aria-label="Navigation mobile"
            >
              <motion.div
                className="space-y-1 px-4 py-4"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035, delayChildren: 0.06 } } }}
              >
                <p className="eyebrow px-3 pb-1 pt-2 text-muted-foreground">Rubriques</p>
                <motion.div variants={mobileItem}>
                  <Link href="/" className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium hover:bg-secondary">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-secondary" aria-hidden="true">
                      <LayoutGrid className="h-3.5 w-3.5 text-foreground/70" />
                    </span>
                    Accueil
                  </Link>
                </motion.div>
                {categories.map((c) => {
                  const CatIcon = categoryIcon(c.name, c.slug)
                  return (
                    <motion.div key={c.slug} variants={mobileItem}>
                      <Link
                        href={`/rubrique/${c.slug}`}
                        className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium hover:bg-secondary"
                      >
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-md"
                          style={{ background: `${c.color || 'var(--brand)'}14` }}
                          aria-hidden="true"
                        >
                          <CatIcon className="h-3.5 w-3.5" style={{ color: c.color || 'var(--brand)' }} />
                        </span>
                        {c.name}
                        {typeof c.count === 'number' && (
                          <span className="ml-auto text-[11px] text-muted-foreground">{c.count}</span>
                        )}
                      </Link>
                    </motion.div>
                  )
                })}

                <div className="my-2.5 border-t border-border/60" />
                <p className="eyebrow px-3 pb-1 pt-1 text-muted-foreground">Explorer</p>
                {[
                  { href: '/rubriques', label: 'Toutes les rubriques', Icon: LayoutGrid },
                  { href: '/videos', label: 'Vidéos', Icon: Play },
                  { href: '/archives', label: 'Archives', Icon: Archive },
                  { href: '/tags', label: 'Mots-clés', Icon: Tags },
                  { href: '/a-propos', label: 'À propos', Icon: Info },
                  { href: '/contact', label: 'Contact', Icon: Mail },
                ].map(({ href, label, Icon }) => (
                  <motion.div key={href} variants={mobileItem}>
                    <Link href={href} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm hover:bg-secondary">
                      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {label}
                    </Link>
                  </motion.div>
                ))}
                <motion.div variants={mobileItem}>
                  <Link
                    href="/dashboard"
                    className="mt-2 flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-semibold text-brand hover:bg-brand/5"
                  >
                    Espace rédaction <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </motion.div>
              </motion.div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  )
}
