// نسخة احتياطية يومية: بيانات عمشة وصورها وملفات تشغيلها إلى مجلد Google Drive. لا يكتب أي رمز سري
const fs = require('fs'), fp = fs.promises, path = require('path'), os = require('os'), zlib = require('zlib'), crypto = require('crypto');
const TZ = 3 * 36e5, DAY = 864e5, HOUR = 22, KEEP = 30, BOT = 'FamilyBot0000001', N8N = path.join(os.homedir(), '.n8n');
const CARS = ['C10', 'B200', 'TESLA', 'BUS', 'FORD'], CP = { reg: 'الملكية', ins: 'التأمين', inv: 'الفواتير' }, CK = { reg: 'التسجيل', ins: 'التأمين', oil: 'تغيير الزيت', batt: 'البطارية', tyre: 'الإطارات', fix: 'صيانة أو تصليح' };
const ST = { ok: 'متوفرة في البيت', use: 'ليست في البيت', gar: 'في الكراج', bad: 'لا تعمل' }, WK = { good: 'بضمير', meh: 'حي الله' };
const dayOf = t => Math.floor((t + TZ) / DAY), iso = d => d === null || d === undefined ? '' : new Date(d * DAY).toISOString().slice(0, 10), at = t => t ? new Date(t + TZ).toISOString().slice(0, 16).replace('T', ' ') : '';
const lastSlot = now => { const s = dayOf(now) * DAY - TZ + HOUR * 36e5; return s <= now ? s : s - DAY; }; // آخر الساعة 10 مساءً
const safe = s => String(s).replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[. ]+$/, '') || 'بدون اسم';
const SECRET = /\d{8,12}:[A-Za-z0-9_-]{30,}|AIza[A-Za-z0-9_-]{30,}|AQ\.[A-Za-z0-9_-]{30,}/;

function sheets(db) { const car = i => CARS[i] || '', wl = i => (db.wash || []).filter(w => w.car === i).sort((a, b) => b.t - a.t)[0];
  return [
    ['نواقص البيت', ['الغرض', 'الحالة', 'بواسطة', 'التاريخ'], [...db.shop.map(x => [x.n, 'ناقص', '', '']), ...(db.gone || []).map(x => [x.n, x.k === 'buy' ? 'تم شراؤه' : 'لا نريده', x.by, at(x.t)])]],
    ['الأسعار', ['المنتج', 'السعر (د.ب)', 'المحل', 'التاريخ'], Object.values(db.prices).flatMap(p => p.h.map(h => [p.n, h.p, h.s, at(h.t)]))],
    ['السيارات', ['السيارة', 'الحالة', 'بواسطة', 'منذ', 'انتهاء التسجيل', 'انتهاء التأمين', 'آخر تغيير زيت', 'الزيت القادم', 'العداد', 'تركيب البطارية', 'ضمان البطارية', 'تركيب الإطارات', 'ضمان الإطارات', 'آخر غسيل', 'نوع الغسيل'], db.cars.map((c, i) => { const t = c.it || {}, s = c.st || { s: 'ok' }, w = wl(i); return [car(i), ST[s.s], s.s === 'ok' ? '' : s.by, s.s === 'ok' ? '' : s.d ? iso(dayOf(s.t)) : at(s.t), iso(t.reg?.end), iso(t.ins?.end), iso(t.oil?.from), iso(t.oil?.end), t.oil?.km ?? '', iso(t.batt?.from), iso(t.batt?.end), iso(t.tyre?.from), iso(t.tyre?.end), w ? iso(dayOf(w.t)) : '', w ? WK[w.k] : '']; })],
    ['الغسيل', ['السيارة', 'النوع', 'بواسطة', 'التاريخ'], [...(db.wash || [])].sort((a, b) => b.t - a.t).map(x => [car(x.car), WK[x.k], x.by, iso(dayOf(x.t))])],
    ['صيانة ومصاريف', ['السيارة', 'العمل', 'التفاصيل', 'التاريخ', 'التكلفة (د.ب)', 'العداد'], (db.clog || []).map(x => [car(x.car), CK[x.k] || x.k, x.n || '', iso(x.d), x.c ?? '', x.km ?? ''])],
    ['الضمانات', ['الجهاز', 'المحل', 'تاريخ الشراء', 'نهاية الضمان', 'عدد الصور', 'مجلد الصور'], db.warr.map(w => [w.n, w.s, iso(w.from), iso(w.end), w.phs.length, w.phs.length ? `الصور/الضمانات/${safe(w.n)} (${w.id})` : ''])],
    ['المنبهات والتذكيرات', ['الاسم', 'النوع', 'الوقت', 'التكرار'], db.alarms.map(a => [a.n, a.wake ? 'إيقاظ' : 'تذكير', at(a.base), a.daily ? 'يومي' : 'مرة واحدة'])],
    ['المواعيد', ['الموعد', 'الوقت'], db.events.map(e => [e.n, e.allDay ? iso(dayOf(e.at)) : at(e.at)])],
    ['مهام البيت', ['المهمة'], db.chores.map(x => [x.n])],
    ['النقاط', ['الاسم', 'النقاط'], Object.values(db.points).map(x => [x.n, x.p])]]; }

