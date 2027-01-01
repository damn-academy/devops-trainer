# Reference router: Dijkstra with a heap for the fastest route and the detour, breadth-first search for the fewest streets.
import heapq


def read_map(text):
    lines = text.split('\n')
    n, m = map(int, lines[0].split())
    graph = {v: [] for v in range(n)}
    for line in lines[1:1 + m]:
        a, b, minutes = map(int, line.split())
        graph[a].append((b, minutes))
        graph[b].append((a, minutes))
    return graph


def fastest(graph, a, b, closed=None):
    banned = set() if closed is None else {(closed[0], closed[1]), (closed[1], closed[0])}
    best = {a: 0}
    came = {}
    heap = [(0, a)]
    while heap:
        d, v = heapq.heappop(heap)
        if v == b:
            break
        if d > best[v]:
            continue
        for u, w in graph[v]:
            if (v, u) in banned:
                continue
            if d + w < best.get(u, float('inf')):
                best[u] = d + w
                came[u] = v
                heapq.heappush(heap, (d + w, u))
    if b not in best:
        return None
    path = [b]
    while path[-1] != a:
        path.append(came[path[-1]])
    return path[::-1]


def fewest(graph, a, b):
    came = {a: None}
    queue = [a]
    for v in queue:
        if v == b:
            break
        for u, _ in graph[v]:
            if u not in came:
                came[u] = v
                queue.append(u)
    if b not in came:
        return None
    path = [b]
    while path[-1] != a:
        path.append(came[path[-1]])
    return path[::-1]


def detour(graph, a, b, closed):
    return fastest(graph, a, b, closed)
