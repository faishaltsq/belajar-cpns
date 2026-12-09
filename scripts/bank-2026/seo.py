"""Cetak entri TRYOUT_SEO untuk tryout-35..37 dari JSON paket (topik urut terbanyak)."""
import json, sys, os, collections
root = sys.argv[1]
for pid in ('tryout-35', 'tryout-36', 'tryout-37'):
    q = json.load(open(os.path.join(root, 'src/data/packages', f'{pid}.json'), encoding='utf-8'))
    c = collections.Counter(x['subCategory'] for x in q)
    topics = [t for t, _ in sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))]
    samples = [x['text'].replace('\n', ' ')[:160] for x in q if x['category'] == 'TWK'][:3]
    bd = collections.Counter(x['category'] for x in q)
    print(f'  "{pid}": {{')
    print('    topics: ' + json.dumps(topics, ensure_ascii=False, separators=(',', ':')) + ',')
    print('    samples: ' + json.dumps(samples, ensure_ascii=False, separators=(',', ':')) + ',')
    print('    breakdown: ' + json.dumps([{'category': k, 'count': bd[k]} for k in ('TWK', 'TIU', 'TKP')], separators=(',', ':')) + ',')
    print('  },')
