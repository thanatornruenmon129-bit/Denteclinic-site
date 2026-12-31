// Task 11 (P1-A19), section D: the Thai sheet for the clinic: page 1 = the ten questions, then the texts, one box per block.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERVICE_LISTS, SERVICE_TEXTS, loadContent } from '../content.mjs';
import { POSITIONS, QUESTIONS, reviewBlocks, thaiSheetHtml } from '../th-review.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FILE = join(ROOT, 'for-claude/review-sheets/th-review.html');
const content = () => loadContent(join(ROOT, 'content')).content;
const text = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const thai = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(thai) : v && typeof v === 'object' ? ('th' in v ? thai(v.th) : Object.values(v).flatMap(thai)) : []);

// The names of steps and buttons, how to handle a game, and single words that pop up: no statement about teeth.
const GAME_LABELS = ['kind', 'words', 'start', 'steps', 'canvas', 'tube', 'paste_label', 'paste_goal', 'paste_live', 'ready', 'clean_label', 'side_live', 'side_goals', 'clean', 'in_row', 'other_side', 'pop', 'force', 'best',
  'chosen_label', 'unit', 'goal', 'goal_short', 'round_live', 'keys_live', 'whiten', 'whitening', 'right', 'wrong', 'right_goal', 'wrong_goal', 'next', 'result', 'mark', 'same', 'whiter', 'tooth_live', 'natural', 'crown', 'denture', 'marked',
  'done_label', 'age', 'card_tip', 'child_live', 'little', 'little_live', 'much', 'compare', 'rice', 'pea', 'rice_short'];
// word for word from the brief
const ASKED = [
  'เก็บข้อมูลนัดหมายและแชตของคนไข้ไว้นานเท่าไร',
  'ส่งข้อมูลคนไข้ให้ใครบ้าง เช่น แล็บทำฟัน หรือสำนักงานประกันสังคม',
  '"ไม่ต้องสำรองจ่าย" ใช้ได้กับขูดหินปูน อุดฟัน ถอนฟัน ผ่าฟันคุด และฟันปลอม ทุกอย่างหรือไม่',
  '"ฟันยาง" ในรายการบริการ หมายถึงฟันปลอมฐานนิ่ม หรือฟันยางกันกระแทกตอนเล่นกีฬา',
  'ให้ใช้รูปมุมเด็กเล่น และรูปเคาน์เตอร์ บนเว็บได้หรือไม่',
  'ทันตแพทย์ทั้ง 7 ท่านยินยอมให้ใส่ชื่อ เลขที่ใบอนุญาต วุฒิ และรูปหรือไม่',
  'รีวิวทั้ง 6 อันในหน้าตัวอย่าง ใช้ได้หรือไม่',
  'วันที่ตรวจเนื้อหาคำถามที่พบบ่อย',
  'ทันตแพทย์ท่านใดเป็นผู้ตรวจบทความ 3 เรื่อง',
  'คนไข้จัดฟันเลือกสียางเองได้หรือไม่ (หน้าจัดฟันมีฟันการ์ตูนให้กดเปลี่ยนสียาง ถ้าเลือกไม่ได้ เราจะปิดส่วนนี้)',
];

