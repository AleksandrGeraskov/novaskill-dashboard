// Подключает бота к Worker и задаёт описание. Запуск из папки bot: node --env-file=.dev.vars setup.mjs
const URL_ = 'https://email-to-sheet-bot.rentalprofile.workers.dev/';
const call = async (method, body) => {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
};
let hook;
for (let i = 0; i < 5; i++) {
  hook = await call('setWebhook', { url: URL_, secret_token: process.env.WEBHOOK_SECRET, allowed_updates: ['message'] });
  if (hook.ok) break;
  await new Promise((r) => setTimeout(r, 6000));
}
console.log('вебхук:', hook.ok, hook.description);
console.log('описание:', (await call('setMyDescription', { description: 'Пришлите имейл, и он появится в Google Таблице на листе «Задача 2».' })).ok);
