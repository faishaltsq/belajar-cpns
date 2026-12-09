"""Rakit bank soal 2026 -> src/data/packages/tryout-{35,36,37}.json + gambar.

Pemakaian: python build.py <repo_root> [--check]
"""
import importlib, json, os, sys, collections, random, re, tempfile

ROOT = sys.argv[1]
CHECK_ONLY = '--check' in sys.argv
PKGS = {1: 'tryout-35', 2: 'tryout-36', 3: 'tryout-37'}
L = 'ABCDE'
IMG_DIR = os.path.join(ROOT, 'public', 'images', 'questions', '2026')
errors = []

def err(msg):
    errors.append(msg)

def _num(o):
    t = o.replace('.', '')
    return int(t) if re.fullmatch(r'\d+', t) else None

def kind(opts, expl):
    """'text' = opsi bebas diacak, 'num' = deret angka berselang tetap (digeser), None = tetap."""
    if opts[0].startswith('Gambar ') or opts[0].startswith('Pernyataan (1) SAJA'):
        return None
    if re.search(r'\b[A-E]:|pilihan [A-E]\b|opsi [A-E]\b', expl):
        return None
    if all(re.fullmatch(r'[SPOKel\-]+', o) for o in opts):
        return None
    nums = [_num(o) for o in opts]
    if all(v is not None for v in nums):
        d = nums[1] - nums[0]
        if d > 0 and all(nums[i + 1] - nums[i] == d for i in range(4)):
            return 'num'
        return None
    return 'text'

def _fmt(v, dotted):
    return f'{v:,}'.replace(',', '.') if dotted and v >= 1000 else str(v)

def targets(pid, cat, m):
    seq = (list(L) * (m // 5 + 1))[:m]
    random.Random(f'{pid}/{cat}').shuffle(seq)
    return seq

def place(pid, qid, opts, key_idx, t):
    """Taruh opsi key_idx di posisi t, sisanya diacak deterministik."""
    rest = [k for k in range(5) if k != key_idx]
    random.Random(f'{pid}#{qid}').shuffle(rest)
    order = rest[:t] + [key_idx] + rest[t:]
    return order  # order[pos] = indeks opsi asal

def build(n):
    pid = PKGS[n]
    twk = importlib.import_module(f'p{n}_twk').QS
    tiu_mod = importlib.import_module(f'p{n}_tiu')
    tkp = importlib.import_module(f'p{n}_tkp').QS
    tiu = tiu_mod.QS
    if (len(twk), len(tiu), len(tkp)) != (30, 35, 45):
        err(f'{pid}: jumlah {len(twk)}/{len(tiu)}/{len(tkp)} bukan 30/35/45')
    imgs = {}
    if not CHECK_ONLY:
        os.makedirs(IMG_DIR, exist_ok=True)
    rel = lambda tag: f'/images/questions/2026/{pid}-tiu-{tag}.png'
    absp = lambda tag: os.path.join(IMG_DIR, f'{pid}-tiu-{tag}.png')
    if hasattr(tiu_mod, 'build_figs'):
        if CHECK_ONLY:
            tmp = tempfile.mkdtemp(prefix='figtest-')
            imgs = tiu_mod.build_figs(lambda t: os.path.join(tmp, f'{pid}-{t}.png'))
        else:
            imgs = tiu_mod.build_figs(absp)
    out = []
    qid = 0
    for cat, bank in (('TWK', twk), ('TIU', tiu)):
        movable = [kind(q[2], q[4]) for q in bank]
        tq = targets(pid, cat, sum(1 for k in movable if k))
        for i, (sub, text, opts, key, expl) in enumerate(bank, 1):
            qid += 1
            if len(opts) != 5 or key not in L:
                err(f'{pid}#{qid}: opsi/kunci tidak valid')
            img = rel(imgs[i]) if cat == 'TIU' and i in imgs else None
            k = movable[i - 1]
            if k:
                t = L.index(tq.pop())
                if k == 'text':
                    order = place(pid, qid, opts, L.index(key), t)
                    opts = [opts[j] for j in order]
                else:
                    nums = [_num(o) for o in opts]
                    d, ans = nums[1] - nums[0], nums[L.index(key)]
                    new = [ans + (j - t) * d for j in range(5)]
                    if min(new) > 0:
                        dotted = any('.' in o for o in opts)
                        opts = [_fmt(v, dotted) for v in new]
                    else:
                        t = L.index(key)
                key = L[t]
            out.append({
                'id': qid, 'category': cat, 'subCategory': sub, 'text': text, 'image': img,
                'options': [{'id': L[j], 'text': o, 'score': 5 if L[j] == key else 0} for j, o in enumerate(opts)],
                'correctAnswer': key, 'tkpScores': None, 'explanation': expl, 'difficulty': 'medium',
            })
    tq = targets(pid, 'TKP', len(tkp))
    for sub, text, opts, scores, expl in tkp:
        qid += 1
        if sorted(scores) != [1, 2, 3, 4, 5] or len(opts) != 5:
            err(f'{pid}#{qid}: skor TKP {scores} bukan permutasi 1..5')
            continue
        order = place(pid, qid, opts, scores.index(5), L.index(tq.pop()))
        opts = [opts[j] for j in order]
        scores = [scores[j] for j in order]
        rank = sorted(range(5), key=lambda j: -scores[j])
        poin = ', '.join(f'{L[j]}={scores[j]}' for j in rank)
        out.append({
            'id': qid, 'category': 'TKP', 'subCategory': sub, 'text': text, 'image': None,
            'options': [{'id': L[j], 'text': o, 'score': scores[j]} for j, o in enumerate(opts)],
            'correctAnswer': L[rank[0]], 'tkpScores': None,
            'explanation': f'{expl} Poin: {poin}.', 'difficulty': 'medium',
        })
    # integritas
    ex = collections.Counter(q['explanation'] for q in out)
    for e, c in ex.items():
        if c > 1:
            err(f'{pid}: pembahasan ganda: {e[:60]}')
    tx = collections.Counter(q['text'] for q in out if not q['image'])
    for t, c in tx.items():
        if c > 1:
            err(f'{pid}: teks soal ganda: {t[:60]}')
    for q in out:
        if q['category'] != 'TKP':
            fives = [o for o in q['options'] if o['score'] == 5]
            if len(fives) != 1 or fives[0]['id'] != q['correctAnswer']:
                err(f"{pid}#{q['id']}: kunci tidak konsisten")
        if len({o['text'] for o in q['options']}) != 5:
            err(f"{pid}#{q['id']}: ada opsi kembar")
    dist = {c: dict(sorted(collections.Counter(q['correctAnswer'] for q in out if q['category'] == c).items())) for c in ('TWK', 'TIU', 'TKP')}
    print(pid, len(out), 'soal | kunci', dist, '| gambar', len(imgs))
    target = os.path.join(ROOT, 'src', 'data', 'packages', f'{pid}.json')
    if CHECK_ONLY:
        with open(target, encoding='utf-8') as f:
            if json.load(f) != out:
                err(f'{pid}: JSON di repo berbeda dari hasil build sumber ini')
    else:
        with open(target, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, indent=2)
            f.write('\n')

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
for n in PKGS:
    try:
        build(n)
    except ModuleNotFoundError as e:
        print(f'paket {n}: lewati ({e})')
if errors:
    print('\n'.join(errors))
    sys.exit(1)
print('OK')