test('page 1: the ten questions of the brief, word for word and in order, each with room to write', () => {
  assert.deepEqual(QUESTIONS, ASKED);
  const html = thaiSheetHtml(content());
  const first = /<ol class="questions">([\s\S]*?)<\/ol>/.exec(html)[1];
  const items = [...first.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.deepEqual(items.map((i) => norm(text(i))), ASKED);
  for (const i of items) assert.match(i, /<div class="write"><\/div>\s*$/);
  assert.ok(html.indexOf('</ol>') < html.indexOf('class="block"'), 'the questions come first');
});

test('the questions still fit the data: seven dentists, six reviews, three articles', () => {
  const c = content();
  assert.deepEqual([c.dentists.length, c.reviews.length, c.articles.length], [7, 6, 3]);
});

test('blocks: one per service, in the order of the site, then the about page, the three articles, each with its game, and the privacy text', () => {
  const c = content();
  assert.deepEqual(reviewBlocks(c).map((b) => b.path), [...c.services.map((s) => `/services/${s.id}/`), '/about/', ...c.articles.flatMap((a) => [`/articles/${a.id}/`, `/articles/${a.id}/`]), '/privacy/']);
});

test('complete: every Thai text of the services, the about page, the articles and the privacy page is in its block', () => {
  const c = content(), html = thaiSheetHtml(c);
  const blocks = {};
  for (const b of html.split('<section class="block').slice(1)) { const path = /<small[^>]*>([^<]+)/.exec(b)[1]; blocks[path] = (blocks[path] ?? '') + text(b); }   // an article and its game
  const has = (path, texts) => { for (const t of texts) assert.ok(blocks[path].includes(norm(t)), `${path}: ${t}`); };
  for (const s of c.services) has(`/services/${s.id}/`, [s.name.th, ...[...SERVICE_TEXTS, ...SERVICE_LISTS].flatMap((f) => thai(s[f]))]);
  const { home_link, dentists_link, dentists_title, keep_together, ...about } = c.about;     // two buttons, a counted title, layout
  has('/about/', thai({ ...about, approved: null }));
  for (const a of c.articles) has(`/articles/${a.id}/`, [...thai([a.title, a.lead, a.sections]), ...a.sources.map((s) => s.name)]);
  has('/privacy/', thai([c.privacy.title, c.privacy.lead, c.privacy.sections]));
});

// P2-A4: what a game says about teeth, the positions of the brush and the amounts are read by a dentist, and stand out as new.
test('games: one block each, marked as new, with every sentence of the game and the table of positions', () => {
  const c = content(), games = reviewBlocks(c).filter((b) => b.title.startsWith('ใหม่ '));
  assert.equal(games.length, 3);
  c.articles.forEach((a, i) => {
    const all = norm(JSON.stringify(games[i].parts.flatMap((p) => [p.text ?? [], p.list ?? []]).flat(3)));
    for (const [name, value] of Object.entries({ ...a.game, ...a.game.words })) if (!GAME_LABELS.includes(name)) for (const t of thai(value)) assert.ok(all.includes(norm(t).replace(/"/g, '\\"')) || games[i].title.includes(t), `${a.id} ${name}: ${t}`);
  });
  assert.equal(POSITIONS.length, 5);
  for (const p of POSITIONS) assert.ok(text(thaiSheetHtml(c)).includes(p));
  assert.equal(POSITIONS.filter((p) => p.includes('45°')).length, 3);
});

test('one box per block; no questions and answers, menus, buttons or English; nothing loaded; no dentist', () => {
  const c = content(), html = thaiSheetHtml(c);
  const all = c.articles.flatMap((a) => a.sources).reduce((t, s) => t.replace(s.name, ''), text(html));   // names of sources are English
  assert.match(html, /<html lang="th">/);
  assert.match(html, /@page\s*\{[^}]*size:\s*A4/);
  assert.equal([...html.matchAll(/<div class="answer">OK \/ แก้เป็น<\/div>/g)].length, reviewBlocks(c).length);
  for (const q of c.faq.questions) assert.ok(!all.includes(norm(q.answer.th)), q.id);
  for (const t of [c.th.header.book, c.th.service.book_line, c.about.home_link.th, c.about.dentists_link.th, ...c.services.map((s) => s.name.en)]) assert.ok(!all.includes(t), t);
  assert.doesNotMatch(html, /<(?:script|link|img|iframe)\b|https?:\/\/|#[0-9a-f]{3,6}\b/i);
  assert.ok(!html.includes(c.clinic.licensee));
  assert.doesNotMatch(all, /ทพ\.|ทพญ\.|ท\.\d|\{\w+\}/);
});

test('the saved sheet is up to date (run: node for-claude/scripts/th-review-sheet.mjs)', () => {
  assert.ok(existsSync(FILE), 'not written yet');
  assert.equal(readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n'), thaiSheetHtml(content()));
});
