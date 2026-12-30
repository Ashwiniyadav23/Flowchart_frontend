import { useEffect, useState } from 'react'
import { api } from './api'

export function Photo({ id }) {
  const [url, setUrl] = useState()
  useEffect(() => {
    let u
    api('/files/' + id).then(b => setUrl(u = URL.createObjectURL(b))).catch(() => {})
    return () => u && URL.revokeObjectURL(u)
  }, [id])
  return url ? <img className="uploaded-flowchart" src={url} alt="Uploaded flowchart" /> : <p className="loading-state">Loading image…</p>
}

export function Feedback({ a }) {
  return <div className="feedback-panel">
    <div className="feedback-heading">
      <span className={`status-pill ${a.status}`}>{a.status.replace('_', ' ')}</span>
      {a.score != null && <strong>{a.score} <small>/ {a.max_marks}</small></strong>}
    </div>
    {a.review_reason && <p className="feedback-review-reason">{a.review_reason}</p>}
    {a.criteria.length > 0 && <ul className="feedback-criteria">{a.criteria.map(c => <li key={c.id}>
      <span>{a.rubric.find(r => r.id === c.id)?.title}</span><strong>{c.marks}</strong>{c.reason && <p>{c.reason}</p>}
    </li>)}</ul>}
    {a.feedback && <p className="feedback-note">{a.feedback}</p>}
    {a.suggestions.length > 0 && <p className="feedback-suggestions"><strong>To improve</strong>{a.suggestions.join(' ')}</p>}
  </div>
}