function zip(files) { const parts = [], cen = []; let off = 0;
  for (const [name, data] of files) { const n = Buffer.from(name), raw = Buffer.from(data), z = zlib.deflateRawSync(raw), h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(zlib.crc32(raw), 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(20, 4); h.copy(e, 6, 4, 30); e.writeUInt32LE(off, 42); parts.push(h, n, z); cen.push(e, n); off += 30 + n.length + z.length; }
  const cd = Buffer.concat(cen), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16); return Buffer.concat([...parts, cd, end]); }
function xlsx(tabs) { const x = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const NS = 'http://schemas.openxmlformats.org/', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', REL = NS + 'officeDocument/2006/relationships', PKG = NS + 'package/2006/relationships', M = NS + 'spreadsheetml/2006/main', CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const col = i => String.fromCharCode(65 + i), cell = (v, r, i, s) => typeof v === 'number' ? `<c r="${col(i)}${r}" s="${s}"><v>${v}</v></c>` : `<c r="${col(i)}${r}" s="${s}" t="inlineStr"><is><t>${x(v)}</t></is></c>`, row = (a, r, s) => `<row r="${r}">${a.map((v, i) => cell(v ?? '', r, i, s)).join('')}</row>`;
  const sh = ([, head, rows]) => `${HEAD}<worksheet xmlns="${M}"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${head.map((h, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(45, Math.max(h.length, ...rows.slice(0, 500).map(r => String(r[i] ?? '').length)) + 5)}" customWidth="1"/>`).join('')}</cols><sheetData>${row(head, 1, 1)}${rows.map((r, i) => row(r, i + 2, 0)).join('')}</sheetData></worksheet>`;
  return zip([['[Content_Types].xml', `${HEAD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/>${tabs.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${CT}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${HEAD}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${HEAD}<workbook xmlns="${M}" xmlns:r="${REL}"><sheets>${tabs.map((t, i) => `<sheet name="${x(t[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${HEAD}<Relationships xmlns="${PKG}">${tabs.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${HEAD}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="12"/><name val="Arial"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F4E78"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" xfId="0"/></cellXfs></styleSheet>`],
    ...tabs.map((t, i) => [`xl/worksheets/sheet${i + 1}.xml`, sh(t)])]); }

const readBot = () => { const { DatabaseSync } = require('node:sqlite'), d = new DatabaseSync(process.env.FAMILY_DB || path.join(N8N, 'database.sqlite'), { readOnly: true });
  try { const all = d.prepare("select id,name,nodes,connections,settings,staticData from workflow_entity where id like 'Family%' and id<>'FamilyLookup0001'").all(); const w = all.find(x => x.id === BOT); if (!w?.staticData) throw new Error('لا توجد بيانات البوت');
    const g = JSON.parse(w.staticData), db = JSON.parse(g.global.db); for (const k of ['hist', 'aip', 'mg']) delete db[k]; g.global.db = JSON.stringify(db);
    return { db, flows: all.map(x => ({ id: x.id, name: x.name, active: false, nodes: JSON.parse(x.nodes), connections: JSON.parse(x.connections), settings: JSON.parse(x.settings || '{}'), ...(x.id === BOT ? { staticData: g } : {}) })) }; } finally { d.close(); } };
