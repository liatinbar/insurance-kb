// Builds the Niva Insurance demo (index.html) from a copy of the knowledge-base
// interface: same app code, new brand, demo content only, no back end.
//   node tools/build.cjs <path to the knowledge-base index.html>
// Nothing from the source content is kept: every item, topic, origin link and
// migration is replaced or emptied, and the build fails if any is left.

const fs = require('fs');
const path = require('path');
const { BRAND, TOPICS, WORLDS, items } = require('./content.cjs');

const srcPath = process.argv[2];
if (!srcPath) { console.error('usage: node tools/build.cjs <source index.html>'); process.exit(1); }
let s = fs.readFileSync(srcPath, 'utf8').replace(/\r\n/g, '\n');

function sub(re, to, label) {
  const before = s;
  s = s.replace(re, to);
  if (s === before) throw new Error('no match: ' + label);
}
// Replaces from the line that starts with `start` up to the first line that is exactly `end`.
function block(start, end, to, label) {
  const i = s.indexOf(start);
  if (i < 0) throw new Error('no block: ' + label);
  const j = s.indexOf(end, i);
  if (j < 0) throw new Error('no block end: ' + label);
  s = s.slice(0, i) + to + s.slice(j + end.length);
}
const js = (v) => JSON.stringify(v);

// ── Brand ───────────────────────────────────────────────────────────────
sub('<title>wecom | כניסה</title>', `<title>${BRAND} | מאגר ידע</title>`, 'title');
sub(/--red:#FF3D00;--red-d:#CC3000;--red-l:#FFEDE6;--red-m:#FFB596;/, '--red:#C42A5E;--red-d:#9E1F4A;--red-l:#FCE9F0;--red-m:#F2A7C1;', 'brand colours');
s = s.replace(/rgba\(255,\s*61,\s*0,/g, 'rgba(196,42,94,').replace(/#E63700/gi, '#AD2452').replace(/#FF3D00/gi, '#C42A5E').replace(/#CC3000/gi, '#9E1F4A');
s = s.replace(/#FFEDE6/gi, '#FCE9F0').replace(/#FFB596/gi, '#F2A7C1');

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="140" viewBox="0 0 300 140"><path d="M240 18c14 9 30 13 44 13v34c0 30-19 48-44 58-25-10-44-28-44-58V31c14 0 30-4 44-13z" fill="#C42A5E"/><path d="M222 70l13 13 25-27" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><text x="180" y="86" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="64" fill="#1F2E3B">ניבה</text><text x="180" y="122" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-size="27" fill="#6B7280">ביטוח</text></svg>`;
const logoSrc = 'data:image/svg+xml;base64,' + Buffer.from(logo).toString('base64');
s = s.replace(/<img src="data:image\/png;base64,[^"]+"/g, () => `<img src="${logoSrc}" alt="${BRAND}"`);

s = s.replace(/'wecom_kb_/g, "'niva_kb_").replace(/"wecom_kb_/g, '"niva_kb_');
sub('גישה לצוות wecom בלבד', 'גרסת הדגמה · חברה בדויה ותוכן לדוגמה', 'gate foot');
sub('(כלים ← wecom מאגר ידע)', '(כלים ← מאגר ידע)', 'import note');
sub("'שחר להשלים'", "'להשלמה'", 'track state');
sub('חיפוש בכל הידע: שם, תוכן, תגית (#eSIM)…', 'חיפוש בכל הידע: שם, תוכן, תגית (#רכב)…', 'search placeholder');

// Login screen: the page behind it must not scroll (swipes in the portfolio phone frame got stuck).
sub('body.gate-open{overflow:hidden}', 'body.gate-open{overflow:hidden}body.gate-open>:not(#nb-gate){display:none!important}', 'gate scroll');
// Demo gate: no password (the role picker stays).
sub(/function nbIsUnlocked\(\)\{[^\n]*\}/, 'function nbIsUnlocked(){ return true; }', 'password');

// ── Content ─────────────────────────────────────────────────────────────
s = s.replace(/^window\.dynamicDocs\['[^']+'\] = \{[^\n]*\};\n/gm, '');
const dataLines = items.map((d) => `window.dynamicDocs['${d.id}'] = ${js(d)};`).join('\n') + '\n';
{
  // Items go where the built-in items used to be: right after the top-level dynamicDocs object is created.
  const m = /^window\.dynamicDocs = window\.dynamicDocs \|\| \{\};\n/m.exec(s);
  if (!m) throw new Error('no dynamicDocs init');
  s = s.slice(0, m.index + m[0].length) + dataLines + s.slice(m.index + m[0].length);
}

// "New item" wizard: suggested steps for insurance service.
const opt = (a) => a.map(([text, hint]) => hint ? `{text:${js(text)},hint:${js(hint)}}` : `{text:${js(text)}}`).join(',\n    ');
block('var NB_STAGES = [', '\n];', `var NB_STAGES = [
  {id:'s1',num:'1',req:true,title:'זיהוי ותיאור פריט הידע',sub:'שם, נושא, סוג, עולם תוכן, תגיות, אחראי',type:'fields'},
  {id:'s2',num:'2',req:true,title:'שאלות בירור ראשוניות',sub:'מה קרה, מתי, מי מעורב',options:[
    ${opt([['מה בדיוק קרה?', '→ מכווין למסלול הנכון'], ['מתי זה קרה?', '→ תוקף הפוליסה ומועדי הגשה'], ['יש צד נוסף מעורב?', '→ צד ג׳ או נזק עצמי'], ['יש נפגעים או סכנה מיידית?', '→ חירום לפני הכול'], ['כבר דיווחת בערוץ אחר?', '→ מניעת תביעה כפולה']])}
  ],ph:'לדוגמה: האם הוגשה תלונה במשטרה?'},
  {id:'s3',num:'3',req:true,title:'בדיקות במערכת',sub:'פוליסה, כיסויים, תביעות קודמות – ללא המבוטח',options:[
    ${opt([['הפוליסה בתוקף לתאריך האירוע', 'פוליסות ← סטטוס'], ['הכיסוי הרלוונטי כלול', 'כיסויים והרחבות'], ['תביעות פתוחות על אותו אירוע', 'אם יש → להמשיך את הקיימת'], ['פיגור בתשלום', 'אם יש → R-52']])}
  ],ph:'לדוגמה: בדיקת נהג נקוב'},
  {id:'s4',num:'4',req:false,title:'פעולות עם המבוטח',sub:'מסמכים, תמונות, הנחיות',options:[
    ${opt([['איסוף פרטי האירוע'], ['בקשת תמונות ומסמכים'], ['הנחיה לצמצום הנזק'], ['שליחת קישור להעלאת מסמכים']])}
  ],ph:'לדוגמה: בקשת אישור משטרה'},
  {id:'s5',num:'5',req:false,title:'פעולות מערכת מצד הנציג',sub:'פתיחת תביעה, הזמנת שירות, תיעוד',options:[
    ${opt([['פתיחת תביעה'], ['הזמנת גרר / שרברב'], ['הקצאת שמאי'], ['שליחת אישור ביטוח'], ['פתיחת בקשת החזר']])}
  ],ph:'לדוגמה: עדכון פרטי בנק להחזר'},
  {id:'s6',num:'6',req:false,title:'בדיקת השלמה',sub:'אימות לפני סגירה',options:[
    ${opt([['המבוטח קיבל מספר תביעה'], ['כל המסמכים התקבלו'], ['המבוטח יודע מה השלב הבא ומתי'], ['נשלח סיכום במייל']])}
  ],ph:'לדוגמה: שיחת מעקב אחרי ביקור שמאי'},
  {id:'s7',num:'7',req:false,title:'הפניה / הסלמה',sub:'מתי ולמי',options:[
    ${opt([['ראש צוות תביעות – חריגה או מחלוקת'], ['חיתום רפואי – אישור דחוף'], ['מוקד 24/7 – חירום בחו״ל'], ['יחידת ליווי משפחות – פטירה'], ['צוות שימור – בקשת ביטול']])}
  ],ph:'לדוגמה: העברה לוועדת חריגים'},
  {id:'s8',num:'8',req:false,title:'שלב שירותי – סגירה',sub:'בירור נוסף, הצעות, תיעוד',options:[
    ${opt([['בדיקת התאמת כיסויים'], ['שאלת שביעות רצון'], ['תיאום שיחת מעקב'], ['תיעוד כל הפעולות שבוצעו']])}
  ],ph:'לדוגמה: הצעת הרחבה מתאימה'}
];`, 'wizard stages');
sub(/var NB_SEARCH_SYNONYMS=\[[\s\S]*?\n\];/, `var NB_SEARCH_SYNONYMS=[\n  ['תאונה','תאונת דרכים','התנגשות'],\n  ['ביטול','לבטל','הפסקת ביטוח'],\n  ['החזר','זיכוי','החזר כספי']\n];`, 'search synonyms');
s = s.replace(/WECOM_KB/g, 'NIVA_KB');
sub('styled after shop.we-com.co.il', 'styled after the brand site', 'gate comment');
s = s.replace(/sharepoint\\\.com/g, 'docs\\.invalid')
  .split(' alt="wecom"').join('')
  .split('SharePoint link').join('document link')
  .split('"לאיסים" finds "eSIM"').join('"לתביעה" finds "תביעה"');

block('var TOPICS=[', '\n];', 'var TOPICS=' + js(TOPICS.map(({ slug, ...t }) => t)) + ';', 'topics');
sub(/var NB_DEFAULT_WORLDS=\[[^\n]*\];/, 'var NB_DEFAULT_WORLDS=' + js(WORLDS) + ';', 'worlds');
block('var NB_SEED_META={', '\n};', 'var NB_SEED_META={};', 'seed meta');
s = s.replace(/^NB_SEED_META\.[a-z0-9_]+=\{[^\n]*\};\n/gm, '');
sub(/var NB_SEED_VERSION = \d+;[^\n]*/, 'var NB_SEED_VERSION = 1; // Niva demo content', 'seed version');
// Editor panel: each item's origin document (a name only; the demo has no files).
const docInfo = {};
items.forEach((d) => {
  docInfo[d.topic.split(' · ')[0]] = { origin: { name: d.originName, url: '' }, missing: d.status === 'published' ? [] : ['⚠ המסמך עדיין בכתיבה אצל הכותב.'] };
});
sub(/var NB_DOC_INFO = \{[^\n]*\};/, 'var NB_DOC_INFO = ' + js(docInfo) + ';', 'doc info');
sub("var link=function(l){ return '<a href=\"'+nbEsc(l.url)+'\" target=\"_blank\" rel=\"noopener\">'+nbEsc(l.name)+'</a>'; };",
  "var link=function(l){ return l.url?'<a href=\"'+nbEsc(l.url)+'\" target=\"_blank\" rel=\"noopener\">'+nbEsc(l.name)+'</a>':nbEsc(l.name); };", 'doc link');
sub('לא נמצא בתיקיית "מסמכי DOCx מוכנים לפרסום"', 'לא נמצא בתיקיית המקור', 'origin folder');
sub(/var NB_SEED_RETIRED=\{[^\n]*\};/, 'var NB_SEED_RETIRED={};', 'retired');
block('var NB_SEED_PUBLICATION_MIGRATIONS={', '\n};', 'var NB_SEED_PUBLICATION_MIGRATIONS={};', 'pub migrations');
block('var NB_SEED_STATUS_MIGRATIONS={', '\n};', 'var NB_SEED_STATUS_MIGRATIONS={};', 'status migrations');
sub(/var NB_SEED_SINGLE_COPY=\[[^\n]*\];/, 'var NB_SEED_SINGLE_COPY=[];', 'single copy');
// A bare list of retired source ids (a statement on its own line).
s = s.replace(/^\["view-churn-doc",[^\n]*\n/m, '');
s = s.replace(/^\/\/ 10\.11\.2026: items with no read-only origin[^\n]*\n/m, '');
s = s.replace(/^\/\/ 85: origins still in a draft folder[^\n]*\n/m, '');

// Shared links: item and topic slugs.
const itemSlugs = {};
items.forEach((d) => { itemSlugs[d.topic.split(' · ')[0]] = d.topic.split(' · ')[1].replace(/[^֐-׿A-Za-z0-9 ]/g, '').trim() ? d.id.replace('ikb_', '') : d.id; });
block('var NB_ITEM_SLUGS={', '\n};', 'var NB_ITEM_SLUGS=' + js(itemSlugs) + ';', 'item slugs');
const topicSlugs = {};
TOPICS.forEach((t) => { topicSlugs[t.id] = t.slug; });
block('var NB_TOPIC_SLUGS={', '\n};', 'var NB_TOPIC_SLUGS=' + js(topicSlugs) + ';', 'topic slugs');

// ── Categories: same keys, insurance labels and icons ───────────────────
const hero = (d) => `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon" class="nb-cat-ic"><path stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
const ICONS = {
  sim: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="nb-cat-ic"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
  data: hero('m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25'),
  signal: hero('M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z'),
  calls: hero('M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z'),
  sms: hero('M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0'),
  tech: hero('M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0 1 18 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3 1.5 1.5 3-3.75')
};
{
  const m = /^var NB_CAT_ICONS=(\{[^\n]*\});$/m.exec(s);
  if (!m) throw new Error('no cat icons');
  const o = JSON.parse(m[1]);
  Object.assign(o, ICONS);
  s = s.replace(m[0], 'var NB_CAT_ICONS=' + js(o) + ';');
}
const LABEL = { hq: 'מטה', sim: 'רכב', data: 'דירה', signal: 'בריאות', calls: 'חיים', sms: 'עסקים', intl: 'חו"ל', tech: 'תביעות', tech2: 'תביעות', billing: 'תשלומים', plans: 'פוליסות', ops: 'שיחה' };
sub(/^var CAT=\{[^\n]*\};$/m, 'var CAT={' + Object.entries(LABEL).map(([k, v]) => `${k}:NB_CAT_ICONS.${k === 'tech2' ? 'tech' : k}+' ${v}'`).join(',') + '};', 'CAT');
sub(/\[\['sim',SIM_ICON\+' SIM\/eSIM'\],[^\n]*?\['hq',CAT\.hq\]\]/, "[['sim',CAT.sim],['data',CAT.data],['signal',CAT.signal],['calls',CAT.calls],['intl',CAT.intl],['tech',CAT.tech],['billing',CAT.billing],['plans',CAT.plans],['ops',CAT.ops],['hq',CAT.hq]]", 'category picker');

// O items: sections per service channel instead of per phone model.
sub(/var NB_DEVICE_RE=\/\(/, 'var NB_DEVICE_RE=/(אפליקציית ניבה|אזור אישי באתר|מערכת crm|', 'channel regex');
sub("var NB_DEVICE_EN=[\n", "var NB_DEVICE_EN=[\n  ['אפליקציית ניבה','Niva app'],['אזור אישי באתר','Website'],['מערכת CRM','CRM'],\n", 'channel names');

// ── UI texts that used telecom examples ─────────────────────────────────
for (const [from, to] of [
  ['placeholder="לדוגמה: הפעלת eSIM – קוד QR"', 'placeholder="לדוגמה: דיווח על תאונת דרכים"'],
  ['לדוגמה: eSIM, QR, הפעלה', 'לדוגמה: רכב, תאונה, צד ג׳'],
  ['בחרו מכשיר כדי להציג את הוראות התפעול שלו. כל המכשירים מוצגים ב"תצוגה מלאה".', 'בחרו ערוץ כדי להציג את הוראות התפעול שלו. כל הערוצים מוצגים ב"תצוגה מלאה".'],
  ['aria-label="בחירת מכשיר"', 'aria-label="בחירת ערוץ"'],
  ['<div class="av-picker-title">בחירת מכשיר</div>', '<div class="av-picker-title">בחירת ערוץ</div>'],
  ['↑ חזרה לבחירת מכשיר', '↑ חזרה לבחירת ערוץ'],
  ['>המכשיר שנבחר<', '>הערוץ שנבחר<'],
  ['למשל לפי יצרן מכשיר או לפי מערכת.', 'למשל לפי ערוץ: אפליקציה, אתר או מערכת.'],
  ['השאלה — לדוגמה: האם מופיע במכשיר שם של רשת?', 'השאלה — לדוגמה: האם יש צד נוסף מעורב?'],
  ["'שם השלב — לדוגמה: אין גלישה'", "'שם השלב — לדוגמה: סוג האירוע'"],
  ['ההרשאות האמיתיות, עם שם משתמש וסיסמה, מנוהלות באתר ה-WordPress.', 'בגרסה המלאה העובדים נכנסים עם חשבון Microsoft, וההרשאות נקבעות לפי התפקיד.'],
  ['data-cat="sim" onclick="filterLibrary(\'sim\',this)">SIM/eSIM<', 'data-cat="sim" onclick="filterLibrary(\'sim\',this)">רכב<'],
  ['data-cat="data" onclick="filterLibrary(\'data\',this)">גלישה<', 'data-cat="data" onclick="filterLibrary(\'data\',this)">דירה<'],
  ['data-cat="signal" onclick="filterLibrary(\'signal\',this)">קליטה<', 'data-cat="signal" onclick="filterLibrary(\'signal\',this)">בריאות<'],
  ['data-cat="calls" onclick="filterLibrary(\'calls\',this)">שיחות<', 'data-cat="calls" onclick="filterLibrary(\'calls\',this)">חיים<'],
  ['data-cat="sms" onclick="filterLibrary(\'sms\',this)">SMS<', 'data-cat="tech" onclick="filterLibrary(\'tech\',this)">תביעות<'],
  ['data-cat="billing" onclick="filterLibrary(\'billing\',this)">חיובים<', 'data-cat="billing" onclick="filterLibrary(\'billing\',this)">תשלומים<'],
  ['data-cat="plans" onclick="filterLibrary(\'plans\',this)">מסלולים<', 'data-cat="plans" onclick="filterLibrary(\'plans\',this)">פוליסות<']
]) {
  if (!s.includes(from)) throw new Error('no UI text: ' + from);
  s = s.split(from).join(to);
}
s = s.replace(/\["עם יותר מ־SIM[^\n]*\n/, '').replace(/^\s*\['עם יותר מ־SIM[^\n]*\n/m, '');

// Code comments that quoted telecom examples.
s = s.replace(/^([ \t]*\/\/[^\n]*)$/gm, (l) => l.replace(/e?SIM/g, 'פוליסה'));

// ── Hand-written source articles: emptied ───────────────────────────────
for (const v of ['browsing', 'churn']) {
  const open = `<div id="view-${v}" class="view">`;
  const i = s.indexOf(open);
  if (i < 0) throw new Error('no view ' + v);
  // The view ends where the next top-level view starts.
  const end = s.indexOf('<div id="view-', i + open.length);
  if (end < 0) throw new Error('no view after ' + v);
  s = s.slice(0, i) + open + '</div>\n\n' + s.slice(end);
}

// ── Guard: nothing from the source content may remain ───────────────────
const leaks = ['wecom', 'וויקום', 'we-com', 'sharepoint', 'marathon', 'שחר', 'אוריה', 'גלסיקס', 'eSIM', 'הום סנטר'];
const realLeaks = leaks.filter((w) => s.toLowerCase().includes(w.toLowerCase()));
if (realLeaks.length) {
  for (const w of realLeaks) {
    const i = s.toLowerCase().indexOf(w.toLowerCase());
    console.error('LEFT:', w, '→', JSON.stringify(s.slice(Math.max(0, i - 80), i + 60)));
  }
  process.exit(1);
}
fs.writeFileSync(path.join(__dirname, '..', 'index.html'), s);
console.log(`index.html: ${items.length} items, ${TOPICS.length} topics, ${(Buffer.byteLength(s) / 1024).toFixed(0)} KB`);
