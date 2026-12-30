const apiRoot = import.meta.env.DEV
  ? '/api'
  : `${(import.meta.env.VITE_API_URL || 'https://flowchart-backend-kdbw.onrender.com').replace(/\/+$/, '')}/api`

export async function api(path, method = 'GET', body) {
  const headers = { Authorization: `Bearer ${sessionStorage.token || ''}` }
  if (body && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body) }
  const r = await fetch(apiRoot + path, { method, headers, body })
  if (!r.ok) {
    const d = (await r.json().catch(() => ({}))).detail
    throw new Error(Array.isArray(d) ? d.map(e => `${e.loc.slice(1).join(' ')}: ${e.msg}`).join('; ') : d || 'Request failed')
  }
  return r.headers.get('content-type').startsWith('image') ? r.blob() : r.json()
}
export const form = file => { const f = new FormData(); f.append('image', file); return f }
