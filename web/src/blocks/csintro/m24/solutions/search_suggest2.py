# Wrong: the suggestion takes the most frequent word at distance up to 2. An inverted index word -> {book: count}, the intersection of the smallest lists first, edit distance by dynamic programming.
import re
from collections import Counter
def words(s): return re.findall(r'\w+', s.lower())
def build_index(docs):
    index = {}
    for i, d in enumerate(docs):
        for w, c in Counter(words(d)).items():
            index.setdefault(w, {})[i] = c
    return index
def search(index, query):
    q = words(query)
    if not q: return []
    lists = [index.get(w, {}) for w in q]
    lists.sort(key=len)
    found = set(lists[0])
    for p in lists[1:]:
        found &= p.keys()
    scored = [(-sum(index[w][i] for w in q), i) for i in found]
    scored.sort()
    return [i for _, i in scored[:10]]
def distance(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]
def suggest(index, word):
    best = None
    for w in index:
        if abs(len(w) - len(word)) <= 2 and distance(w, word) <= 2:
            if best is None or len(index[w]) > len(index[best]): best = w
    return best
