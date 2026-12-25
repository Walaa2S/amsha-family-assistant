const wait = ms => new Promise(r => setTimeout(r, ms));
// ثلاث محاولات عند انقطاع الشبكة. لا نعيد رسالة الخطأ الأصلية حتى لا يظهر الرابط
const post = async (url, opt) => { for (let i = 0; ; i++) { try { const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(10000) }); return await r.json(); } catch { if (i === 2) return { ok: false, description: 'network' }; await wait(1000 + i * 2000); } } };
class FamilyBotSend {
  constructor() {
    this.description = { displayName: 'Family Bot Send', name: 'familyBotSend', icon: 'fa:paper-plane', group: ['output'], version: 1,
      description: 'Calls a Telegram Bot API method from item JSON {method, body}', defaults: { name: 'Family Bot Send' }, inputs: ['main'], outputs: ['main'],
      credentials: [{ name: 'telegramApi', required: true }], properties: [] };
  }
  async execute() {
    const allowed = ['sendMessage', 'answerCallbackQuery', 'editMessageText', 'sendDocument', 'sendPhoto', 'sendChatAction'];
    const c = await this.getCredentials('telegramApi'); const out = [], errors = [];
    for (const { json } of this.getInputData()) {
      if (/^(row|table|gemini)/.test(json.method)) continue; // تذهب إلى الجداول
      if (!allowed.includes(json.method)) throw new Error('Method not allowed');
      let opt = { headers: { 'content-type': 'application/json' }, body: JSON.stringify(json.body) };
      if (json.method === 'sendDocument') { const f = new FormData(); f.append('chat_id', String(json.body.chat_id)); f.append('caption', json.body.caption); f.append('document', new Blob([json.body.content], { type: 'text/calendar' }), json.body.filename); opt = { body: f }; }
      const j = await post(`${c.baseUrl}/bot${c.accessToken}/${json.method}`, { method: 'POST', ...opt });
      if (!j.ok && !['answerCallbackQuery', 'sendChatAction'].includes(json.method) && !/not modified/.test(j.description)) errors.push(j.description);
      out.push({ json: { method: json.method, ok: j.ok, description: j.description } });
    }
    if (errors.length) throw new Error('Telegram: ' + errors.join(' | '));
    return [out];
  }
}
module.exports = { FamilyBotSend };
