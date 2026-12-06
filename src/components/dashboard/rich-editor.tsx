'use client'

import { useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import LinkExt from '@tiptap/extension-link'
import ImageExt from '@tiptap/extension-image'
import Youtube from '@tiptap/extension-youtube'
import Placeholder from '@tiptap/extension-placeholder'
import UnderlineExt from '@tiptap/extension-underline'
import HighlightExt from '@tiptap/extension-highlight'
import type { Editor } from '@tiptap/react'
import {
  Bold, Italic, Underline, Strikethrough, Highlighter, Heading2, Heading3, List, ListOrdered, Quote, Minus,
  Link2, ImagePlus, Youtube as YoutubeIcon, Undo2, Redo2, Trash2,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { MediaPicker } from './media-picker'
import { uploadFile } from '@/lib/upload-client'

// Image étendue avec légende + crédit (§5.5)
const ImageWithCaption = ImageExt.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      caption: { default: null },
      credit: { default: null },
      alt: { default: null },
    }
  },
})

interface RichEditorProps {
  value: object | null
  onChange: (json: object) => void
}

/** Upload + insertion d'un fichier image collé ou déposé dans l'éditeur */
async function uploadAndInsert(editor: Editor, files: File[]) {
  const images = files.filter((f) => f.type.startsWith('image/'))
  if (images.length === 0) return false
  for (const file of images) {
    toast.promise(uploadFile(file), {
      loading: `Import de « ${file.name} »…`,
      success: (media) => {
        editor
          .chain()
          .focus()
          .setImage({ src: media.url, alt: media.alt || '', caption: '', credit: '' } as unknown as { src: string })
          .run()
        return `« ${file.name} » insérée.`
      },
      error: (e) => (e instanceof Error ? e.message : "Échec de l'import"),
    })
  }
  return true
}

const btnCls =
  'inline-flex h-10 w-10 items-center justify-center rounded-md text-foreground/70 transition-colors hover:bg-secondary hover:text-foreground data-[active=true]:bg-[color:var(--brand)]/10 data-[active=true]:text-[color:var(--brand)] active:bg-secondary'

/**
 * Bouton d'outil. preventDefault sur pointerdown ET mousedown est
 * INDISPENSABLE : sans lui, l'appui sur le bouton vole le focus à
 * l'éditeur (la sélection s'effondre, le clavier virtuel se referme sur
 * mobile) et la commande s'applique au mauvais endroit — c'est la cause
 * des titres/listes/citations « qui ne marchent pas » sur téléphone.
 * pointerdown couvre le tactile réel (iOS/Android), mousedown le reste.
 */
function ToolBtn({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={btnCls}
      data-active={active}
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/** Nettoie le HTML collé (Word, WhatsApp, pages web) : divs→paragraphes,
 * spans/attributs de mise en forme supprimés — évite le texte « saccadé ». */
function cleanPastedHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<div(?:\s[^>]*)?>/gi, '<p>')
    .replace(/<\/div>/gi, '</p>')
    .replace(/<\/?(span|font)[^>]*>/gi, '')
    .replace(/\s(?:class|style|dir|lang|face|size)\s*=\s*"[^"]*"/gi, '')
    .replace(/<p>\s*<\/p>/gi, '')
}

/** Texte brut collé : un retour à la ligne simple devient un espace (un
 * paragraphe = une ligne vide) — fini les phrases coupées en pleine phrase. */
function cleanPastedText(text: string): string {
  const paragraphs: string[] = []
  let current: string[] = []
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (line.trim() === '') {
      if (current.length) {
        paragraphs.push(current.join(' ').replace(/\s+/g, ' ').trim())
        current = []
      }
    } else {
      current.push(line.trim())
    }
  }
  if (current.length) paragraphs.push(current.join(' ').replace(/\s+/g, ' ').trim())
  return paragraphs.join('\n\n')
}

