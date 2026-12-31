async (page) => {
  // P2-A8: how wide Mali 500 and 700 run beside the system fonts of Windows → the size-adjust of their fallback faces. Android and Apple
  // follow from the ratios the other families of fonts.css already have (measured there). Server: serve.mjs 8126 .
  const p = await page.context().newPage();
  await p.goto('http://127.0.0.1:8126/for-claude/scripts/p2-a8-look.html');
  const w = await p.evaluate(async () => {
    const TH = 'ทันตกรรมสำหรับเด็ก เหมาะกับใคร ขั้นตอน รู้สึกอย่างไร การดูแลหลังทำ ค่าใช้จ่ายและเวลา ตรวจฟันเด็ก ช่วยลูกแปรงฟันทุกวัน'.replace(/ /g, ''), LA = "Children's dentistry Who it is for What happens How it feels Aftercare Cost and time Help your child brush every day LINE", out = {};
    const add = async (n, src, d) => { const f = new FontFace(n, src, d); await f.load(); document.fonts.add(f); };
    for (const s of ['thai', 'latin']) for (const g of [400, 500, 700]) await add(`M${s}${g}`, `url(/assets/fonts/mali-${s}-${g}.woff2)`);
    await add('Lr', 'local("Leelawadee UI"), local("LeelawadeeUI")'); await add('Lb', 'local("Leelawadee UI Bold"), local("LeelawadeeUI-Bold")');
    await add('Sr', 'local("Segoe UI"), local("SegoeUI")'); await add('Sb', 'local("Segoe UI Bold"), local("SegoeUI-Bold")');
    const c = document.createElement('canvas').getContext('2d'), wide = (f, t) => { c.font = `100px "${f}"`; return c.measureText(t).width; };
    for (const g of [400, 500, 700]) { out['thai' + g] = wide('Mthai' + g, TH) / wide(g > 600 ? 'Lb' : 'Lr', TH); out['latin' + g] = wide('Mlatin' + g, LA) / wide(g > 600 ? 'Sb' : 'Sr', LA); }
    return out;
  });
  await p.close();
  return JSON.stringify(w);
}
