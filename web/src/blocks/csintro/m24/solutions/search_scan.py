# Wrong: the "index" is the word list of every book, and the search scans the whole catalogue.
import re
def words(s): return re.findall(r'\w+', s.lower())
def build_index(docs):
    return [words(d) for d in docs]
def search(index, query):
    q = words(query)
    res = []
    for i, d in enumerate(index):
        if all(w in d for w in q):
            res.append((-sum(d.count(w) for w in q), i))
    res.sort()
    return [i for _, i in res[:10]]
def distance(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def suggest(index, word):
    for w in sorted({w for d in index for w in d}):
        if distance(w, word) == 1:
            return w
    return None
