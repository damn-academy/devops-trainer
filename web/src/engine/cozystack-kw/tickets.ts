// The ticket queue of a lab (C2-DESIGN «Работы движка», item 11; the lab
// c2.tickets of module 11 and the exam's tickets). A lab with `tickets`
// (lab-types.ts CozyTicket) shows its parts one at a time: a ticket is
// prepared on the platform in the background, it arrives when it is prepared
// and the ticket before it is closed (all goals of its part reached), and the
// next one is prepared meanwhile. What was prepared, when each ticket
// arrived and was closed, and the escalations the learner wrote are kept in
// the stage's session, so they are saved with the platform: a reload does not
// break again a ticket the learner has started to fix.
//
// The `tickets` fact (CozyFacts.tickets) tells a goal which ticket is open,
// what the learner typed while it was open and the escalations; the goals of
// the lab judge the platform's state and the commands' output themselves.

import { bi } from '../../core/i18n';
import type { CozyLab, CozyTicket, TicketsFact, TypedFact } from './lab-types';
import { labSetup, runPrepare, type LabHome } from './prepare';
import { session, type TicketState } from './state/session';

/** A command line that changes the platform or the home files, not one that only reads. */
export const changes = (line: string): boolean =>
  /^(?:\S+=\S*\s+)*(?:kubectl|k)\s+(?:\S+\s+)*?(apply|create|delete|patch|replace|label|annotate|scale|cordon|uncordon|drain|rollout|set|edit)\b/.test(line)
  || /^(?:nano|vi|vim|edit|cp|rm|mv|git|flux|node|psql|aws|mysql|clickhouse-client|redis-cli|rabbitmqadmin)(?=\s|$)|^(?:kafka-|amqp-)|^sed\s+(?:\S+\s+)*-i\b/.test(line)
  || /^psql>\s*(insert|update|delete|create|drop|alter|grant|revoke|truncate)\b/i.test(line);

/** The event a lab's escalation form sends (c2/labs/tickets/escalate.ts); the stage records it. */
export const ESCALATE_EVENT = 'cozystack-escalate';
export interface EscalateDetail { lab: string; part: string; note: string }

/** What a ticket's preparation that gave up waiting tells the learner (prepare.ts labSetup `advice`). */
const RETRY_ADVICE = bi('Нажмите «Повторить подготовку следующего обращения», и тренажёр подготовит его ещё раз.', 'Press “Retry preparing the next ticket”, and the trainer prepares it once more.');

/** The saved state of a lab's queue, created on first use. */
export function ticketState(labId: string): TicketState {
  return (session.tickets[labId] ??= { prepared: {}, arrived: {}, closed: {}, escalations: [] });
}

/** Records an escalation of ticket `part` (the stage does it for the form; tests call it directly). */
export function recordEscalation(labId: string, part: string, note: string, who: string, at: number): void {
  ticketState(labId).escalations.push({ part, note: note.slice(0, 4000), who, at });
}

/**
 * The queue runner of one lab on one platform. `tick` runs after every round
 * of goal checks with the goals reached so far: it records closings and
 * arrivals and starts the next preparation; `arrived` tells the steps panel
 * how many parts to show.
 */
export class TicketQueue {
  /** The parts whose preparation runs now: the next ticket, and the open one while it is started again. */
  private running = new Set<string>();
  private errors = new Map<string, string>();
  /** Parts to prepare as LabSetup.again (started again, or tried again after a failure). */
  private again = new Set<string>();
  constructor(
    private home: LabHome,
    private lab: CozyLab,
    private clock: () => number,
    private say: (s: string) => void = () => {},
    private onChange: () => void = () => {},
  ) {}

  private get tickets(): CozyTicket[] { return this.lab.tickets ?? []; }
  private goalsOf(part: string) { return this.lab.parts.find((p) => p.id === part)?.goals ?? []; }

  /** One round with the reached goals: closings, arrivals and the next preparation. */
  tick(done: Map<string, number>): void {
    const st = ticketState(this.lab.id);
    let changed = false;
    this.tickets.forEach((t, i) => {
      const prev = i > 0 ? this.tickets[i - 1].part : null;
      if (!st.arrived[t.part] && st.prepared[t.part] && (!prev || st.closed[prev])) { st.arrived[t.part] = this.clock(); changed = true; }
      const goals = this.goalsOf(t.part);
      if (st.arrived[t.part] && !st.closed[t.part] && goals.length && goals.every((g) => done.has(g.id))) {
        st.closed[t.part] = Math.max(st.arrived[t.part], ...goals.map((g) => done.get(g.id)!));
        changed = true;
      }
    });
    // An arrival may follow a closing in the same round.
    this.tickets.forEach((t, i) => {
      const prev = i > 0 ? this.tickets[i - 1].part : null;
      if (!st.arrived[t.part] && st.prepared[t.part] && (!prev || st.closed[prev])) { st.arrived[t.part] = this.clock(); changed = true; }
    });
    if (changed) this.onChange();
    this.prepareNext();
  }

