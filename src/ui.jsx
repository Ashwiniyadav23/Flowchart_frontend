import { useEffect, useState } from 'react'
import { api } from './api'

export function Photo({ id }) {
  const [url, setUrl] = useState()
  useEffect(() => {
    let u
    api('/files/' + id).then(b => setUrl(u = URL.createObjectURL(b))).catch(() => {})
    return () => u && URL.revokeObjectURL(u)
  }, [id])
  return url ? <img src={url} alt="Uploaded flowchart" /> : <p>Loading image</p>
}

export function Feedback({ a }) {
  return <div>
    <p><b>{a.status.replace('_', ' ')}</b>{a.score != null && `: ${a.score} / ${a.max_marks}`}</p>
    {a.review_reason && <p>{a.review_reason}</p>}
    <ul>{a.criteria.map(c => <li key={c.id}>{a.rubric.find(r => r.id === c.id)?.title}: {c.marks}. {c.reason}</li>)}</ul>
    {a.feedback && <p>{a.feedback}</p>}
    {a.suggestions.length > 0 && <p>To improve: {a.suggestions.join(' ')}</p>}
  </div>
}