const put = async (f, data) => { const b = Buffer.from(data); await fp.mkdir(path.dirname(f), { recursive: true }); await fp.writeFile(f, b); if ((await fp.stat(f)).size !== b.length) throw new Error('لم يكتمل حفظ ملف'); };
const text = s => { if (SECRET.test(s)) throw new Error('توقف النسخ: وُجد رمز سري داخل الملفات'); return s; };
async function photo(dir, ph, c) { const id = crypto.createHash('sha1').update(ph).digest('hex').slice(0, 10); let names = []; try { names = await fp.readdir(dir); } catch {} if (names.some(n => n.includes(id))) return 0;
  const get = (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(20000) });
  const j = await (await get(`${c.baseUrl}/bot${c.accessToken}/getFile`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file_id: ph }) })).json(); if (!j.ok) throw new Error('getFile');
  const r = await get(`${c.baseUrl}/file/bot${c.accessToken}/${j.result.file_path}`); if (!r.ok) throw new Error('download'); const b = Buffer.from(await r.arrayBuffer()); if (b.length < 4 || (r.headers.get('content-length') && +r.headers.get('content-length') !== b.length)) throw new Error('short');
  await put(path.join(dir, `صورة ${names.filter(n => n.startsWith('صورة ')).length + 1} - ${id}.jpg`), b); return 1; }

// root مجلد Drive نفسه، ويجب أن يكون موجوداً حتى لا نحفظ في مكان خطأ
async function backup(root, c, now = Date.now()) {
  if (!root || !(await fp.stat(root).catch(() => null))?.isDirectory()) throw new Error('مجلد Google Drive غير موجود. افتح برنامج Google Drive وتأكد أنك مسجّل الدخول');
  const R = path.join(root, 'نسخة عمشة الاحتياطية'), { db, flows } = readBot(), today = iso(dayOf(now)), book = xlsx(sheets(db)), data = text(JSON.stringify(db, null, 1)), D = path.join(R, 'نسخ يومية', today), B = path.join(R, 'ملفات البوت');
  await put(path.join(R, 'اقرأني أولاً.txt'), '\ufeff' + (await fp.readFile(path.join(__dirname, 'family-readme.txt'), 'utf8')));
  await put(path.join(R, 'بيانات البيت.xlsx'), book); await put(path.join(D, 'بيانات البيت.xlsx'), book); await put(path.join(D, 'بيانات عمشة.json'), data);
  for (const f of flows) { const t = text(JSON.stringify([f], null, 1)); await put(path.join(B, `${f.id}.json`), t); if (f.id === BOT) await put(path.join(D, `${f.id}.json`), t); }
  for (const f of await fp.readdir(__dirname)) if (/^[\w.-]+\.(js|txt)$/.test(f)) await put(path.join(B, 'custom', f), text(await fp.readFile(path.join(__dirname, f), 'utf8')));
  const jobs = [...db.warr.flatMap(w => w.phs.map(p => [['الضمانات', `${safe(w.n)} (${w.id})`], p])), ...db.cars.flatMap((x, i) => Object.entries(x.ph || {}).flatMap(([k, a]) => a.map(p => [['السيارات', CARS[i], CP[k] || 'أخرى'], p]))), ...(db.pph || []).flatMap(x => x.f.map(p => [['غير مصنّفة'], p]))];
  let fresh = 0, bad = 0; for (const [d, p] of jobs) try { fresh += await photo(path.join(R, 'الصور', ...d), p, c); } catch { bad++; }
  if (bad) throw new Error(`حُفظت البيانات، لكن تعذّر حفظ ${bad} من ${jobs.length} صورة`);
  // الحذف: مجلدات الأيام فقط، الأقدم من 30 يوماً، مع إبقاء أول نسخة من كل شهر
  const all = (await fp.readdir(path.join(R, 'نسخ يومية'))).filter(n => /^\d{4}-\d\d-\d\d$/.test(n)).sort(), first = new Set(all.filter((n, i) => !i || all[i - 1].slice(0, 7) !== n.slice(0, 7))), old = all.filter(n => n < iso(dayOf(now) - KEEP + 1) && !first.has(n));
  for (const n of old) await fp.rm(path.join(R, 'نسخ يومية', n), { recursive: true });
  return { ok: true, day: today, folder: R, photos: jobs.length, newPhotos: fresh, removedOldDays: old.length }; }
module.exports = { backup, lastSlot, sheets, xlsx, safe, SECRET };