  /**
   * The first ticket not yet prepared, when its turn has come. A ticket started again is prepared at
   * once, even while the next ticket's preparation runs: before 30.12.2026 it waited for that one, and
   * «Start the ticket again» seemed to do nothing for half an hour (review round 30.12.2026, ПРА-11/2).
   * A preparation that failed is not repeated by itself: it repeated every half a minute without end
   * while the learner saw only «Preparing the next ticket…» (Н-1); now the stage tells the learner and
   * offers to prepare it again (failedPart, restart).
   */
  private prepareNext(): void {
    const st = ticketState(this.lab.id);
    const i = this.tickets.findIndex((t) => !st.prepared[t.part]);
    if (i < 0) return;
    const t = this.tickets[i];
    if (this.running.has(t.part) || this.errors.has(t.part)) return;
    // Another preparation runs: only a ticket started again goes alongside it.
    if (this.running.size && !this.again.has(t.part)) return;
    const prev = i > 0 ? this.tickets[i - 1] : null;
    // The ticket before it must have arrived (prepared early) or, for a ticket that must wait, be closed.
    if (prev && !(t.early === false ? st.closed[prev.part] : st.arrived[prev.part])) return;
    this.running.add(t.part);
    const again = this.again.has(t.part);
    void (async () => {
      try {
        await runPrepare(this.home, this.lab, t.prepare ?? [], this.say);
        if (t.setup) await t.setup(labSetup(this.home, this.lab, this.say, { again, advice: RETRY_ADVICE }));
        st.prepared[t.part] = this.clock();
        this.errors.delete(t.part);
        this.again.delete(t.part);
        this.onChange();
      } catch (e) {
        this.errors.set(t.part, String((e as Error)?.message ?? e));
        this.say(String((e as Error)?.message ?? e));
        this.onChange();
      } finally {
        this.running.delete(t.part);
      }
    })();
  }

  /**
   * Starts the open ticket again (r05 ПРА-11/2): its preparation runs once more with LabSetup.again
   * and breaks again what the learner changed, and it arrives anew, so the commands typed before, a
   * deletion among them, no longer count for it. The tickets closed before it stay closed. Without an
   * open ticket, a ticket whose preparation failed is prepared again. Returns the ids of the restarted
   * ticket's goals, which the caller takes off the reached goals; none when nothing was started again.
   */
  restart(): string[] {
    const st = ticketState(this.lab.id);
    const open = this.tickets.find((t) => st.arrived[t.part] && !st.closed[t.part]);
    if (!open) {
      const failed = this.failedPart();
      if (!failed) return [];
      this.errors.delete(failed);
      this.again.add(failed);
      this.onChange();
      this.prepareNext();
      return [];
    }
    if (this.running.has(open.part)) return [];
    delete st.arrived[open.part];
    delete st.prepared[open.part];
    (st.restarted ??= {})[open.part] = this.clock();
    this.errors.delete(open.part);
    this.again.add(open.part);
    this.onChange();
    this.prepareNext();
    return this.goalsOf(open.part).map((g) => g.id);
  }

  /** The part of a ticket whose preparation failed and waits for the learner to prepare it again, if any. */
  failedPart(): string | null {
    return this.tickets.find((t) => this.errors.has(t.part))?.part ?? null;
  }

  /** The part of the open ticket, if one is open. */
  openPart(): string | null {
    const st = ticketState(this.lab.id);
    return this.tickets.find((t) => st.arrived[t.part] && !st.closed[t.part])?.part ?? null;
  }

  /** Whether part `index` of the lab has arrived. */
  arrived(index: number): boolean {
    const part = this.lab.parts[index]?.id;
    return !!part && !!ticketState(this.lab.id).arrived[part];
  }

  /** Waits until no preparation runs (tests). */
  async idle(): Promise<void> {
    while (this.running.size) await new Promise((r) => setTimeout(r, 200));
  }

  /** The `tickets` fact for the typed lines of the lab. */
  fact(typed: TypedFact[]): TicketsFact {
    return ticketsFact(this.lab, typed, this.running, this.errors);
  }
}

/** The `tickets` fact of a lab from its saved queue state and the typed lines. */
export function ticketsFact(lab: CozyLab, typed: TypedFact[], running: ReadonlySet<string> = new Set(), errors: Map<string, string> = new Map()): TicketsFact {
  const st = ticketState(lab.id);
  const items = (lab.tickets ?? []).map((t) => {
    const arrivedAt = st.arrived[t.part];
    const closedAt = st.closed[t.part];
    const window = arrivedAt === undefined ? [] : typed.filter((x) => x.at >= arrivedAt && (closedAt === undefined || x.at <= closedAt));
    const state: TicketsFact['items'][number]['state'] = closedAt !== undefined ? 'closed' : arrivedAt !== undefined ? 'arrived' : running.has(t.part) ? 'preparing' : 'waiting';
    return {
      part: t.part, state,
      ...(st.prepared[t.part] !== undefined ? { preparedAt: st.prepared[t.part] } : {}),
      ...(arrivedAt !== undefined ? { arrivedAt } : {}),
      ...(closedAt !== undefined ? { closedAt } : {}),
      reads: window.filter((x) => !changes(x.line)).map((x) => x.line),
      changes: window.filter((x) => x.exit === 0 && changes(x.line)).map((x) => x.line),
      ...(errors.has(t.part) ? { error: errors.get(t.part) } : {}),
    };
  });
  return { open: items.find((x) => x.state === 'arrived')?.part ?? null, items, escalations: st.escalations.map((e) => ({ ...e })) };
}
