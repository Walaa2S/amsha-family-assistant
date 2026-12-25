// يعمل كل يوم 10 مساءً (بتوقيت البحرين)، أو عند تشغيل الكمبيوتر إذا فاتت النسخة
const fs = require('fs'), path = require('path'), { backup, lastSlot } = require('./family-backup.js');
const CONF = path.join(__dirname, 'family-backup.json'), STATE = path.join(__dirname, 'family-backup-state.json'), OWNER = 111111111;
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
class FamilyBackup {
  constructor() {
    this.description = { displayName: 'Family Backup', name: 'familyBackup', icon: 'fa:cloud-upload-alt', group: ['trigger'], version: 1, description: 'Daily backup to the Google Drive folder', defaults: { name: 'Family Backup' }, inputs: [], outputs: ['main'], credentials: [{ name: 'telegramApi', required: true }], properties: [] };
  }
  async trigger() {
    const c = await this.getCredentials('telegramApi'); let busy = false, timer, failSince = 0;
    const run = async () => { if (busy) return; busy = true;
      try { const r = await backup(read(CONF).root, c); fs.writeFileSync(STATE, JSON.stringify({ last: Date.now(), day: r.day })); failSince = 0; this.emit([[{ json: r }]]); return true; }
      catch (e) { const s = read(STATE), now = Date.now(); failSince ||= now; const why = /[\u0600-\u06ff]/.test(e.message) ? e.message : 'خطأ في حفظ الملفات';
        // ننتظر 30 دقيقة قبل التنبيه لأن Drive قد يتأخر عند تشغيل الكمبيوتر، ومرة واحدة لكل يوم
        if (now - failSince > 30 * 6e4 && s.warned !== lastSlot(now)) { try { const j = await (await fetch(`${c.baseUrl}/bot${c.accessToken}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(10000), body: JSON.stringify({ chat_id: OWNER, text: `⚠️ لم تكتمل النسخة الاحتياطية اليوم.\n${why}\nسأحاول من جديد كل 10 دقائق.` }) })).json(); if (j.ok) fs.writeFileSync(STATE, JSON.stringify({ ...s, warned: lastSlot(now) })); } catch {} this.emit([[{ json: { ok: false, error: why } }]]); }
        return why; } finally { busy = false; } };
    if (this.getMode() !== 'manual') { const tick = () => { if ((read(STATE).last || 0) < lastSlot(Date.now())) run(); }; setTimeout(tick, 20000); timer = setInterval(tick, 10 * 6e4); }
    return { closeFunction: async () => clearInterval(timer), manualTriggerFunction: async () => { const r = await run(); if (r !== true) throw new Error(r || 'النسخ يعمل الآن'); } };
  }
}
module.exports = { FamilyBackup };
