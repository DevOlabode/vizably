/**
 * POST /api/feedback — emails usability answers through Resend. `fetch` is
 * always faked here, so a real key in .env can never send an email from tests.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

require('./helpers/testEnv');
const { buildApp } = require('../app');
const FeedbackService = require('../services/feedbackService');

const ANSWERS = [
  { question: 'Was anything confusing?', answer: ' The <b>score</b> ' },
  { question: 'What would you change?', answer: '' },
];

function setup({ response = new Response('{"id":"1"}'), apiKey = 're_test', to = 'team@example.com' } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return response;
  };
  const app = buildApp({ feedbackService: new FeedbackService({ apiKey, to, fetchImpl }) });
  return { calls, post: (body) => request(app).post('/api/feedback').send(body) };
}

test('emails the answers as plain text to the configured inbox', async () => {
  const { calls, post } = setup();
  const res = await post({ answers: ANSWERS, replyTo: 'tester@example.com' });

  assert.equal(res.status, 201);
  assert.deepEqual(res.body, { success: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer re_test');
  assert.deepEqual(calls[0].body.to, ['team@example.com']);
  assert.equal(calls[0].body.reply_to, 'tester@example.com');
  assert.equal(
    calls[0].body.text,
    'Was anything confusing?\nThe <b>score</b>\n\nWhat would you change?\n(blank)',
  );
  assert.equal(calls[0].body.html, undefined);
});

test('the recipient cannot be chosen by the caller, and replyTo is optional', async () => {
  const { calls, post } = setup();
  const res = await post({ answers: ANSWERS, to: 'victim@example.com' });

  assert.equal(res.status, 201);
  assert.deepEqual(calls[0].body.to, ['team@example.com']);
  assert.equal('reply_to' in calls[0].body, false);
});

test('rejects bad input without sending anything', async () => {
  const { calls, post } = setup();
  const bad = [
    undefined,
    { answers: 'hello' },
    { answers: [null] },
    { answers: [{ question: 'Q', answer: 5 }] },
    { answers: [] },
    { answers: [{ question: 'Q', answer: '   ' }] },
    { answers: ANSWERS, replyTo: 'not an email' },
    { answers: ANSWERS, replyTo: ['a@example.com', 'b@example.com'] },
  ];
  for (const body of bad) {
    const res = await post(body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.ok(res.body.error);
  }
  assert.equal(calls.length, 0);
});

test('reports a failure, without leaking details, when Resend refuses the email', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const { post } = setup({ response: new Response('{"message":"API key is invalid"}', { status: 401 }) });
  const res = await post({ answers: ANSWERS });

  assert.equal(res.status, 502);
  assert.match(res.body.error, /couldn’t be sent/);
  assert.doesNotMatch(res.text, /API key/);
  assert.match(log.mock.calls[0].arguments.join(' '), /401.*API key is invalid/);
});

test('reports a failure when the key or inbox is not configured', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { calls, post } = setup({ apiKey: '' });

  assert.equal((await post({ answers: ANSWERS })).status, 502);
  assert.equal(calls.length, 0);
});

test('stops one network from flooding the inbox', async () => {
  const { calls, post } = setup();
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await post({ answers: ANSWERS })).status, 201);
  }
  const blocked = await post({ answers: ANSWERS });

  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.code, 'RATE_LIMITED');
  assert.equal(calls.length, 10);
});
