"""Blind-test kit: cut same-scale crop pairs (one from a Still, one from a real photo), shuffle which side is which,
make a local judging page for the human, and score picks (the human's or an AI-vision agent's) against the answer key.

  python3 scripts/blind-test.py cut   --spec scripts/blind-test-spec.odd-red.json --still <still.png> --photo <photo.jpg> --out shots/blind/<run> [--seed N]
  python3 scripts/blind-test.py score --run shots/blind/<run> --picks <picks.json>

Run from sandbox/. Everything `cut` writes goes under --out, which must be inside a gitignored folder (shots/ is).
Crops of the reference photos must never be committed. See "Blind test kit" in sandbox/README.md.
"""
import argparse, hashlib, html, json, os, random, secrets, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageStat

PASS_SHARE = 0.6  # pass = at most 60% of pairs picked right (6 out of 10)


def max_right(n):
    return int(PASS_SHARE * n + 1e-9)


def load(path):
    return ImageOps.exif_transpose(Image.open(path)).convert('RGB')  # upright, no metadata carried over


def box_px(box, frame, size):
    sx, sy = size[0] / frame[0], size[1] / frame[1]
    x0, y0, x1, y1 = box
    return (round(x0 * sx), round(y0 * sy), round(x1 * sx), round(y1 * sy))


def sharpness(im):
    """Edge energy (variance of an edge filter on grey): a rough number for 'how sharp does this crop look'."""
    return ImageStat.Stat(im.convert('L').filter(ImageFilter.FIND_EDGES)).var[0]


def save(im, path, fmt, quality):
    if fmt == 'png':
        im.save(path)
    else:
        im.save(path, quality=quality, subsampling=0)  # both sides take exactly the same encoding


def labelled(left, right, pid):
    """One image holding both crops with LEFT / RIGHT captions: what the AI-vision agent looks at."""
    gap, cap = 24, 34
    font = ImageFont.load_default(size=22)
    im = Image.new('RGB', (left.width * 2 + gap, left.height + cap), (24, 24, 24))
    d = ImageDraw.Draw(im)
    d.text((8, 5), f'{pid}   LEFT', fill=(235, 235, 235), font=font)
    d.text((left.width + gap + 8, 5), f'{pid}   RIGHT', fill=(235, 235, 235), font=font)
    im.paste(left, (0, cap))
    im.paste(right, (left.width + gap, cap))
    return im


def cmd_cut(a):
    spec = json.load(open(a.spec))
    frame = spec['frame']
    still, photo = load(a.still), load(a.photo)
    seed = a.seed if a.seed is not None else secrets.randbelow(2**31)
    rng = random.Random(seed)
    pairs = list(spec['pairs'])
    rng.shuffle(pairs)  # the order the judge sees
    sides = [rng.choice(['left', 'right']) for _ in pairs]  # the side the REAL photo goes on
    os.makedirs(os.path.join(a.out, 'pairs'), exist_ok=True)
    os.makedirs(os.path.join(a.out, 'key'), exist_ok=True)
    ext = 'png' if a.format == 'png' else 'jpg'
    salt = secrets.token_hex(8)
    key, manifest, hashes = [], [], {}
    for i, (p, real_side) in enumerate(zip(pairs, sides), 1):
        pid = f'p{i:02d}'
        sb, pb = box_px(p['still'], frame, still.size), box_px(p['photo'], frame, photo.size)
        sw, sh, pw, ph = sb[2] - sb[0], sb[3] - sb[1], pb[2] - pb[0], pb[3] - pb[1]
        if abs(sw / sh - pw / ph) > 0.03:
            sys.exit(f"pair '{p['name']}': the two boxes have different shapes ({sw}x{sh} vs {pw}x{ph})")
        # same output size for both sides: as big as the smaller crop allows (no upscaling, so neither side is blurrier
        # from resizing), at most --max-side on the long edge
        f = min(1.0, pw / sw, ph / sh, a.max_side / max(sw, sh))
        ow, oh = round(sw * f), round(sh * f)
        s_im = still.crop(sb).resize((ow, oh), Image.LANCZOS)
        p_im = photo.crop(pb).resize((ow, oh), Image.LANCZOS)
        left, right = (p_im, s_im) if real_side == 'left' else (s_im, p_im)
        save(left, os.path.join(a.out, 'pairs', f'{pid}-left.{ext}'), a.format, a.quality)
        save(right, os.path.join(a.out, 'pairs', f'{pid}-right.{ext}'), a.format, a.quality)
        # the labelled pair is built from the saved files, so the agent sees exactly what the human sees
        L = Image.open(os.path.join(a.out, 'pairs', f'{pid}-left.{ext}')).convert('RGB')
        R = Image.open(os.path.join(a.out, 'pairs', f'{pid}-right.{ext}')).convert('RGB')
        labelled(L, R, pid).save(os.path.join(a.out, 'pairs', f'{pid}.png'))
        ratio = sharpness(s_im) / max(sharpness(p_im), 1e-6)
        if not 0.5 <= ratio <= 2:
            print(f"warning: {pid} ({p['name']}): the Still crop's edge energy is {ratio:.2f}x the photo's, so sharpness may give it away", file=sys.stderr)
        key.append({'id': pid, 'name': p['name'], 'kind': p['kind'], 'real': real_side, 'size': [ow, oh],
                    'still_box': list(sb), 'photo_box': list(pb), 'sharpness_still_over_photo': round(ratio, 3)})
        manifest.append({'id': pid, 'size': [ow, oh], 'left': f'pairs/{pid}-left.{ext}', 'right': f'pairs/{pid}-right.{ext}'})
        hashes[pid] = hashlib.sha256(f'{salt}|{pid}|{real_side}'.encode()).hexdigest()
    n = len(pairs)
    json.dump({'seed': seed, 'still': os.path.abspath(a.still), 'photo': os.path.abspath(a.photo), 'spec': os.path.abspath(a.spec),
               'format': a.format, 'max_right_to_pass': max_right(n), 'pairs': key},
              open(os.path.join(a.out, 'key', 'key.json'), 'w'), indent=2)
    page = PAGE.replace('__DATA__', json.dumps({'pairs': manifest, 'hashes': hashes, 'salt': salt, 'maxRight': max_right(n), 'seed': seed}))
    open(os.path.join(a.out, 'judge.html'), 'w').write(page)
    print(f'{n} pairs cut with seed {seed}.')
    print(f'  human: open {os.path.join(a.out, "judge.html")} in a browser')
    print(f'  agent: look at {os.path.join(a.out, "pairs", "pNN.png")} only (not key/), write {{"p01": "left", ...}} to a picks file')
    print(f'  score: python3 scripts/blind-test.py score --run {a.out} --picks <picks.json>')


