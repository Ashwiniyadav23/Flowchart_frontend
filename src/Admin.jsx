import { useEffect, useState } from 'react'
import { api, form } from './api'
import { Feedback, Photo } from './ui'

const uid = () => Math.random().toString(36).slice(2, 10)
const criterion = () => ({ id: uid(), title: '', description: '', marks: 1 })
const question = () => ({ id: uid(), text: '', max_marks: 1, criteria: [criterion()] })
const blank = () => ({ title: '', time_limit_min: 30, deadline: '', student_emails: '', questions: [question()] })
const local = d => new Date(new Date(d) - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16)

export default function Admin() {
  const [list, setList] = useState([]), [subs, setSubs] = useState([]), [draft, setDraft] = useState(blank()), [msg, setMsg] = useState('')
  const [view, setView] = useState('overview'), [editorOpen, setEditorOpen] = useState(false), [search, setSearch] = useState('')
  const load = async () => {
    const [assessments, submissions] = await Promise.all([api('/admin/assessments'), api('/admin/submissions')])
    setList(assessments); setSubs(submissions)
  }
  const run = async (fn, ok) => { try { await fn(); await load(); setMsg(ok) } catch (e) { setMsg(e.message) } }
  useEffect(() => { run(async () => {}, '') }, [])
  const set = fn => setDraft(d => { const c = structuredClone(d); fn(c); return c })
  const field = (obj, key, apply, props = {}) => <input value={obj[key]} {...props} onChange={e => set(c => { apply(c)[key] = props.type === 'number' ? Number(e.target.value) : e.target.value })} />
  const save = () => {
    if (!draft.title.trim()) return setMsg('Add an assessment title before saving.')
    if (!draft.deadline || Number.isNaN(new Date(draft.deadline).getTime())) return setMsg('Choose a valid submission deadline.')
    if (new Date(draft.deadline) <= new Date()) return setMsg('The submission deadline must be in the future.')
    if (!draft.questions.length) return setMsg('Add at least one question.')
    if (draft.questions.some(q => !q.text.trim())) return setMsg('Add a prompt to every question before saving.')
    if (draft.questions.some(q => !q.criteria.length || q.criteria.some(c => !c.title.trim() || c.marks <= 0))) return setMsg('Add a title and positive marks for every rubric criterion.')
    const body = {
      ...draft,
      title: draft.title.trim(),
      deadline: new Date(draft.deadline).toISOString(),
      student_emails: draft.student_emails.split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
      questions: draft.questions.map(q => ({
        ...q,
        max_marks: q.criteria.reduce((sum, c) => sum + Number(c.marks || 0), 0),
      })),
    }
    delete body._id; delete body.status
    return run(async () => {
      if (draft._id) await api('/admin/assessments/' + draft._id, 'PUT', body)
      else await api('/admin/assessments', 'POST', body)
      setDraft(blank()); setEditorOpen(false)
    }, draft._id ? 'Assessment changes saved.' : 'Assessment created as a draft.')
  }
  const filteredSubs = subs.filter(s => `${s.student} ${s.title} ${s.status}`.toLowerCase().includes(search.toLowerCase()))
  const nav = [
    { id: 'overview', icon: '⌂', label: 'Overview' },
    { id: 'assessments', icon: '▤', label: 'Assessments', count: list.length },
    { id: 'submissions', icon: '◷', label: 'Submissions', count: subs.length },
  ]
  const editor = <div className="assessment-editor">
      <div className="editor-back-row"><button className="text-button" onClick={() => { setDraft(blank()); setEditorOpen(false); setMsg('') }}>← Back to assessments</button><span>Changes are saved as a draft until you publish.</span></div>
      <section className="editor-card">
        <div className="editor-section-heading"><div><p className="eyebrow">01 · Assessment setup</p><h2>Give it the essentials</h2><p>Set a clear title, timing, and who can take this assessment.</p></div></div>
        <label className="form-field">Assessment title{field(draft, 'title', c => c, { placeholder: 'e.g. Introduction to flowcharts' })}</label>
        <div className="editor-field-grid">
          <label className="form-field">Time limit <span className="label-hint">minutes</span>{field(draft, 'time_limit_min', c => c, { type: 'number', min: 1, max: 600 })}</label>
          <label className="form-field">Submission deadline{field(draft, 'deadline', c => c, { type: 'datetime-local' })}</label>
        </div>
        <label className="form-field">Limit access to specific students <span className="label-hint">optional</span>{field(draft, 'student_emails', c => c, { placeholder: 'student@example.com, another@example.com' })}</label>
        <p className="field-hint">Leave blank to make this assessment available to every student account.</p>
      </section>
      <div className="questions-section-heading"><div><p className="eyebrow">02 · Questions and scoring</p><h2>Build your assessment</h2><p>Add question prompts and define how each answer will be graded.</p></div><span className="question-count">{draft.questions.length} question{draft.questions.length === 1 ? '' : 's'}</span></div>
      {draft.questions.map((q, i) => <section className="question-editor-card" key={q.id}>
        <div className="question-editor-top"><span className="question-index">{String(i + 1).padStart(2, '0')}</span><div className="question-editor-title"><strong>Question {i + 1}</strong><span>Student prompt and marking rubric</span></div>
          <span className="question-total">{q.criteria.reduce((sum, c) => sum + Number(c.marks || 0), 0)} marks</span>
          <button className="icon-button danger-button" disabled={draft.questions.length === 1} aria-label={`Remove question ${i + 1}`} onClick={() => set(c => c.questions.splice(i, 1))}>×</button></div>
        <label className="form-field question-prompt">Question prompt<textarea rows="4" placeholder="Describe the task students should solve. Include any requirements or constraints." value={q.text} onChange={e => set(c => { c.questions[i].text = e.target.value })} /></label>
        <div className="rubric-header"><div><strong>Grading rubric</strong><span>Marks for each criterion add up to this question’s total.</span></div><span className="rubric-total">{q.criteria.reduce((sum, c) => sum + Number(c.marks || 0), 0)} total marks</span></div>
        <div className="criterion-list">{q.criteria.map((r, j) => <div className="criterion-editor-row" key={r.id}>
          <div className="criterion-index">Criterion {j + 1}</div>
          <label className="form-field">Criterion title{field(r, 'title', c => c.questions[i].criteria[j], { placeholder: 'e.g. Correct decision logic' })}</label>
          <label className="form-field">What to look for{field(r, 'description', c => c.questions[i].criteria[j], { placeholder: 'Describe what earns these marks' })}</label>
          <label className="form-field marks-field">Marks{field(r, 'marks', c => c.questions[i].criteria[j], { type: 'number', min: 0.5, step: 0.5 })}</label>
          <button className="remove-criterion" disabled={q.criteria.length === 1} aria-label={`Remove criterion ${j + 1}`} onClick={() => set(c => c.questions[i].criteria.splice(j, 1))}>Remove</button></div>)}</div>
        <button className="add-criterion" onClick={() => set(c => c.questions[i].criteria.push(criterion()))}>＋ Add rubric criterion</button>
        {draft._id && <label className="form-field reference-upload">Reference flowchart <span className="label-hint">optional</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => e.target.files[0] && run(() => api(`/admin/assessments/${draft._id}/questions/${q.id}/reference`, 'PUT', form(e.target.files[0])), 'Reference image uploaded.')} /><span className="field-hint">Upload a reference image to help guide AI grading.</span></label>}
      </section>)}
      <button className="add-question-button" onClick={() => set(c => c.questions.push(question()))}>＋ Add another question</button>
      <div className="editor-footer"><div><strong>{draft.questions.length} question{draft.questions.length === 1 ? '' : 's'}</strong><span>{draft.questions.reduce((sum, q) => sum + q.criteria.reduce((points, c) => points + Number(c.marks || 0), 0), 0)} total marks</span></div>
        <div><button className="secondary" onClick={() => { setDraft(blank()); setEditorOpen(false); setMsg('') }}>Cancel</button><button onClick={save}>{draft._id ? 'Save changes' : 'Save as draft'}</button></div></div>
    </div>
  return <div className="admin-layout">
    <aside className="admin-sidebar">
      <p className="sidebar-label">WORKSPACE</p>
      <nav aria-label="Admin sections">{nav.map(item => <button key={item.id} className={`nav-item ${view === item.id ? 'selected' : ''}`} onClick={() => { setView(item.id); setEditorOpen(false) }}>
        <span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>{item.count != null && <span className="nav-count">{item.count}</span>}
      </button>)}</nav>
      <div className="sidebar-note"><span className="note-icon">i</span><p>Keep your assessments organized and review learner progress in one place.</p></div>
    </aside>
    <div className="admin-content">
      <div className="panel-header"><div><p className="eyebrow">Admin workspace</p><h1>{view === 'overview' ? 'Overview' : view === 'assessments' ? 'Manage assessments' : 'Submissions'}</h1></div>
        {view === 'assessments' && !editorOpen && <button onClick={() => { setDraft(blank()); setEditorOpen(true) }}>＋ New assessment</button>}
        {view === 'submissions' && <button className="secondary" onClick={() => run(async () => {}, 'Updated just now')}>↻ Refresh</button>}
      </div>
      {msg && <p className="status" role="status">{msg}</p>}
      {view === 'overview' && <div className="dashboard-view">
        <p className="intro-copy">A quick snapshot of your assessments and learner activity.</p>
        <div className="stat-grid">
          <button className="stat-card" onClick={() => setView('assessments')}><span className="stat-label">Total assessments</span><strong>{list.length}</strong><span className="stat-foot">View assessment list <b>→</b></span></button>
          <button className="stat-card" onClick={() => setView('assessments')}><span className="stat-label">Published</span><strong>{list.filter(a => a.status === 'published').length}</strong><span className="stat-foot">Ready for students <b>→</b></span></button>
          <button className="stat-card" onClick={() => setView('submissions')}><span className="stat-label">Submissions</span><strong>{subs.length}</strong><span className="stat-foot">Review learner work <b>→</b></span></button>
        </div>
        <div className="overview-lower">
          <section><div className="section-heading"><div><p className="eyebrow">Your library</p><h2>Recent assessments</h2></div><button className="text-button" onClick={() => setView('assessments')}>View all →</button></div>
            {!list.length ? <p className="empty-state">No assessments yet. Create one to get started.</p> : list.slice(0, 4).map(a => <div className="overview-row" key={a._id}><div><strong>{a.title}</strong><span>{a.questions.length} question{a.questions.length === 1 ? '' : 's'}</span></div><span className={`status-pill ${a.status}`}>{a.status}</span></div>)}
          </section>
          <section className="quick-action"><div className="quick-icon">＋</div><p className="eyebrow">Ready to begin?</p><h2>Create an assessment</h2><p className="muted">Set a rubric, a deadline, and let students submit their flowcharts.</p><button onClick={() => { setDraft(blank()); setView('assessments'); setEditorOpen(true) }}>Create assessment</button></section>
        </div>
      </div>}
      {view === 'assessments' && (editorOpen ? editor : <div className="assessment-view">
        <p className="intro-copy">Create, publish, and manage the assessments available to your students.</p>
        {!list.length ? <section className="empty-state-card"><div className="empty-icon">▤</div><h2>No assessments yet</h2><p>Create your first assessment to start collecting student work.</p><button onClick={() => { setDraft(blank()); setEditorOpen(true) }}>＋ Create assessment</button></section> :
          <div className="assessment-list">{list.map(a => <section className="assessment-card" key={a._id}><div className="assessment-card-main"><div className="assessment-symbol">▤</div><div><div className="assessment-title-row"><h2>{a.title}</h2><span className={`status-pill ${a.status}`}>{a.status}</span></div><p>{a.questions.length} question{a.questions.length === 1 ? '' : 's'} <span className="dot-separator">•</span> {a.time_limit_min} min <span className="dot-separator">•</span> Due {new Date(a.deadline).toLocaleDateString()}</p></div></div>
            <div className="assessment-actions"><button className="secondary" onClick={() => { setDraft({ ...a, deadline: local(a.deadline), student_emails: a.student_emails.join(', ') }); setEditorOpen(true) }}>Edit</button>
              {a.status !== 'published' && <button onClick={() => run(() => api(`/admin/assessments/${a._id}/publish`, 'POST'), 'Assessment published')}>Publish</button>}
              <button className="danger-button" onClick={() => run(() => api('/admin/assessments/' + a._id, 'DELETE'), 'Assessment removed')}>Delete</button></div></section>)}</div>}
      </div>)}
      {view === 'submissions' && <div className="submission-view">
        <p className="intro-copy">Review student work, check AI-assisted grading, and provide final feedback.</p>
        <div className="submission-toolbar"><div className="submission-search"><span aria-hidden="true">⌕</span><input aria-label="Search submissions" placeholder="Search by student or assessment" value={search} onChange={e => setSearch(e.target.value)} /></div><span className="results-count">{filteredSubs.length} submission{filteredSubs.length === 1 ? '' : 's'}</span></div>
        {!filteredSubs.length ? <section className="empty-state-card"><div className="empty-icon">◷</div><h2>{subs.length ? 'No matching submissions' : 'No submissions yet'}</h2><p>{subs.length ? 'Try another student or assessment name.' : 'Submitted student work will appear here for review.'}</p>{subs.length > 0 && <button className="secondary" onClick={() => setSearch('')}>Clear search</button>}</section> :
          <div className="submission-list">{filteredSubs.map(s => <details className="submission-card" key={s.id}><summary><div className="submission-person"><span className="avatar">{s.student.slice(0, 1).toUpperCase()}</span><div><strong>{s.student}</strong><span>{s.title}</span></div></div><div className="submission-score"><span className={`status-pill ${s.status}`}>{s.status.replace('_', ' ')}</span><strong>{s.total} <small>/ {s.max_total}</small></strong></div><span className="expand-icon">⌄</span></summary>
            <div className="submission-review">{s.answers.map(a => <Review key={a.id} a={a} run={run} />)}</div>
          </details>)}</div>}
      </div>}
    </div>
  </div>
}

