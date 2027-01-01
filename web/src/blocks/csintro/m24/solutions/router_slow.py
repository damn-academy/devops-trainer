# Wrong: sorts all unvisited crossings at every step, right but too slow on 2 000 crossings.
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
    dist = {a: 0}
    came = {}
    todo = list(graph)
    while todo:
        todo.sort(key=lambda v: dist.get(v, float('inf')))
        v = todo.pop(0)
        if v == b or v not in dist:
            break
        for u, w in graph[v]:
            if (v, u) not in banned and dist[v] + w < dist.get(u, float('inf')):
                dist[u] = dist[v] + w
                came[u] = v
    if b not in dist:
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
