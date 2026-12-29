/**
 * FeedbackController — owns request/response for the usability feedback form.
 */
const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;

class FeedbackController {
  /**
   * @param {object} deps
   * @param {import('../services/feedbackService')} deps.feedbackService
   */
  constructor({ feedbackService }) {
    this.feedbackService = feedbackService;
    this.postFeedback = this.postFeedback.bind(this);
  }

  /**
   * POST /api/feedback
   * Body: { answers: { question: string, answer: string }[], replyTo?: string }
   */
  async postFeedback(req, res) {
    const { answers, replyTo } = req.body || {};
    const wellFormed =
      Array.isArray(answers) &&
      answers.every((a) => typeof a?.question === 'string' && typeof a?.answer === 'string');
    if (!wellFormed) {
      return res.status(400).json({ error: 'answers must be a list of { question, answer }' });
    }
    if (!answers.some((a) => a.answer.trim())) {
      return res.status(400).json({ error: 'Please answer at least one question.' });
    }
    if (replyTo && !(typeof replyTo === 'string' && EMAIL.test(replyTo))) {
      return res.status(400).json({ error: 'Please check your email address, or leave it blank.' });
    }

    try {
      await this.feedbackService.send({ answers, replyTo });
      return res.status(201).json({ success: true });
    } catch (err) {
      console.error('Failed to send feedback:', err.message);
      return res.status(502).json({
        error: 'Your feedback couldn’t be sent. Please try again in a few minutes.',
      });
    }
  }
}

module.exports = FeedbackController;
