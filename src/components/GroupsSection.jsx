import { getBookColor } from '../lib/supabase'

export default function GroupsSection({ groups, posts, onNew, onEdit, onDelete, onFilterGroup }) {
  return (
    <section className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">Grupos</h2>
        <button type="button" className="btn sm" onClick={onNew}>
          + Nuevo grupo
        </button>
      </div>

      {groups.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Todavía no hay grupos. Las publicaciones sin grupo aparecen sueltas en el inicio.
        </p>
      ) : (
        <div className="space-y-2">
          {groups.map((g) => {
            const count = posts.filter((p) => p.group_id === g.id).length
            return (
              <div
                key={g.id}
                className="flex items-center gap-3 border rounded-lg p-2.5"
                style={{ borderColor: 'var(--line)' }}
              >
                <span
                  className="w-3 h-8 rounded-sm shrink-0"
                  style={{ background: getBookColor(g.id) }}
                  title="Color del libro en la estantería"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{g.title}</p>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>
                    {g.layout === 'book' ? 'Libro' : 'Álbum'} · {count}{' '}
                    {count === 1 ? 'foto' : 'fotos'}
                  </p>
                </div>
                <button type="button" className="link" onClick={() => onFilterGroup(g.id)}>
                  Ver fotos
                </button>
                <button type="button" className="link" onClick={() => onEdit(g)}>
                  Editar
                </button>
                <button type="button" className="link danger" onClick={() => onDelete(g)}>
                  Eliminar
                </button>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
