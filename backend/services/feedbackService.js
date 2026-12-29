/**
 * FeedbackService — emails usability-test answers to the team through Resend's
 * HTTP API. Nothing is stored: the inbox is the only copy.
 */
const RESEND_URL = 'https://api.resend.com/emails';

// Resend's shared sender. It only delivers to the address the Resend account
// was created with, so EMAIL_TO must be that address until a domain
// is verified there.
const FROM = 'Vizably <onboarding@resend.dev>';

class FeedbackService {
  /**
   * @param {object} [deps]
   * @param {string} [deps.apiKey]
   * @param {string} [deps.to]  inbox that receives the feedback
   * @param {typeof fetch} [deps.fetchImpl]
   */
  constructor({ apiKey, to, fetchImpl } = {}) {
    this.apiKey = apiKey ?? process.env.RESEND_API_KEY;
    this.to = to ?? process.env.EMAIL_TO;
    this.fetchImpl = fetchImpl ?? globalThis.fetch;
  }

  /**
   * @param {object} feedback
   * @param {{ question: string, answer: string }[]} feedback.answers
   * @param {string} [feedback.replyTo]  the tester's address, if they gave one
   */
  async send({ answers, replyTo }) {
    if (!this.apiKey || !this.to) {
      throw new Error('RESEND_API_KEY and EMAIL_TO are required to send feedback');
    }

    const res = await this.fetchImpl(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      // Plain text only, so nothing a tester types is ever rendered as HTML.
      body: JSON.stringify({
        from: FROM,
        to: [this.to],
        subject: 'Vizably usability feedback',
        text: answers
          .map(({ question, answer }) => `${question}\n${answer.trim() || '(blank)'}`)
          .join('\n\n'),
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`Resend refused the feedback email (${res.status}): ${await res.text()}`);
    }
  }
}

module.exports = FeedbackService;
