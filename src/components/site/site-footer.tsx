import Link from 'next/link'
import { Mail, Phone } from 'lucide-react'

import { siteMonogram } from '@/lib/shared'
import { NewsletterForm } from './newsletter-form'
import { FacebookIcon, InstagramIcon, LinkedInIcon, SOCIAL_BRAND_COLORS, XIcon, YouTubeIcon } from './social-icons'

export interface FooterData {
  siteName: string
  footerText: string
  newsletterText: string
  copyright: string
  logoUrl?: string
  contactEmail?: string
  contactPhone?: string
  social: {
    twitter?: string
    instagram?: string
    linkedin?: string
    youtube?: string
    facebook?: string
  }
  categories: { name: string; slug: string }[]
}

/** Footer riche : rubriques, liens légaux, réseaux sociaux, newsletter (§5.8) */
export function SiteFooter({ data }: { data: FooterData }) {
  const monogram = siteMonogram(data.siteName)
  const socials = [
    { href: data.social.facebook, label: 'Facebook', Icon: FacebookIcon },
    { href: data.social.twitter, label: 'X / Twitter', Icon: XIcon },
    { href: data.social.instagram, label: 'Instagram', Icon: InstagramIcon },
    { href: data.social.linkedin, label: 'LinkedIn', Icon: LinkedInIcon },
    { href: data.social.youtube, label: 'YouTube', Icon: YouTubeIcon },
  ].filter((s) => s.href)

  return (
    <footer className="mt-auto border-t border-border/70 bg-secondary/40 pb-[env(safe-area-inset-bottom)]">
      {/* Barre tricolore signature */}
      <div className="tri-bar h-1" aria-hidden="true" />
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            {data.logoUrl ? (
               
              <img src={data.logoUrl} alt={`${data.siteName} — logo`} className="h-9 w-auto max-w-[180px] object-contain" />
            ) : (
              <span
                className="flex h-9 w-9 items-center justify-center rounded-md font-display text-xl font-bold"
                style={{ background: 'var(--brand)', color: 'var(--brand-foreground)' }}
              >
                {monogram}
              </span>
            )}
            <span className="font-display text-2xl font-bold">{data.siteName}</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{data.footerText}</p>
          {socials.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2.5">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border/70 bg-card text-foreground/80 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:text-white hover:shadow-[0_10px_24px_-10px_var(--social-c)]"
                  style={{ ['--social-c' as string]: SOCIAL_BRAND_COLORS[label] ?? 'var(--brand)' }}
                  onMouseEnter={(e) => {
                    ;(e.currentTarget as HTMLElement).style.background = SOCIAL_BRAND_COLORS[label] ?? 'var(--brand)'
                    ;(e.currentTarget as HTMLElement).style.borderColor = SOCIAL_BRAND_COLORS[label] ?? 'var(--brand)'
                  }}
                  onMouseLeave={(e) => {
                    ;(e.currentTarget as HTMLElement).style.background = ''
                    ;(e.currentTarget as HTMLElement).style.borderColor = ''
                  }}
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          )}

          {/* Contact — piloté par Paramètres → Contact (synchronisé partout) */}
          {(data.contactEmail || data.contactPhone) && (
            <div className="mt-6 space-y-2 border-t border-border/60 pt-5 text-sm">
              <h3 className="eyebrow text-muted-foreground">Contact</h3>
              {data.contactEmail && (
                <a
                  href={`mailto:${data.contactEmail}`}
                  className="flex items-center gap-2 text-foreground/80 transition-colors hover:text-brand"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[color:var(--brand)]" aria-hidden="true" />
                  <span className="truncate">{data.contactEmail}</span>
                </a>
              )}
              {data.contactPhone && (
                <a
                  href={`tel:${data.contactPhone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-2 text-foreground/80 transition-colors hover:text-brand"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[color:var(--brand)]" aria-hidden="true" />
                  {data.contactPhone}
                </a>
              )}
              <Link href="/contact" className="inline-flex items-center gap-1.5 pt-1 text-[13px] font-semibold text-[color:var(--brand)] hover:underline">
                Proposer un sujet →
              </Link>
            </div>
          )}
        </div>

        <nav aria-label="Rubriques du footer">
          <h3 className="eyebrow mb-4 text-muted-foreground">Rubriques</h3>
          <ul className="space-y-2.5 text-sm">
            {data.categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/rubrique/${c.slug}`}
                  className="group inline-flex items-center gap-2 text-foreground/80 transition-colors hover:text-brand"
                >
                  <span
                    className="h-1 w-1 rounded-full bg-foreground/30 transition-all duration-300 group-hover:w-3 group-hover:bg-brand"
                    aria-hidden="true"
                  />
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Liens utiles du footer">
          <h3 className="eyebrow mb-4 text-muted-foreground">Le média</h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/a-propos" className="transition-colors hover:text-brand text-foreground/80">À propos</Link></li>
            <li><Link href="/contact" className="transition-colors hover:text-brand text-foreground/80">Contact & proposer un sujet</Link></li>
            <li><Link href="/archives" className="transition-colors hover:text-brand text-foreground/80">Archives</Link></li>
            <li><Link href="/tags" className="transition-colors hover:text-brand text-foreground/80">Mots-clés</Link></li>
            <li><Link href="/newsletter" className="transition-colors hover:text-brand text-foreground/80">Newsletter</Link></li>
            <li><a href="/api/rss" className="transition-colors hover:text-brand text-foreground/80">Flux RSS</a></li>
            <li><Link href="/plan-du-site" className="transition-colors hover:text-brand text-foreground/80">Plan du site</Link></li>
          </ul>
        </nav>

        <div>
          <h3 className="eyebrow mb-4 text-muted-foreground">Newsletter</h3>
          <p className="mb-4 text-sm text-muted-foreground">{data.newsletterText}</p>
          <NewsletterForm compact />
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-muted-foreground md:flex-row">
          <span>© {new Date().getFullYear()} {data.siteName}. {data.copyright}</span>
          <div className="flex gap-4">
            <Link href="/p/mentions-legales" className="hover:text-foreground">Mentions légales</Link>
            <Link href="/p/politique-de-confidentialite" className="hover:text-foreground">Confidentialité</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
