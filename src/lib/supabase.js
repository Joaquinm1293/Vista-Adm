import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://hjpwgylfvtzhqiuwrlzq.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_8mM4QW0KOGCgXmXzMacrag_Lc7V-7dl'

export const BUCKET = 'post-images'
export const MAX_SIDE = 2000

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

export const byPos = (a, b) =>
  a.sort_order - b.sort_order || new Date(a.created_at) - new Date(b.created_at)

const BOOK_COLORS = ['#1F6B66', '#7A2E3A', '#2C4A7A', '#7A5C1B', '#4B2E6B', '#2F5D3A']
export const getBookColor = (id) =>
  BOOK_COLORS[
    [...String(id)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % BOOK_COLORS.length
  ]

export const FONT_OPTIONS = [
  { id: 'editorial', label: 'Editorial', family: '"Newsreader", Georgia, serif', italic: true },
  { id: 'clasica', label: 'Clásica', family: '"Playfair Display", Georgia, serif', italic: false },
  { id: 'manuscrita', label: 'Manuscrita', family: '"Caveat", cursive', italic: false },
  { id: 'maquina', label: 'Máquina', family: '"Courier Prime", monospace', italic: false },
  { id: 'moderna', label: 'Moderna', family: '"Figtree", sans-serif', italic: false },
]

export const PAPER_THEMES = [
  { id: 'cream', label: 'Papel crema', bg: '#F8F6F0', ink: '#18222D', border: 'rgba(24,34,45,0.22)', dot: 'rgba(24,34,45,0.06)' },
  { id: 'dark', label: 'Noche', bg: '#18222D', ink: '#F3EBDD', border: 'rgba(242,223,164,0.45)', dot: 'rgba(255,255,255,0.04)' },
  { id: 'white', label: 'Blanco puro', bg: '#FFFFFF', ink: '#18222D', border: 'rgba(24,34,45,0.16)', dot: 'transparent' },
]

export async function cleanImage(file) {
  if (file.type === 'image/gif') return file
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('No se pudo procesar la imagen'))
        resolve(blob)
      },
      'image/jpeg',
      0.88
    )
  })
}

function wrapLines(ctx, text, maxWidth) {
  const result = []
  const paragraphs = text.split('\n')

  for (const para of paragraphs) {
    if (!para.trim()) {
      result.push('')
      continue
    }
    const words = para.split(/\s+/)
    let line = ''

    for (const word of words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width <= maxWidth) {
        line = test
      } else {
        if (line) result.push(line)
        // Si una palabra suelta es más ancha que el margen, dividirla
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = ''
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              result.push(chunk)
              chunk = ch
            } else {
              chunk += ch
            }
          }
          line = chunk
        } else {
          line = word
        }
      }
    }
    if (line) result.push(line)
  }
  return result
}

export async function renderTextImage(text, fontId = 'editorial', themeId = 'cream') {
  const font = FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0]
  const theme = PAPER_THEMES.find((t) => t.id === themeId) || PAPER_THEMES[0]

  try {
    await document.fonts.load(`${font.italic ? 'italic ' : ''}48px ${font.family}`)
    await document.fonts.ready
  } catch {
    // Continuar con fuentes disponibles si alguna no cargó
  }

  const W = 1080
  const H = 1350
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // 1. Fondo del papel
  ctx.fillStyle = theme.bg
  ctx.fillRect(0, 0, W, H)

  // 2. Textura sutil de puntos (igual que las hojas del libro)
  if (theme.dot !== 'transparent') {
    ctx.fillStyle = theme.dot
    for (let y = 24; y < H; y += 26) {
      for (let x = 24; x < W; x += 26) {
        ctx.beginPath()
        ctx.arc(x, y, 1.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  // 3. Doble marco editorial fino
  ctx.strokeStyle = theme.border
  ctx.lineWidth = 2
  ctx.strokeRect(54, 54, W - 108, H - 108)
  ctx.lineWidth = 1
  ctx.strokeRect(66, 66, W - 132, H - 132)

  // 4. Ornamento superior e inferior
  ctx.fillStyle = theme.border
  ctx.font = '24px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('✦', W / 2, 128)
  ctx.fillText('✦', W / 2, H - 128)

  // 5. Ajuste automático de tamaño según longitud del texto
  const maxTextW = W - 220
  const maxTextH = H - 360
  const boost = font.id === 'manuscrita' ? 1.22 : 1
  let fontSize = Math.round((text.length < 90 ? 64 : text.length < 240 ? 50 : 40) * boost)
  let lines = []
  let lineHeight = 0

  while (fontSize >= 26) {
    ctx.font = `${font.italic ? 'italic ' : ''}500 ${fontSize}px ${font.family}`
    lines = wrapLines(ctx, text, maxTextW)
    lineHeight = Math.round(fontSize * 1.42)
    const totalH = lines.reduce((acc, l) => acc + (l === '' ? lineHeight * 0.55 : lineHeight), 0)
    if (totalH <= maxTextH) break
    fontSize -= 2
  }

  // 6. Dibujar texto centrado vertical y horizontalmente
  const totalHeight = lines.reduce(
    (acc, l) => acc + (l === '' ? lineHeight * 0.55 : lineHeight),
    0
  )
  let y = (H - totalHeight) / 2 + lineHeight * 0.45

  ctx.fillStyle = theme.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (const line of lines) {
    if (line === '') {
      y += lineHeight * 0.55
      continue
    }
    ctx.fillText(line, W / 2, y)
    y += lineHeight
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('No se pudo generar la imagen del texto'))
        resolve(blob)
      },
      'image/jpeg',
      0.92
    )
  })
}
