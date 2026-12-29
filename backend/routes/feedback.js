/**
 * Feedback routes:
 *   - POST /api/feedback  (rate limited per IP: each one sends an email)
 */
const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');

/**
 * @param {import('../controllers/feedbackController')} controller
 * @returns {import('express').Router}
 */
function makeFeedbackRouter(controller) {
  const router = Router();
  // Counts are per running instance, like the scan limits. Ten leaves room for
  // several testers sharing one office or campus address.
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: 'Too much feedback sent from this network. Please try again in a few minutes.',
      code: 'RATE_LIMITED',
    },
  });
  router.post('/', limit, controller.postFeedback);
  return router;
}

module.exports = makeFeedbackRouter;
