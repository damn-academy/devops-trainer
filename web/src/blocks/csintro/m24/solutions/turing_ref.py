# Reference: the interpreter and the machines ADD (decrement the right number, increment the left one), ABC (mark one a, b and c per pass) and MINE (binary increment).
def run(machine, tape, limit):
    blank = machine.get('blank', '_')
    cells = {i: ch for i, ch in enumerate(tape) if ch != blank}
    state, head = machine['start'], 0
    confs = [(state, head, dict(cells))]
    for _ in range(limit):
        key = (state, cells.get(head, blank))
        if key not in machine['rules']:
            break
        write, move, state = machine['rules'][key]
        if write == blank:
            cells.pop(head, None)
        else:
            cells[head] = write
        head += {'L': -1, 'R': 1, 'N': 0}[move]
        confs.append((state, head, dict(cells)))
    return confs


ADD = {'start': 'right', 'blank': '_', 'rules': {
    ('right', '0'): ('0', 'R', 'right'), ('right', '1'): ('1', 'R', 'right'), ('right', '+'): ('+', 'R', 'right'), ('right', '_'): ('_', 'L', 'dec'),
    ('dec', '0'): ('1', 'L', 'dec'), ('dec', '1'): ('0', 'L', 'toa'), ('dec', '+'): ('_', 'R', 'erase'),
    ('toa', '0'): ('0', 'L', 'toa'), ('toa', '1'): ('1', 'L', 'toa'), ('toa', '+'): ('+', 'L', 'inc'),
    ('inc', '1'): ('0', 'L', 'inc'), ('inc', '0'): ('1', 'R', 'right'), ('inc', '_'): ('1', 'R', 'right'),
    ('erase', '0'): ('_', 'R', 'erase'), ('erase', '1'): ('_', 'R', 'erase'),
}}

ABC = {'start': 'q0', 'blank': '_', 'rules': {
    ('q0', 'a'): ('X', 'R', 'qb'), ('q0', 'Y'): ('Y', 'R', 'check'), ('q0', '_'): ('_', 'N', 'yes'),
    ('q0', 'b'): ('b', 'N', 'no'), ('q0', 'c'): ('c', 'N', 'no'), ('q0', 'Z'): ('Z', 'N', 'no'),
    ('qb', 'a'): ('a', 'R', 'qb'), ('qb', 'Y'): ('Y', 'R', 'qb'), ('qb', 'b'): ('Y', 'R', 'qc'),
    ('qb', 'c'): ('c', 'N', 'no'), ('qb', 'Z'): ('Z', 'N', 'no'), ('qb', '_'): ('_', 'N', 'no'),
    ('qc', 'b'): ('b', 'R', 'qc'), ('qc', 'Z'): ('Z', 'R', 'qc'), ('qc', 'c'): ('Z', 'L', 'back'),
    ('qc', 'a'): ('a', 'N', 'no'), ('qc', 'Y'): ('Y', 'N', 'no'), ('qc', '_'): ('_', 'N', 'no'),
    ('back', 'a'): ('a', 'L', 'back'), ('back', 'b'): ('b', 'L', 'back'), ('back', 'Y'): ('Y', 'L', 'back'), ('back', 'Z'): ('Z', 'L', 'back'), ('back', 'X'): ('X', 'R', 'q0'),
    ('check', 'Y'): ('Y', 'R', 'check'), ('check', 'Z'): ('Z', 'R', 'check'), ('check', '_'): ('_', 'N', 'yes'),
    ('check', 'a'): ('a', 'N', 'no'), ('check', 'b'): ('b', 'N', 'no'), ('check', 'c'): ('c', 'N', 'no'),
}}

MINE = {'start': 'scan', 'blank': '_', 'rules': {
    ('scan', '0'): ('0', 'R', 'scan'), ('scan', '1'): ('1', 'R', 'scan'), ('scan', '_'): ('_', 'L', 'carry'),
    ('carry', '1'): ('0', 'L', 'carry'), ('carry', '0'): ('1', 'N', 'done'), ('carry', '_'): ('1', 'N', 'done'),
}}
MINE_TAPES = ['1011', '111', '0']
