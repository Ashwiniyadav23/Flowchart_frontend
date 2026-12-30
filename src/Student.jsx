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

  if (!at) return <div className="student-page">
    <div className="student-page-header">
      <div>
        <p className="eyebrow">Student workspace</p>
        <h1>Your assessments</h1>
        <p className="page-description">Review your assignments and continue where you left off.</p>
      </div>
      <span className="role-badge">Student</span>
    </div>
    {error && <p className="error-banner" role="alert">{error}</p>}
    {!list.length ? <section className="empty-state-card student-empty-state">
      <div className="empty-icon" aria-hidden="true">▤</div>
      <h2>No assessments yet</h2>
      <p>When an assessment is assigned to you, it will appear here.</p>
    </section> : <div className="student-assessment-list">
      {list.map(a => <section className="student-assessment-card" key={a.id}>
        <div className="student-assessment-main">
          <div className="assessment-symbol" aria-hidden="true">▤</div>
          <div className="student-assessment-details">
            <div className="student-assessment-title">
              <h2>{a.title}</h2>
              <span className={`status-pill ${a.attempt_id ? 'in_progress' : 'published'}`}>{a.attempt_id ? 'In progress' : 'Ready'}</span>
            </div>
            <div className="student-assessment-meta">
              <span>{a.time_limit_min} minutes</span>
              <span>Due {new Date(a.deadline).toLocaleString()}</span>
            </div>
          </div>
        </div>
        <button className="student-assessment-action" disabled={busy} onClick={() => open(a)}>
          {a.attempt_id ? 'Continue assessment' : 'Start assessment'} <span aria-hidden="true">→</span>
        </button>
      </section>)}
    </div>}
  </div>

  const live = at.status === 'in_progress'
  const left = Math.max(0, Math.floor((new Date(at.expires_at) - Date.now()) / 1000))
  return <div className="attempt-page">
    <div className="attempt-toolbar">
      <button className="text-button" onClick={() => setAt()}>← All assessments</button>
      <div className="attempt-toolbar-meta">
        <span className={`status-pill ${at.status}`}>{at.status.replace('_', ' ')}</span>
        {live && <div className="attempt-timer"><span>Time remaining</span><strong>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</strong></div>}
      </div>
    </div>
    <div className="attempt-page-heading">
      <div>
        <p className="eyebrow">{live ? 'Assessment in progress' : 'Assessment results'}</p>
        <h1>{live ? 'Complete your questions' : 'Your submission'}</h1>
        <p className="page-description">{at.answers.length} question{at.answers.length === 1 ? '' : 's'} · {at.max_total} total marks</p>
      </div>
      {!live && <div className="attempt-score-card"><span>Score</span><strong>{at.total}<small> / {at.max_total}</small></strong></div>}
    </div>
    {error && <p className="error-banner" role="alert">{error}</p>}
    <div className="student-question-list">
      {at.answers.map((a, i) => <section className="student-question-card" key={a.id}>
        <div className="student-question-header">
          <span className="question-index">{String(i + 1).padStart(2, '0')}</span>
          <div><p className="eyebrow">Question {i + 1}</p><h2>{a.max_marks} possible marks</h2></div>
          <span className="question-total">{a.max_marks} marks</span>
        </div>
        <div className="question-prompt-copy">{a.text}</div>
        {live && <p className="field-hint upload-instruction">Upload up to two clear photos of your flowchart.</p>}
        <div className="answer-image-grid">
          {[1, 2].map(p => {
            if (!live && !a.images[p]) return null
            return <div className="answer-image-slot" key={p}>
              {a.images[p] ? <Photo id={a.images[p]} /> : <div className="empty-image-slot"><span aria-hidden="true">＋</span><span>Photo {p}</span></div>}
              {live && <label className="image-upload-control">{a.images[p] ? 'Replace photo' : `Add photo ${p}`}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
                  onChange={e => { const f = e.target.files[0]; if (f) run(async () => { await api(`/student/attempts/${at.id}/questions/${a.question_id}/images/${p}`, 'PUT', form(f)); await load(at.id) }) }} />
              </label>}
            </div>
          })}
        </div>
        {!live && <Feedback a={a} />}
      </section>)}
    </div>
    {live && <button className="submit-assessment-button" disabled={busy} onClick={() => run(async () => { await api(`/student/attempts/${at.id}/submit`, 'POST'); await load(at.id) })}>Submit assessment</button>}
  </div>
}
