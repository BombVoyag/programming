import { ArrowRight, ChevronRight, TriangleAlert } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useDirectory } from '../components/useDirectory';
import type { Directory } from '../components/useDirectory';
import { TrainSelect } from '../trains/TrainSelect';
import type { Train } from '../trains/types';
import { getTimeline } from './api';
import { formatScheduleTime } from './format';
import type { TimelineIssue, TrainRun, TrainTimelineRun } from './types';

const emptyTimelineFilters = {
    fromDate: '',
    toDate: '',
    origin: '',
    destination: '',
    issuesOnly: false,
};

const issueLabels: Record<TimelineIssue, string> = {
    overlap: 'Пересечение по времени',
    'station-gap': 'Разрыв маршрута',
};

type TimelineFilters = typeof emptyTimelineFilters;

interface TimelinePageProps {
    directory: Directory<Train>;
    trainId: string;
    revision: number;
    onSelectTrain: (id: string) => void;
    onOpenRun: (run: TrainRun) => void;
}

/** Показывает хронологию выбранного поезда и фильтры по датам, станциям и конфликтам. */
export function TimelinePage({
    directory,
    trainId,
    revision,
    onSelectTrain,
    onOpenRun,
}: TimelinePageProps) {
    const [filters, setFilters] = useState<TimelineFilters>(emptyTimelineFilters);
    const train = directory.items.find((entry) => entry.id === trainId);
    const hasFilters = Object.values(filters).some(Boolean);

    return (
        <section className="schedule-card timeline-card" aria-label="График поездов">
            <div className="timeline-filters">
                <TrainSelect trains={directory.items} value={trainId} onChange={onSelectTrain} />
                <label className="field">
                    <span>Отправление с</span>
                    <input
                        type="date"
                        value={filters.fromDate}
                        max={filters.toDate || undefined}
                        onInput={(event) =>
                            setFilters({ ...filters, fromDate: event.currentTarget.value })
                        }
                    />
                </label>
                <label className="field">
                    <span>Отправление по</span>
                    <input
                        type="date"
                        value={filters.toDate}
                        min={filters.fromDate || undefined}
                        onInput={(event) =>
                            setFilters({ ...filters, toDate: event.currentTarget.value })
                        }
                    />
                </label>
                <label className="field">
                    <span>Начальная станция</span>
                    <input
                        value={filters.origin}
                        onChange={(event) => setFilters({ ...filters, origin: event.target.value })}
                    />
                </label>
                <label className="field">
                    <span>Конечная станция</span>
                    <input
                        value={filters.destination}
                        onChange={(event) =>
                            setFilters({ ...filters, destination: event.target.value })
                        }
                    />
                </label>
            </div>
            <div className="timeline-filter-options">
                <label className="timeline-check">
                    <input
                        type="checkbox"
                        checked={filters.issuesOnly}
                        onChange={(event) =>
                            setFilters({ ...filters, issuesOnly: event.target.checked })
                        }
                    />
                    Только с конфликтами
                </label>
                {hasFilters && (
                    <button
                        className="text-button"
                        type="button"
                        onClick={() => setFilters(emptyTimelineFilters)}
                    >
                        Сбросить фильтры
                    </button>
                )}
            </div>
            {directory.loading && (
                <p className="timeline-status" role="status">
                    Загрузка поездов…
                </p>
            )}
            {directory.error && (
                <div className="timeline-status">
                    <p className="form-error" role="alert">
                        {directory.error}
                    </p>
                    <button className="button secondary" type="button" onClick={directory.reload}>
                        Повторить загрузку
                    </button>
                </div>
            )}
            {!directory.loading && !directory.error && !train && (
                <p className="timeline-status">
                    Добавьте поезд в справочник, чтобы составить его график.
                </p>
            )}
            {train && (
                <TimelineRuns
                    key={`${train.id}:${revision}`}
                    train={train}
                    filters={filters}
                    onOpenRun={onOpenRun}
                />
            )}
        </section>
    );
}

