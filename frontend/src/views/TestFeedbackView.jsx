import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input } from '../design-system'
import { apiClient } from '../lib/apiClient'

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

/** Moves screen readers and the view to the thank-you message. */
const focusOnMount = (element) => element?.focus()

export default function TestFeedbackView({ client = apiClient }) {
  const [answers, setAnswers] = useState({})
  const [email, setEmail] = useState('')
  const [linkedIn, setLinkedIn] = useState('')
  const [status, setStatus] = useState('editing') // 'editing' | 'sending' | 'sent'
  const [error, setError] = useState('')
  const sending = status === 'sending'

  function setAnswer(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setStatus('sending')
    setError('')
    try {
      await client.sendFeedback({
        answers: [
          ...QUESTIONS.map((q) => ({ question: q.label, answer: answers[q.id] || '' })),
          ...(linkedIn.trim() ? [{ question: 'LinkedIn', answer: linkedIn }] : []),
        ],
        replyTo: email.trim() || undefined,
      })
      setStatus('sent')
    } catch (err) {
      // The form stays filled in, so nothing the tester wrote is lost.
      setError(err.message)
      setStatus('editing')
    }
  }

  if (status === 'sent') {
    return (
      <div style={{ width: '100%', maxWidth: 720, margin: '0 auto', padding: '96px 24px', boxSizing: 'border-box', textAlign: 'center' }}>
        <h1 ref={focusOnMount} tabIndex={-1} style={{ fontSize: 'var(--text-2xl)', margin: '0 0 12px', outline: 'none' }}>
          Thank you for your feedback
        </h1>
        <p style={{ font: 'var(--font-body)', color: 'var(--text-body)', lineHeight: 1.7, margin: '0 0 24px' }}>
          Your answers have been sent, and they’ll help make Vizably better.
        </p>
        <Link to="/" style={{ color: 'var(--text-link)', font: 'var(--font-label)' }}>Back to Vizably</Link>
      </div>
    )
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
              // A new tab, so answers already typed below are not lost.
              <Link to="/" target="_blank" rel="noopener" style={{ display: 'inline-block', marginTop: 10, color: 'var(--accent)', font: 'var(--font-label)' }}>
                Open the scanner (opens in a new tab)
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
                maxLength={2000}
                value={answers[q.id] || ''}
                onChange={(event) => setAnswer(q.id, event.target.value)}
                style={fieldStyle}
              />
            )}
          </div>
        ))}
        <Input
          label="Your email (optional)"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          hint="Only if you’re happy for us to follow up."
        />
        <Input
          label="Your LinkedIn (optional)"
          maxLength={200}
          value={linkedIn}
          onChange={(event) => setLinkedIn(event.target.value)}
          hint="Your username or a link to your profile."
        />
        <p style={{ font: 'var(--font-body)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
          Your answers are emailed to the Vizably team through a service called Resend. Please don’t include passwords or private links.
        </p>
        <Button type="submit" pill disabled={sending} style={{ alignSelf: 'flex-start' }}>
          {sending ? 'Sending…' : 'Send feedback'}
        </Button>
        {error && (
          <p role="alert" style={{ font: 'var(--font-body)', color: 'var(--sev-critical-fg)', lineHeight: 1.5, margin: 0 }}>{error}</p>
        )}
      </form>
    </div>
  )
}