def cmd_score(a):
    key = json.load(open(os.path.join(a.run, 'key', 'key.json')))
    picks = json.load(open(a.picks))
    beautiful = picks.get('beautiful') if isinstance(picks.get('picks'), dict) else None
    picks = picks['picks'] if isinstance(picks.get('picks'), dict) else picks
    rows, right = [], 0
    for p in key['pairs']:
        g = picks.get(p['id'])
        ok = g == p['real']
        right += ok
        rows.append((p['id'], p['kind'], g or '(none)', p['real'], 'right' if ok else ('wrong' if g else 'missing')))
    n = len(key['pairs'])
    for r in rows:
        print(f'{r[0]}  {r[1]:<26} picked {r[2]:<7} real was {r[3]:<6} {r[4]}')
    limit = max_right(n)
    print(f'\nPicked the real photo in {right}/{n} pairs (seed {key["seed"]}).')
    print(f'Pass rule: {limit} or fewer right out of {n} passes. => {"PASS" if right <= limit else "FAIL (the judge can tell)"}')
    if beautiful is not None:
        print(f'Judge finds the Still beautiful: {"yes" if beautiful else "no"} (the bar needs both: {"PASS" if right <= limit and beautiful else "not passed"} overall)')
    else:
        print('The bar also needs the human to find the Still beautiful; this score does not cover that.')


