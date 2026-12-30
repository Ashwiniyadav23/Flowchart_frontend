import { useEffect, useState } from 'react'
import { api, form } from './api'
import { Feedback, Photo } from './ui'

export default function Student() {
  const [list, setList] = useState([]), [at, setAt] = useState(), [error, setError] = useState(''), [busy, setBusy] = useState(false), [, tick] = useState(0)
  const run = async fn => { setError(''); setBusy(true); try { await fn() } catch (e) { setError(e.message) } setBusy(false) }
  const load = async id => setAt(await api('/student/attempts/' + id))
  useEffect(() => { if (!at) run(async () => setList(await api('/student/assessments'))) }, [at?.id])
  useEffect(() => {
    if (!at) return
    const poll = setInterval(() => (at.status === 'in_progress' && new Date(at.expires_at) > Date.now() ? tick(n => n + 1) : load(at.id).catch(() => {})), at.status === 'in_progress' ? 1000 : 5000)
    return () => clearInterval(poll)
  }, [at])
  const open = a => run(async () => load(a.attempt_id || (await api(`/student/assessments/${a.id}/start`, 'POST')).attempt_id))
  if (!at) return <><div className="panel-header"><div><p className="eyebrow">Student workspace</p><h1>Your assessments</h1></div><span className="role-badge">Student</span></div><p className="error">{error}</p>
    {!list.length && <p>No assessments are assigned to you yet.</p>}
    {list.map(a => <section key={a.id}><h2>{a.title}</h2>
      <p>{a.time_limit_min} minutes. Due {new Date(a.deadline).toLocaleString()}</p>
      <button disabled={busy} onClick={() => open(a)}>{a.attempt_id ? 'Open' : 'Start'}</button></section>)}</>
  const live = at.status === 'in_progress'
  const left = Math.max(0, Math.floor((new Date(at.expires_at) - Date.now()) / 1000))
  return <><button onClick={() => setAt()}>Back</button>
    <h2>{live ? `Time left ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `${at.status.replace('_', ' ')}: ${at.total} / ${at.max_total}${at.status === 'evaluated' ? '' : ' so far'}`}</h2>
    <p className="error">{error}</p>
    {at.answers.map((a, i) => <section key={a.id}><h3>Question {i + 1} ({a.max_marks} mark{a.max_marks === 1 ? '' : 's'})</h3><p>{a.text}</p>
      {[1, 2].map(p => <div key={p}>
        {a.images[p] && <Photo id={a.images[p]} />}
        {live && <label>{a.images[p] ? 'Replace' : 'Add'} image {p}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={e => { const f = e.target.files[0]; if (f) run(async () => { await api(`/student/attempts/${at.id}/questions/${a.question_id}/images/${p}`, 'PUT', form(f)); await load(at.id) }) }} /></label>}
      </div>)}
      {!live && <Feedback a={a} />}</section>)}
    {live && <button disabled={busy} onClick={() => run(async () => { await api(`/student/attempts/${at.id}/submit`, 'POST'); await load(at.id) })}>Submit assessment</button>}</>
}
