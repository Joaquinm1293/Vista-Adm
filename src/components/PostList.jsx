import { useMemo, useState } from 'react'
import { byPos, fmtDate } from '../lib/supabase'

export default function PostList({
  groups,
  posts,
  filter,
  onFilterChange,
  onEdit,
  onDelete,
  onMove,
}) {
  const [search, setSearch] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const inGroup = !['all', 'none'].includes(filter)
  const q = search.trim().toLowerCase()

  const visible = useMemo(() => {
    let base = posts
    if (filter === 'none') base = posts.filter((p) => !p.group_id)
    else if (filter !== 'all') base = posts.filter((p) => p.group_id === filter).sort(byPos)

    if (!q) return base
    return base.filter((p) => (p.caption || '').toLowerCase().includes(q))
  }, [posts, filter, q])

  const groupName = (id) =>
    id ? groups.find((g) => g.id === id)?.title || '' : 'Sin grupo'

  const handleDeleteClick = async (post) => {
    setDeletingId(post.id)
    await onDelete(post)
    setDeletingId(null)
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between mb-3 gap-2">
        <h2 className="font-semibold">Publicaciones</h2>
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar texto…"
            className="field !w-36 !py-1.5 text-sm"
          />
          <select
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
            className="field !w-auto !py-1.5 text-sm"
          >
            <option value="all">Todas</option>
            <option value="none">Sin grupo</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {inGroup && visible.length > 1 && !q && (
        <p className="text-sm mb-3" style={{ color: 'var(--muted)' }}>
          Este es el orden de las hojas: la primera foto es la página 1. Usá Subir/Bajar para cambiarlo.
        </p>
      )}

      {visible.length === 0 ? (
        <p className="text-center py-10" style={{ color: 'var(--muted)' }}>
          No hay publicaciones acá.
        </p>
      ) : (
        <div className="space-y-4">
          {visible.map((p, i) => (
            <article key={p.id} className="card flex gap-3 p-3 items-start">
              {p.image_url ? (
                <img
                  src={p.image_url}
                  alt=""
                  loading="lazy"
                  className="w-20 h-20 object-cover rounded-lg shrink-0 bg-slate-100"
                />
              ) : (
                <div
                  className="w-20 h-20 rounded-lg shrink-0 flex items-center justify-center text-xs serif italic border"
                  style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}
                >
                  Nota
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  {inGroup && !q ? `Hoja ${i + 1} · ` : ''}
                  {fmtDate(p.created_at)} · {groupName(p.group_id)}
                </p>

                <p className="text-sm mt-1 line-clamp-2 whitespace-pre-line">
                  {p.caption || <em style={{ color: 'var(--muted)' }}>Sin comentario</em>}
                </p>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  <button type="button" className="link" onClick={() => onEdit(p)}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="link danger"
                    disabled={deletingId === p.id}
                    onClick={() => handleDeleteClick(p)}
                  >
                    {deletingId === p.id ? 'Eliminando…' : 'Eliminar'}
                  </button>

                  {inGroup && !q && (
                    <>
                      <button
                        type="button"
                        className="link"
                        disabled={i === 0}
                        onClick={() => onMove(visible, i, -1)}
                      >
                        ↑ Subir
                      </button>
                      <button
                        type="button"
                        className="link"
                        disabled={i === visible.length - 1}
                        onClick={() => onMove(visible, i, 1)}
                      >
                        ↓ Bajar
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
