import { useEffect, useRef, useState } from 'react'
import {
  BUCKET,
  FONT_OPTIONS,
  PAPER_THEMES,
  cleanImage,
  renderTextImage,
  sb,
} from '../lib/supabase'

export default function NewPostForm({ groups, onPublished, onNotify }) {
  const [items, setItems] = useState([]) // [{ id, file, url }]
  const [caption, setCaption] = useState('')
  const [groupId, setGroupId] = useState('')
  const [fontId, setFontId] = useState('editorial')
  const [themeId, setThemeId] = useState('cream')
  const [publishing, setPublishing] = useState(false)
  const [status, setStatus] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    return () => items.forEach((it) => URL.revokeObjectURL(it.url))
  }, [])

  const handleSelectFiles = (e) => {
    const picked = [...e.target.files].filter((f) => f.type.startsWith('image/'))
    if (!picked.length) {
      onNotify('Elegí al menos una imagen válida.')
      return
    }
    const mapped = picked.map((file) => ({
      id: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
    }))
    setItems((prev) => [...prev, ...mapped])
    e.target.value = ''
  }

  const removeItem = (id) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return prev.filter((it) => it.id !== id)
    })
  }

  const clearForm = () => {
    items.forEach((it) => URL.revokeObjectURL(it.url))
    setItems([])
    setCaption('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handlePublish = async () => {
    const text = caption.trim()
    if (!items.length && !text) {
      onNotify('Elegí una foto o escribí un pensamiento para publicar.')
      return
    }

    const targetGroup = groupId || null
    const baseOrder = Date.now()
    setPublishing(true)

    // Caso 1: Solo texto -> generar imagen tipográfica y subirla
    if (!items.length) {
      try {
        setStatus('Generando imagen con tu letra…')
        const blob = await renderTextImage(text, fontId, themeId)
        const path = `${crypto.randomUUID()}.jpg`

        setStatus('Subiendo publicación…')
        const { error: upErr } = await sb.storage.from(BUCKET).upload(path, blob, {
          contentType: 'image/jpeg',
          cacheControl: '31536000',
        })
        if (upErr) throw upErr

        const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(path)
        const { error: dbErr } = await sb.from('posts').insert({
          image_url: pub.publicUrl,
          caption: '',
          group_id: targetGroup,
          sort_order: baseOrder,
        })
        if (dbErr) {
          await sb.storage.from(BUCKET).remove([path])
          throw dbErr
        }

        clearForm()
        onNotify('Pensamiento publicado como imagen')
        onPublished()
      } catch (err) {
        console.error(err)
        onNotify('No se pudo publicar. Revisá tu conexión e intentá de nuevo.')
      } finally {
        setPublishing(false)
        setStatus('')
      }
      return
    }

    // Caso 2: Una o varias fotos (limpiando metadatos EXIF)
    let done = 0
    try {
      for (const [i, item] of items.entries()) {
        setStatus(`Limpiando y subiendo foto ${i + 1} de ${items.length}…`)
        const blob = await cleanImage(item.file)
        const ext = blob.type === 'image/gif' ? 'gif' : 'jpg'
        const path = `${crypto.randomUUID()}.${ext}`

        const { error: upErr } = await sb.storage.from(BUCKET).upload(path, blob, {
          contentType: blob.type,
          cacheControl: '31536000',
        })
        if (upErr) throw upErr

        const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(path)
        const { error: dbErr } = await sb.from('posts').insert({
          image_url: pub.publicUrl,
          caption: text,
          group_id: targetGroup,
          sort_order: baseOrder + i,
        })
        if (dbErr) {
          await sb.storage.from(BUCKET).remove([path])
          throw dbErr
        }
        done++
      }
      onNotify(done === 1 ? 'Publicado' : `${done} fotos publicadas`)
    } catch (err) {
      console.error(err)
      onNotify(
        done
          ? `Se subieron ${done} de ${items.length}. Las demás fallaron.`
          : 'No se pudo publicar. Revisá tu conexión.'
      )
    } finally {
      if (done > 0) {
        clearForm()
        onPublished()
      }
      setPublishing(false)
      setStatus('')
    }
  }

  const activeFont = FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0]
  const activeTheme = PAPER_THEMES.find((t) => t.id === themeId) || PAPER_THEMES[0]
  const isTextMode = items.length === 0

  return (
    <section className="card p-4">
      <h2 className="font-semibold mb-3">Nueva publicación</h2>

      <label className="block cursor-pointer">
        <span
          className="block text-center rounded-xl border border-dashed py-6 text-sm hover:bg-slate-50 transition"
          style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}
        >
          {items.length
            ? `${items.length} ${items.length === 1 ? 'foto elegida' : 'fotos elegidas'} · tocá para agregar más`
            : 'Tocá para elegir fotos (o escribí abajo para generar una tarjeta de texto)'}
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleSelectFiles}
        />
      </label>

      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-3">
          {items.map((it) => (
            <div key={it.id} className="relative group">
              <img
                src={it.url}
                alt=""
                className="w-full aspect-square object-cover rounded-lg"
              />
              <button
                type="button"
                onClick={() => removeItem(it.id)}
                aria-label="Quitar foto"
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white text-xs flex items-center justify-center hover:bg-black cursor-pointer"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <textarea
        rows="3"
        maxLength="1200"
        className="field mt-3"
        placeholder={
          isTextMode
            ? 'Escribí tu pensamiento o frase…'
            : 'Comentario (si subís varias fotos, se aplica a todas)'
        }
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
      />

      {/* Controles de tipografía y vista previa cuando no hay fotos */}
      {isTextMode && (
        <div className="mt-3 pt-3 border-t" style={{ borderColor: 'var(--line)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
              Tipo de letra
            </span>
            <div className="flex items-center gap-1.5">
              {PAPER_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  title={t.label}
                  aria-label={t.label}
                  className={`w-5 h-5 rounded-full border cursor-pointer transition ${
                    themeId === t.id ? 'ring-2 ring-[#1F5F5B] ring-offset-1' : ''
                  }`}
                  style={{ background: t.bg, borderColor: '#B8C0C8' }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FONT_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontId(f.id)}
                style={{ fontFamily: f.family, fontStyle: f.italic ? 'italic' : 'normal' }}
                className={`px-3 py-1 rounded-full text-sm border transition cursor-pointer ${
                  fontId === f.id
                    ? 'bg-[#1F5F5B] text-white border-[#1F5F5B]'
                    : 'bg-white border-[#D8DDE2] text-[#18222D] hover:border-[#1F5F5B]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {caption.trim() && (
            <div
              className="mt-3 mx-auto w-56 aspect-[4/5] rounded-lg p-4 flex flex-col items-center justify-between text-center shadow-sm border"
              style={{
                background: activeTheme.bg,
                color: activeTheme.ink,
                borderColor: activeTheme.border,
              }}
            >
              <span className="text-[10px] opacity-40">✦</span>
              <p
                className="leading-snug whitespace-pre-line overflow-hidden line-clamp-6 px-1"
                style={{
                  fontFamily: activeFont.family,
                  fontStyle: activeFont.italic ? 'italic' : 'normal',
                  fontSize: activeFont.id === 'manuscrita' ? '1.1rem' : '0.92rem',
                }}
              >
                {caption.trim()}
              </p>
              <span className="text-[10px] opacity-40">✦</span>
            </div>
          )}
        </div>
      )}

      <label className="block mt-3 text-sm">
        Grupo
        <select
          className="field mt-1"
          value={groupId}
          onChange={(e) => setGroupId(e.target.value)}
        >
          <option value="">Sin grupo</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={publishing} onClick={handlePublish} className="btn">
          Publicar
        </button>
        {status && (
          <span className="text-sm" style={{ color: 'var(--muted)' }}>
            {status}
          </span>
        )}
      </div>
    </section>
  )
}