PAGE = r"""<!doctype html>
<meta charset="utf-8">
<title>Blind test</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; font: 16px/1.4 system-ui, sans-serif; background: #161616; color: #e8e8e8; display: flex; flex-direction: column; min-height: 100vh; }
  header { padding: 10px 18px; display: flex; gap: 18px; align-items: baseline; border-bottom: 1px solid #333; }
  header b { font-size: 18px; } header span { color: #999; }
  main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 14px; gap: 14px; }
  .pair { display: flex; gap: 20px; justify-content: center; }
  .pair figure { margin: 0; text-align: center; }
  .pair img { height: calc(100vh - 190px); max-width: 46vw; object-fit: contain; border: 3px solid transparent; border-radius: 4px; cursor: pointer; display: block; }
  .pair img:hover { border-color: #666; } .pair img.sel { border-color: #6cf; }
  figcaption { margin-top: 6px; color: #aaa; }
  button { font: inherit; padding: 8px 16px; background: #2a2a2a; color: inherit; border: 1px solid #555; border-radius: 6px; cursor: pointer; }
  button:hover { background: #383838; }
  .box { max-width: 640px; } .good { color: #7d7; } .bad { color: #e77; }
  table { border-collapse: collapse; margin: 10px 0; } td, th { padding: 3px 12px; text-align: left; }
</style>
<header><b>Blind test</b><span id="progress"></span><span>One side of each pair is a real photo; the other is a picture made by code. Click the one you think is the real photo (or press the left or right arrow key).</span></header>
<main id="main"></main>
<script>
const D = __DATA__;
const store = 'blind-test-' + D.salt;
let picks = JSON.parse(localStorage.getItem(store) || '{}'), beautiful = JSON.parse(localStorage.getItem(store + '-b') || 'null');
let i = 0;
const main = document.getElementById('main'), prog = document.getElementById('progress');
const save = () => { localStorage.setItem(store, JSON.stringify(picks)); localStorage.setItem(store + '-b', JSON.stringify(beautiful)); };
const el = (h) => { main.innerHTML = h; };
function show() {
  if (i >= D.pairs.length) return beauty();
  const p = D.pairs[i];
  prog.textContent = `Pair ${i + 1} of ${D.pairs.length}`;
  el(`<div class="pair">
    <figure><img id="l" class="${picks[p.id] === 'left' ? 'sel' : ''}" src="${p.left}"><figcaption>left</figcaption></figure>
    <figure><img id="r" class="${picks[p.id] === 'right' ? 'sel' : ''}" src="${p.right}"><figcaption>right</figcaption></figure></div>
    <div><button id="back" ${i ? '' : 'disabled'}>Back</button> <span style="color:#999">Which side is the real photo?</span></div>`);
  document.getElementById('l').onclick = () => pick('left');
  document.getElementById('r').onclick = () => pick('right');
  document.getElementById('back').onclick = () => { i--; show(); };
}
function pick(side) { picks[D.pairs[i].id] = side; save(); i++; show(); }
function beauty() {
  prog.textContent = 'Last question';
  el(`<div class="box"><p>One more thing the pass bar needs: look at the pictures made by code again. <b>Do you find the Still beautiful?</b></p>
    <button id="y">Yes</button> <button id="n">No</button> <button id="back">Back</button></div>`);
  document.getElementById('y').onclick = () => { beautiful = true; save(); result(); };
  document.getElementById('n').onclick = () => { beautiful = false; save(); result(); };
  document.getElementById('back').onclick = () => { i = D.pairs.length - 1; show(); };
}
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function result() {
  prog.textContent = 'Result';
  const out = { picks, beautiful };
  const blob = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
  if (!crypto.subtle) return el(`<div class="box"><p>This browser can't score here. Download your picks and score them with the kit: <code>python3 scripts/blind-test.py score --run &lt;run&gt; --picks picks.json</code></p><a download="picks.json" href="${blob}">Download picks.json</a></div>`);
  let right = 0, rows = '';
  for (const p of D.pairs) {
    const g = picks[p.id], ok = g && (await sha(`${D.salt}|${p.id}|${g}`)) === D.hashes[p.id];
    right += ok ? 1 : 0;
    rows += `<tr><td>${p.id}</td><td>picked ${g || 'nothing'}</td><td class="${ok ? 'bad' : 'good'}">${ok ? 'right (spotted the real photo)' : 'wrong (fooled)'}</td></tr>`;
  }
  const n = D.pairs.length, spotted = right > D.maxRight, pass = !spotted && beautiful;
  el(`<div class="box"><h2>You picked the real photo in ${right} of ${n} pairs.</h2>
    <p>Pass rule: ${D.maxRight} or fewer right out of ${n} passes, and you must find the Still beautiful.</p>
    <p><b class="${pass ? 'good' : 'bad'}">${pass ? 'The Still passes the Blind test' : spotted ? 'The Still does not pass: you can tell which is real' : 'The Still fooled you but is not beautiful, so it does not pass'}</b>
       &middot; beautiful: <b>${beautiful ? 'yes' : 'no'}</b></p>
    <table>${rows}</table>
    <button id="again">Start over</button> <a download="picks.json" href="${blob}"><button>Download picks.json</button></a>
    <p style="color:#999">The page holds only a scrambled form of the answers, so please don't dig into its source before you finish. Seed ${D.seed}.</p></div>`);
  document.getElementById('again').onclick = () => { picks = {}; beautiful = null; save(); i = 0; show(); };
}
addEventListener('keydown', (e) => {
  if (i >= D.pairs.length) return;
  if (e.key === 'ArrowLeft') pick('left'); else if (e.key === 'ArrowRight') pick('right');
  else if ((e.key === 'Backspace' || e.key === 'ArrowUp') && i) { i--; show(); }
});
show();
</script>
"""

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('cut', help='cut pairs, shuffle, write the judging page and the answer key')
    c.add_argument('--spec', required=True, help='crop-box file (see blind-test-spec.odd-red.json)')
    c.add_argument('--still', required=True, help='a Still, or a Preview screenshot until Stills exist')
    c.add_argument('--photo', required=True, help='the real carnation photo')
    c.add_argument('--out', required=True, help='output folder, inside a gitignored folder such as shots/blind/<run>')
    c.add_argument('--seed', type=int, help='shuffle seed (default: random; always recorded in key/key.json)')
    c.add_argument('--max-side', type=int, default=720, help='longest edge of each crop in pixels (default 720)')
    c.add_argument('--format', choices=['jpg', 'png'], default='jpg', help='both sides saved the same way (default jpg, so file type gives nothing away)')
    c.add_argument('--quality', type=int, default=92)
    c.set_defaults(fn=cmd_cut)
    s = sub.add_parser('score', help='score picks against the answer key')
    s.add_argument('--run', required=True, help='the folder `cut` wrote')
    s.add_argument('--picks', required=True, help='JSON: {"p01": "left", ...}, or the page\'s downloaded picks.json')
    s.set_defaults(fn=cmd_score)
    a = ap.parse_args()
    a.fn(a)
