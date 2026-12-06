export interface TimelineStation {
    readonly id: string;
    readonly name: string;
}

export interface TrainAssignment {
    readonly id: string;
    readonly departure: number;
    readonly arrival: number;
    readonly origin: TimelineStation;
    readonly destination: TimelineStation;
}

export type TimelineIssue = 'overlap' | 'station-gap';

type AssignmentConflict =
    | { kind: 'overlap'; run: TrainAssignment }
    | { kind: 'origin' | 'destination'; run: TrainAssignment; station: TimelineStation };

/** Сначала ищет пересечение времени, затем сверяет крайние станции с соседними рейсами. */
export function assignmentConflict(
    candidate: TrainAssignment,
    schedule: readonly TrainAssignment[],
): AssignmentConflict | undefined {
    const conflicting = schedule.find((run) => run.id !== candidate.id && overlaps(run, candidate));
    if (conflicting) return { kind: 'overlap', run: conflicting };

    const { previous, next } = neighbors(candidate, schedule);
    if (previous && previous.destination.id !== candidate.origin.id) {
        return { kind: 'origin', run: previous, station: previous.destination };
    }
    if (next && candidate.destination.id !== next.origin.id) {
        return { kind: 'destination', run: next, station: next.origin };
    }
    return undefined;
}

/**
 * Определяет, появится ли разрыв между соседними рейсами после удаления связующего рейса.
 * Допускает удаление рейса с существующим конфликтом и замену в промежутке между соседями.
 */
export function separationAfterRemoval(
    removed: TrainAssignment,
    schedule: readonly TrainAssignment[],
    replacement?: TrainAssignment,
): { previous: TrainAssignment; next: TrainAssignment } | undefined {
    const { previous, next } = neighbors(removed, schedule);
    if (!previous || !next || previous.destination.id === next.origin.id) return undefined;

    // Let operators remove legacy conflicts while protecting an established connection.
    if (assignmentConflict(removed, schedule)) return undefined;
    if (
        replacement &&
        replacement.departure >= previous.arrival &&
        replacement.arrival <= next.departure
    ) {
        return undefined;
    }
    return { previous, next };
}

/**
 * Помечает пересечения и разрывы между станциями в сохранённом расписании.
 * Каждый рейс сравнивается с тем, у которого самое позднее прибытие среди просмотренных.
 */
export function timelineIssues(
    schedule: readonly TrainAssignment[],
): Map<string, Set<TimelineIssue>> {
    const issues = new Map<string, Set<TimelineIssue>>();
    const byDeparture = [...schedule].sort(
        (a, b) => a.departure - b.departure || a.id.localeCompare(b.id),
    );
    let latestArrival: TrainAssignment | undefined;

    /** Добавляет замечание к рейсу и сохраняет ранее найденные замечания без дубликатов. */
    function mark(runId: string, issue: TimelineIssue) {
        const existing = issues.get(runId) ?? new Set<TimelineIssue>();
        existing.add(issue);
        issues.set(runId, existing);
    }

    for (const run of byDeparture) {
        if (latestArrival && overlaps(run, latestArrival)) {
            mark(latestArrival.id, 'overlap');
            mark(run.id, 'overlap');
        } else if (latestArrival && latestArrival.destination.id !== run.origin.id) {
            mark(run.id, 'station-gap');
        }
        if (!latestArrival || run.arrival > latestArrival.arrival) latestArrival = run;
    }
    return issues;
}

/** Проверяет пересечение рейсов, допуская отправление в момент прибытия другого рейса. */
function overlaps(left: TrainAssignment, right: TrainAssignment): boolean {
    return left.departure < right.arrival && right.departure < left.arrival;
}

/** Ищет последнее прибытие к моменту отправления и первое отправление с момента прибытия. */
function neighbors(candidate: TrainAssignment, schedule: readonly TrainAssignment[]) {
    let previous: TrainAssignment | undefined;
    let next: TrainAssignment | undefined;
    for (const run of schedule) {
        if (run.id === candidate.id) continue;
        if (run.arrival <= candidate.departure && (!previous || run.arrival > previous.arrival))
            previous = run;
        if (run.departure >= candidate.arrival && (!next || run.departure < next.departure))
            next = run;
    }
    return { previous, next };
}
