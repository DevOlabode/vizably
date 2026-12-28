import { useState } from 'react'
import { Link } from 'react-router-dom'

const MAILTO = 'solabode223@gmail.com'

const TASKS = [
  ['First impression', 'Without looking at any documentation, what do you think Vizably does?'],
  ['Run a scan', 'Scan a website you know.'],
  ['Understand a result', 'Pick one issue and explain what you think the problem is.'],
  ['Fixability', "Based on Vizably's explanation, do you know how you would fix it?"],
  ['Overall', 'Would this be useful in your normal development workflow?'],
]

/** important: the questions that matter most in a session. */
const QUESTIONS = [
  { id: 'purpose', label: 'What did you think Vizably was for?', important: true },
  { id: 'confusing', label: 'Was anything confusing?' },
  { id: 'ease', label: 'How easy was it to run a scan?', scale: true },
  { id: 'usefulness', label: 'How useful were the scan results?', scale: true },
  { id: 'meaning', label: 'Did you understand what each issue meant?', important: true },
  { id: 'fix', label: 'Did the suggested fix give you enough information to act?', important: true },
  { id: 'frustrating', label: 'What was the most frustrating part?', important: true },
  { id: 'useful', label: 'What was the most useful part?' },
  { id: 'change', label: 'What would you change?' },
  { id: 'again', label: 'Would you use Vizably again? Why or why not?', important: true },
  { id: 'site', label: 'Which site did you scan, and did it work?' },
  { id: 'wrong', label: 'Was any finding wrong or useless?' },
  { id: 'only', label: 'Could you fix an issue using only what Vizably told you?' },
  { id: 'switch', label: 'What do you use now, and why would or wouldn’t you switch?' },
]

const labelStyle = {
  display: 'block',
  font: 'var(--font-label)',
  color: 'var(--text-strong)',
  marginBottom: 7,
}

const fieldStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: 12,
  border: '1px solid var(--border-strong)',
  borderRadius: 'var(--radius-md)',
  background: 'var(--surface-card)',
  color: 'var(--text-strong)',
  font: 'var(--font-body)',
}

export default function TestFeedbackView() {
  const [answers, setAnswers] = useState({})

  function setAnswer(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const body = QUESTIONS.map((q) => `${q.label}\n${(answers[q.id] || '').trim() || '(blank)'}`).join('\n\n')
    window.location.href = `mailto:${MAILTO}?subject=${encodeURIComponent('Vizably test feedback')}&body=${encodeURIComponent(body)}`
  }

  return (
    <div style={{ width: '100%', maxWidth: 720, margin: '0 auto', padding: '52px 24px 80px', boxSizing: 'border-box' }}>
      <p style={{ font: 'var(--font-label)', color: 'var(--accent)', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 10px' }}>
        Usability test
      </p>
      <h1 style={{ fontSize: 'var(--text-2xl)', margin: '0 0 12px' }}>Try Vizably, then tell us where it failed</h1>
      <p style={{ font: 'var(--font-body)', color: 'var(--text-body)', lineHeight: 1.7, margin: '0 0 28px' }}>
        Work through the tasks in order, then answer the questions below. There are no right or wrong answers. If something is unclear, that is exactly what we want to hear.
      </p>

      <ol style={{ margin: '0 0 40px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {TASKS.map(([title, prompt], i) => (
          <li key={title} style={{ padding: '14px 16px', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ font: 'var(--font-label)', color: 'var(--text-strong)', marginBottom: 6 }}>Task {i + 1} — {title}</div>
            <p style={{ font: 'var(--font-body)', color: 'var(--text-body)', lineHeight: 1.6, margin: 0 }}>“{prompt}”</p>
            {i === 1 && (
              <Link to="/" style={{ display: 'inline-block', marginTop: 10, color: 'var(--accent)', font: 'var(--font-label)' }}>
                Open the scanner
              </Link>
            )}
          </li>
        ))}
      </ol>

      <h2 style={{ fontSize: 'var(--text-xl)', margin: '0 0 8px' }}>Feedback</h2>
      <p style={{ font: 'var(--font-body)', color: 'var(--text-muted)', lineHeight: 1.6, margin: '0 0 20px' }}>
        After the tasks. Questions marked “most important” are the ones to make sure you get an answer for.
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {QUESTIONS.map((q, i) => (
          <div key={q.id}>
            <label htmlFor={q.id} style={labelStyle}>
              {i + 1}. {q.label}
              {q.important && (
                <span style={{ color: 'var(--accent)', fontWeight: 'var(--weight-semibold)' }}> — most important</span>
              )}
            </label>
            {q.scale ? (
              <select
                id={q.id}
                value={answers[q.id] || ''}
                onChange={(event) => setAnswer(q.id, event.target.value)}
                style={{ ...fieldStyle, height: 44 }}
              >
                <option value="">1 to 5</option>
                {['1', '2', '3', '4', '5'].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            ) : (
              <textarea
                id={q.id}
                rows={3}
                value={answers[q.id] || ''}
                onChange={(event) => setAnswer(q.id, event.target.value)}
                style={fieldStyle}
              />
            )}
          </div>
        ))}
        <button type="submit" style={{
          alignSelf: 'flex-start', padding: '10px 22px', borderRadius: 'var(--radius-pill)',
          border: '1px solid var(--accent)', background: 'var(--accent)', color: '#fff',
          font: 'var(--font-label)', cursor: 'pointer',
        }}>
          Send feedback
        </button>
      </form>
    </div>
  )
}