function Review({ a, run }) {
  const [marks, setMarks] = useState(() => a.rubric.map(r => ({ id: r.id, marks: a.criteria.find(c => c.id === r.id)?.marks ?? 0, reason: a.criteria.find(c => c.id === r.id)?.reason ?? '' })))
  const [feedback, setFeedback] = useState(a.feedback)
  const change = (i, k, v) => setMarks(marks.map((m, j) => j === i ? { ...m, [k]: v } : m))
  return <section><p>{a.text}</p>{Object.values(a.images).map(id => <Photo key={id} id={id} />)}<Feedback a={a} />
    {a.rubric.map((r, i) => <div key={r.id}><label>{r.title} (out of {r.marks})<input type="number" step="0.5" value={marks[i].marks} onChange={e => change(i, 'marks', Number(e.target.value))} /></label>
      <input placeholder="Reason" value={marks[i].reason} onChange={e => change(i, 'reason', e.target.value)} /></div>)}
    <textarea placeholder="Feedback for the student" value={feedback} onChange={e => setFeedback(e.target.value)} />
    <button onClick={() => run(() => api(`/admin/answers/${a.id}/override`, 'PUT', { criteria: marks, feedback }), 'Marks updated')}>Save marks</button>
    <button onClick={() => run(() => api(`/admin/answers/${a.id}/re-evaluate`, 'POST'), 'Queued again')}>Evaluate again</button></section>
}
