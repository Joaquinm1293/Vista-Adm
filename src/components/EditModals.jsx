import { useEffect, useState } from 'react'

export function GroupModal({ group, onClose, onSave }) {
  const [title, setTitle] = useState(group?.title || '')
  const [description, setDescription] = useState(group?.description || '')
  const [layout, setLayout] = useState(group?.layout === 'book' ? 'book' : 'feed')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleSave = async () => {
    setSaving(true)
    const ok = await onSave({
      title: title.trim(),
      description: description.trim(),
      layout,
    })
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      style={{ background: 'rgba(24,34,45,.55)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="card w-full max-w-sm p-5" role="dialog" aria-modal="true">
        <h2 className="font-semibold text-lg mb-4">
          {group ? 'Editar grupo' : 'Nuevo grupo'}
        </h2>

        <input
          className="field"
          maxLength="80"
          placeholder="Título del grupo"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          rows="2"
          className="field mt-3"
          placeholder="Descripción (opcional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <label className="block mt-3 text-sm">
          Cómo se muestra
          <select
            className="field mt-1"
            value={layout}
            onChange={(e) => setLayout(e.target.value)}
          >
            <option value="feed">Álbum (fotos una debajo de otra)</option>
            <option value="book">Libro (se pasan las hojas)</option>
          </select>
        </label>

        <div className="mt-5 flex items-center justify-between">
          <button type="button" className="link" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn" disabled={saving} onClick={handleSave}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function PostModal({ post, groups, onClose, onSave }) {
  const [caption, setCaption] = useState(post.caption || '')
  const [groupId, setGroupId] = useState(post.group_id || '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleSave = async () => {
    setSaving(true)
    const ok = await onSave({
      caption: caption.trim(),
      group_id: groupId || null,
    })
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      style={{ background: 'rgba(24,34,45,.55)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="card w-full max-w-sm p-5" role="dialog" aria-modal="true">
        <h2 className="font-semibold text-lg mb-4">Editar publicación</h2>

        <textarea
          rows="4"
          maxLength="2000"
          className="field"
          placeholder="Comentario"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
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

        <div className="mt-5 flex items-center justify-between">
          <button type="button" className="link" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn" disabled={saving} onClick={handleSave}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  )
}