/** Éditeur WYSIWYG headless (Tiptap) — blocs texte, images, citations, vidéos (§6.4) */
export function RichEditor({ value, onChange }: RichEditorProps) {
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [mediaOpen, setMediaOpen] = useState(false)
  const [ytOpen, setYtOpen] = useState(false)
  const [ytUrl, setYtUrl] = useState('')
  // Réf pour accéder à l'éditeur depuis les handlers de collage/dépôt (closure du 1er rendu)
  const editorRef = useRef<Editor | null>(null)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      LinkExt.configure({ openOnClick: false, HTMLAttributes: { rel: 'noopener noreferrer' } }),
      ImageWithCaption,
      Youtube.configure({ nocookie: true, controls: true }),
      UnderlineExt,
      HighlightExt,
      Placeholder.configure({ placeholder: 'Rédigez votre article ici… Le texte, les images et les vidéos se composent comme dans un traitement de texte.' }),
    ],
    content: value ?? { type: 'doc', content: [] },
    editorProps: {
      attributes: { class: 'prose-features min-h-[420px] px-4 py-3 focus:outline-none' },
      transformPastedHTML: cleanPastedHtml,
      transformPastedText: cleanPastedText,
      // Collage direct d'image (Ctrl+V) → import auto + insertion
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? [])
        const current = editorRef.current
        if (files.length === 0 || !current) return false
        const hasImage = files.some((f) => f.type.startsWith('image/'))
        if (!hasImage) return false
        event.preventDefault()
        void uploadAndInsert(current, files)
        return true
      },
      // Glisser-déposer d'image → import auto + insertion
      handleDrop: (_view, event) => {
        const files = Array.from(event.dataTransfer?.files ?? [])
        const current = editorRef.current
        if (files.length === 0 || !current) return false
        const hasImage = files.some((f) => f.type.startsWith('image/'))
        if (!hasImage) return false
        event.preventDefault()
        void uploadAndInsert(current, files)
        return true
      },
    },
    onUpdate: ({ editor: e }) => {
      onChange(e.getJSON())
    },
  })

  useEffect(() => {
    editorRef.current = editor ?? null
    return () => {
      editor?.destroy()
    }
  }, [editor])

  if (!editor) {
    return <div className="min-h-[420px] animate-pulse rounded-md bg-secondary" />
  }

  const insertImage = (url: string, alt: string, caption: string, credit: string) => {
    // L'extension ImageWithCaption ajoute caption/credit à l'exécution — le typage de base les ignore
    editor.chain().focus().setImage({ src: url, alt, caption, credit } as unknown as { src: string }).run()
  }

  return (
    <div className="overflow-hidden rounded-lg border border-input bg-background">
      {/* Barre d’outils — ToolBtn empêche la perte de focus au clic */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-input bg-secondary/40 px-2 py-1.5">
        <ToolBtn label="Gras" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Italique" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Souligné" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Barré" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Surligné" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()}>
          <Highlighter className="h-4 w-4" />
        </ToolBtn>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolBtn label="Intertitre 2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Intertitre 3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <Heading3 className="h-4 w-4" />
        </ToolBtn>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolBtn label="Liste à puces" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Liste numérotée" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Citation" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Séparateur" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          <Minus className="h-4 w-4" />
        </ToolBtn>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolBtn
          label="Lien"
          active={editor.isActive('link')}
          onClick={() => {
            const existing = editor.getAttributes('link').href as string | undefined
            setLinkUrl(existing ?? '')
            setLinkOpen(true)
          }}
        >
          <Link2 className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Image depuis la médiathèque" onClick={() => setMediaOpen(true)}>
          <ImagePlus className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Vidéo YouTube" onClick={() => setYtOpen(true)}>
          <YoutubeIcon className="h-4 w-4" />
        </ToolBtn>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolBtn label="Annuler" onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn label="Rétablir" onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 className="h-4 w-4" />
        </ToolBtn>
      </div>

      <EditorContent editor={editor} />

      {/* Dialog lien */}
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Insérer un lien</DialogTitle>
          </DialogHeader>
          <input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://…"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-brand"
          />
          <div className="flex justify-end gap-2">
            {editor.isActive('link') && (
              <button
                type="button"
                className="rounded-md border border-border px-3 py-2 text-sm"
                onClick={() => {
                  editor.chain().focus().unsetLink().run()
                  setLinkOpen(false)
                }}
              >
                <Trash2 className="mr-1.5 inline h-3.5 w-3.5" /> Retirer
              </button>
            )}
            <button
              type="button"
              className="rounded-md px-4 py-2 text-sm font-semibold"
              style={{ background: 'var(--brand)', color: 'var(--brand-foreground)' }}
              onClick={() => {
                if (linkUrl.trim()) {
                  editor.chain().focus().setLink({ href: linkUrl.trim() }).run()
                }
                setLinkOpen(false)
              }}
            >
              Appliquer
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog YouTube */}
      <Dialog open={ytOpen} onOpenChange={setYtOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Intégrer une vidéo YouTube</DialogTitle>
          </DialogHeader>
          <input
            value={ytUrl}
            onChange={(e) => setYtUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-brand"
          />
          <div className="flex justify-end">
            <button
              type="button"
              className="rounded-md px-4 py-2 text-sm font-semibold"
              style={{ background: 'var(--brand)', color: 'var(--brand-foreground)' }}
              onClick={() => {
                if (ytUrl.trim()) {
                  editor.commands.setYoutubeVideo({ src: ytUrl.trim() })
                }
                setYtUrl('')
                setYtOpen(false)
              }}
            >
              Insérer
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Médiathèque */}
      <MediaPicker
        open={mediaOpen}
        onOpenChange={setMediaOpen}
        onSelect={(media) => {
          insertImage(media.url, media.alt || '', media.caption || '', media.credit || '')
        }}
      />
    </div>
  )
}
