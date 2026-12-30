// Telegram-бот: имейл из чата попадает в Google Таблицу на лист «Задача 2».
// Путь: Telegram → этот Worker → Google Форма, привязанная к таблице → новая строка.
// Секреты: TELEGRAM_TOKEN, WEBHOOK_SECRET. Переменные: FORM_ID, EMAIL_FIELD.
const EMAIL = /[\p{L}\p{N}._%+'-]+@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+[\p{L}][\p{L}\p{N}-]*[\p{L}\p{N}]/gu;

export const findEmails = (text) => [...new Set((text.match(EMAIL) ?? []).map((e) => e.replace(/^[.'-]+/, '')))].slice(0, 20);

export async function saveEmail(email, env, send = fetch) {
  const r = await send(`https://docs.google.com/forms/d/e/${env.FORM_ID}/formResponse`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ [env.EMAIL_FIELD]: email }),
    redirect: 'manual',
  });
  await r.body?.cancel();
  if (r.status !== 200) throw new Error(`Форма ответила ${r.status}`);
}

export async function reply(text, env, send = fetch) {
  if (/^\/start\b/.test(text)) return 'Здравствуйте! Пришлите имейл, и я добавлю его в таблицу на лист «Задача 2».';
  const emails = findEmails(text);
  if (!emails.length) return 'Не вижу здесь имейла. Пришлите адрес в таком виде: name@example.com';
  const saved = [], failed = [];
  for (const e of emails) {
    try { await saveEmail(e, env, send); saved.push(e); } catch (err) { console.error(err.message); failed.push(e); }
  }
  return [saved.length && `Записал в таблицу: ${saved.join(', ')}`, failed.length && `Не получилось записать: ${failed.join(', ')}. Пришлите ещё раз через минуту.`].filter(Boolean).join('\n');
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('ok');
    if (!env.WEBHOOK_SECRET || request.headers.get('x-telegram-bot-api-secret-token') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
    const { message } = await request.json();
    if (message?.chat) {
      const text = await reply(message.text ?? message.caption ?? '', env);
      // Ответ прямо в теле вебхука: Telegram сам выполнит sendMessage.
      return Response.json({ method: 'sendMessage', chat_id: message.chat.id, text, link_preview_options: { is_disabled: true } });
    }
    return new Response('ok');
  },
};