/** Загружает рейсы одного поезда и применяет фильтры к полученному списку на клиенте. */
function TimelineRuns({
    train,
    filters,
    onOpenRun,
}: {
    train: Train;
    filters: TimelineFilters;
    onOpenRun: (run: TrainRun) => void;
}) {
    // Стабильный загрузчик позволяет применять фильтры к уже полученным рейсам.
    const load = useCallback((signal: AbortSignal) => getTimeline(train.id, signal), [train.id]);
    const state = useDirectory(load, true);
    const origin = filters.origin.trim().toLowerCase();
    const destination = filters.destination.trim().toLowerCase();
    const visible = state.items.filter(
        (run) =>
            (!filters.issuesOnly || run.issues.length > 0) &&
            (!filters.fromDate || run.departureDate >= filters.fromDate) &&
            (!filters.toDate || run.departureDate <= filters.toDate) &&
            (!origin || run.stops[0]?.station.name.toLowerCase().includes(origin)) &&
            (!destination || run.stops.at(-1)?.station.name.toLowerCase().includes(destination)),
    );

    if (state.loading)
        return (
            <p className="timeline-status" role="status">
                Загрузка графика…
            </p>
        );
    if (state.error)
        return (
            <div className="timeline-status">
                <p className="form-error" role="alert">
                    {state.error}
                </p>
                <button type="button" className="button secondary" onClick={state.reload}>
                    Повторить загрузку
                </button>
            </div>
        );

    return (
        <>
            <div className="timeline-heading">
                <h2>
                    {train.number}
                    {train.name && ` · ${train.name}`}
                </h2>
                <p aria-live="polite">
                    Рейсы · {visible.length}
                    {visible.length !== state.items.length && ` из ${state.items.length}`}
                </p>
            </div>
            {visible.length ? (
                <ol className="timeline-runs">
                    {visible.map((run) => (
                        <TimelineRow key={run.id} run={run} onOpen={() => onOpenRun(run)} />
                    ))}
                </ol>
            ) : (
                <p className="timeline-status">
                    {state.items.length
                        ? 'По этим фильтрам рейсов нет.'
                        : 'У поезда пока нет рейсов.'}
                </p>
            )}
        </>
    );
}

/** Показывает станции отправления и прибытия с отметками конфликтов из API. */
function TimelineRow({ run, onOpen }: { run: TrainTimelineRun; onOpen: () => void }) {
    const first = run.stops[0];
    const last = run.stops.at(-1);
    return (
        <li className="timeline-run">
            <button type="button" className="timeline-row" onClick={onOpen}>
                <TimelineEndpoint
                    label="Отправление"
                    station={first?.station.name}
                    at={first?.departureAt}
                />
                <ArrowRight className="timeline-arrow" size={19} aria-hidden="true" />
                <TimelineEndpoint
                    label="Прибытие"
                    station={last?.station.name}
                    at={last?.arrivalAt}
                />
                <ChevronRight className="timeline-chevron" size={19} aria-hidden="true" />
                {run.issues.length > 0 && (
                    <span className="timeline-issues">
                        {run.issues.map((issue) => (
                            <span className="timeline-issue" key={issue}>
                                <TriangleAlert size={14} aria-hidden="true" />
                                {issueLabels[issue]}
                            </span>
                        ))}
                    </span>
                )}
            </button>
        </li>
    );
}

/** Показывает станцию и московское время для отправления или прибытия. */
function TimelineEndpoint({
    label,
    station,
    at,
}: {
    label: string;
    station?: string;
    at?: string | null;
}) {
    const display = at ? formatScheduleTime(at) : undefined;
    return (
        <span className="timeline-endpoint">
            <span className="timeline-label">{label}</span>
            {display && (
                <time dateTime={at ?? undefined}>
                    <strong>{display.time}</strong> {display.date}
                </time>
            )}
            <span className="timeline-location">{station ?? '—'}</span>
        </span>
    );
}
