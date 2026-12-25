// يستقبل رسائل Telegram بطريقة getUpdates (بدون رابط عام). لا يطبع الرمز السري أبداً.
class FamilyBotTrigger {
  constructor() {
    this.description = { displayName: 'Family Bot Trigger', name: 'familyBotTrigger', icon: 'fa:home', group: ['trigger'], version: 1,
      description: 'Receives Telegram messages by polling', defaults: { name: 'Family Bot Trigger' }, inputs: [], outputs: ['main'],
      credentials: [{ name: 'telegramApi', required: true }], properties: [] };
  }
  async trigger() {
    const c = await this.getCredentials('telegramApi');
    const url = `${c.baseUrl}/bot${c.accessToken}/getUpdates`;
    const abort = new AbortController();
    let stop = false, offset = 0, lastTick = 0;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // ننتظر انتهاء كل تنفيذ قبل التالي حتى لا تتضارب البيانات المحفوظة
    const send = async (json) => {
      const d = this.helpers.createDeferredPromise ? this.helpers.createDeferredPromise() : undefined;
      this.emit([[{ json }]], undefined, d);
      if (d) await Promise.race([d.promise.catch(() => {}), sleep(45000)]);
    };
    const loop = async () => {
      while (!stop) {
        try {
          if (Date.now() - lastTick > 28000) { lastTick = Date.now(); await send({ tick: true }); }
          const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: abort.signal,
            body: JSON.stringify({ offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }) });
          const j = await r.json();
          if (!j.ok) { await sleep(5000); continue; }
          for (const u of j.result) { if (stop) break; offset = u.update_id + 1; await send(u); }
        } catch (e) { if (!stop) await sleep(5000); }
      }
    };
    if (this.getMode() !== 'manual') loop();
    return { closeFunction: async () => { stop = true; abort.abort(); }, manualTriggerFunction: async () => { this.emit([[{ json: { tick: true } }]]); } };
  }
}
module.exports = { FamilyBotTrigger };
