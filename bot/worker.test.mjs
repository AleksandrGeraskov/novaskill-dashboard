import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { findEmails, reply } from './worker.mjs';
const env = { FORM_ID: 'x', EMAIL_FIELD: 'entry.1', WEBHOOK_SECRET: 's' };
const ok = async () => new Response('', { status: 200 });
const bad = async () => new Response('', { status: 400 });

test('находит имейлы', () => {
  assert.deepEqual(findEmails('a@b.ru'), ['a@b.ru']);
  assert.deepEqual(findEmails('Пишите: Ivan.Petrov+hr@mail.example.com, или x_1@ya.ru.'), ['Ivan.Petrov+hr@mail.example.com', 'x_1@ya.ru']);
  assert.deepEqual(findEmails('почта@пример.рф'), ['почта@пример.рф']);
  assert.deepEqual(findEmails('a@b.ru a@b.ru'), ['a@b.ru']);
  for (const s of ['', 'привет', 'a@b', '@iloyou', 'a@.ru']) assert.deepEqual(findEmails(s), []);
});
test('ответы', async () => {
  assert.match(await reply('/start', env, ok), /Пришлите имейл/);
  assert.match(await reply('a@b.ru', env, ok), /^Записал в таблицу: a@b\.ru$/);
  assert.match(await reply('a@b.ru', env, bad), /Не получилось/);
  assert.match(await reply('привет', env, ok), /Не вижу/);
});
test('чужой запрос отклоняется', async () => {
  const r = await worker.fetch(new Request('https://x/', { method: 'POST', body: '{}' }), env);
  assert.equal(r.status, 403);
});
