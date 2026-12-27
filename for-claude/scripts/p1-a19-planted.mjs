// Task P1-A19: the control for the two audits: a copy of rel-least with one fault of each kind planted in /contact/. Both audits must
// name every one of them. Usage: node for-claude/scripts/p1-a19-planted.mjs on|off   ("off" removes the list, so that the browser
// audit reads the releases again). Site: for-claude/scratch/rel-planted, served on 8123 under /for-claude/scratch/rel-planted.
import { cpSync, existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scratch = fileURLToPath(new URL('../scratch/', import.meta.url)), list = join(scratch, 'audit-sites.json');
if (process.argv[2] === 'off') { if (existsSync(list)) unlinkSync(list); console.log('the audit reads the releases again'); process.exit(); }
const site = join(scratch, 'rel-planted');
cpSync(join(scratch, 'rel-least'), site, { recursive: true });
const PLANTED = `<div id="planted">
<p style="color:#bbb">จางเกินไป</p><p style="font-size:12px">เล็กเกินไป</p><p style="position:relative;inline-size:3000px;text-align:right">กว้างเกินไป</p>
<p style="overflow:hidden;inline-size:60px;white-space:nowrap"><b>ข้อความถูกตัดตรงนี้แน่นอน</b></p>
<p style="block-size:1px;overflow:visible">ข้อความทับ</p><p style="block-size:1px;overflow:visible;margin:0">ข้อความซ้อน</p>
<p style="transition:color 1s">เคลื่อนไหว</p><a href="#" style="outline:0 !important;display:inline-block;inline-size:20px">x</a>
<a href="../nowhere/">ทางตัน</a><a href="../contact/#nothing">สมอหาย</a><button type="button"></button><h5>ข้ามระดับ</h5>
<a href="../" style="position:absolute;left:-900px">นอกจอ</a><img src="http://127.0.0.1:8132/assets/none.png" alt="">
<p>โทร 091 000 0000</p><!-- note --></div>`;
const file = join(site, 'contact/index.html'), html = readFileSync(file, 'utf8');
writeFileSync(file, html.replace('</main>', `${PLANTED}</main>`));
writeFileSync(list, JSON.stringify([['planted', 'http://127.0.0.1:8123/for-claude/scratch/rel-planted']]));
console.log('planted in rel-planted/contact/');
