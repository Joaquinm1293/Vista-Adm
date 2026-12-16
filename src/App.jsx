import { useCallback, useEffect, useRef, useState } from 'react'
import { BUCKET, sb } from './lib/supabase'
import LoginView from './components/LoginView'
import GroupsSection from './components/GroupsSection'
import NewPostForm from './components/NewPostForm'
import PostList from './components/PostList'
import { GroupModal, PostModal } from './components/EditModals'

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = verificando
  const [groups, setGroups] = useState([])
  const [posts, setPosts] = useState([])
  const [filter, setFilter] = useState('all')
  const [groupModalState, setGroupModalState] = useState(null) // null | { group }
  const [editingPost, setEditingPost] = useState(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)
  const listSectionRef = useRef(null)

  const notify = useCallback((msg) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 4000)
  }, [])

  const loadAll = useCallback(async () => {
    const [g, p] = await Promise.all([
      sb.from('groups').select('*').order('created_at', { ascending: false }),
      sb.from('posts').select('*').order('created_at', { ascending: false }),
    ])
    if (g.error || p.error) {
      notify('No se pudo cargar. Revisá tu conexión y recargá la página.')
      return
    }
    setGroups(g.data || [])
    setPosts(p.data || [])
  }, [notify])

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) loadAll()
    })
    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession) loadAll()
    })
    return () => subscription.unsubscribe()
  }, [loadAll])

  // Si se elimina el grupo que estaba seleccionado en el filtro, volver a "all"
  useEffect(() => {
    if (!['all', 'none'].includes(filter) && !groups.some((g) => g.id === filter)) {
      setFilter('all')
    }
  }, [groups, filter])

  const handleSaveGroup = async (row) => {
    if (!row.title) {
      notify('Escribí un título para el grupo.')
      return false
    }
    const target = groupModalState?.group
    const { error } = target
      ? await sb.from('groups').update(row).eq('id', target.id)
      : await sb.from('groups').insert(row)
    if (error) {
      notify('No se pudo guardar el grupo.')
      return false
    }
    notify('Grupo guardado')
    loadAll()
    return true
  }

  const handleDeleteGroup = async (g) => {
    if (
      !window.confirm(
        `¿Eliminar el grupo "${g.title}"? Las fotos NO se borran: pasan a "Sin grupo".`
      )
    )
      return
    const { error } = await sb.from('groups').delete().eq('id', g.id)
    if (error) notify('No se pudo eliminar el grupo.')
    else {
      notify('Grupo eliminado')
      loadAll()
    }
  }

  const handleSavePost = async (row) => {
    if (!editingPost.image_url && !row.caption) {
      notify('Una nota sin foto no puede quedar vacía.')
      return false
    }
    const payload = { ...row }
    if (row.group_id !== editingPost.group_id) {
      payload.sort_order = Date.now()
    }
    const { error } = await sb.from('posts').update(payload).eq('id', editingPost.id)
    if (error) {
      notify('No se pudo guardar los cambios.')
      return false
    }
    notify('Cambios guardados')
    loadAll()
    return true
  }

  const handleDeletePost = async (post) => {
    if (!window.confirm('¿Eliminar esta publicación? No se puede deshacer.')) return
    try {
      if (post.image_url && post.image_url.includes(`/${BUCKET}/`)) {
        const path = decodeURIComponent(post.image_url.split(`/${BUCKET}/`)[1].split('?')[0])
        const { error: e1 } = await sb.storage.from(BUCKET).remove([path])
        if (e1) throw e1
      }
      const { error: e2 } = await sb.from('posts').delete().eq('id', post.id)
      if (e2) throw e2
      notify('Publicación eliminada')
      loadAll()
    } catch (err) {
      console.error(err)
      notify('No se pudo eliminar. Verificá que tu sesión siga activa.')
    }
  }

  const handleMovePost = async (visibleList, index, delta) => {
    const target = index + delta
    if (target < 0 || target >= visibleList.length) return
    const copy = [...visibleList]
    ;[copy[index], copy[target]] = [copy[target], copy[index]]

    const updates = copy
      .map((item, idx) => ({ id: item.id, v: (idx + 1) * 1000 }))
      .filter((u) => posts.find((p) => p.id === u.id)?.sort_order !== u.v)

    const results = await Promise.all(
      updates.map((u) => sb.from('posts').update({ sort_order: u.v }).eq('id', u.id))
    )
    if (results.some((r) => r.error)) notify('No se pudo cambiar el orden.')
    else loadAll()
  }

  if (session === undefined) return null
  if (!session) return <LoginView />

  return (
    <div>
      <header className="max-w-xl mx-auto px-5 pt-8 pb-6 flex items-center justify-between">
        <h1 className="serif text-3xl font-medium">Panel</h1>
        <button type="button" className="link" onClick={() => sb.auth.signOut()}>
          Cerrar sesión
        </button>
      </header>

      <main className="max-w-xl mx-auto px-5 pb-20 space-y-8">
        <GroupsSection
          groups={groups}
          posts={posts}
          onNew={() => setGroupModalState({ group: null })}
          onEdit={(g) => setGroupModalState({ group: g })}
          onDelete={handleDeleteGroup}
          onFilterGroup={(id) => {
            setFilter(id)
            listSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
          }}
        />

        <NewPostForm groups={groups} onPublished={loadAll} onNotify={notify} />

        <div ref={listSectionRef}>
          <PostList
            groups={groups}
            posts={posts}
            filter={filter}
            onFilterChange={setFilter}
            onEdit={setEditingPost}
            onDelete={handleDeletePost}
            onMove={handleMovePost}
          />
        </div>
      </main>

      {groupModalState && (
        <GroupModal
          group={groupModalState.group}
          onClose={() => setGroupModalState(null)}
          onSave={handleSaveGroup}
        />
      )}

      {editingPost && (
        <PostModal
          post={editingPost}
          groups={groups}
          onClose={() => setEditingPost(null)}
          onSave={handleSavePost}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-sm text-white max-w-[90vw] text-center shadow-lg"
          style={{ background: 'var(--ink)' }}
        >
          {toast}
        </div>
      )}
    </div>
  )
}
