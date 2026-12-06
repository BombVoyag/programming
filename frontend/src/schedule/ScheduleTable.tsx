import { Fragment } from 'react';
import {
    AlertCircle,
    ArrowDown,
    ArrowRight,
    ArrowUp,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Search,
    TrainFront,
} from 'lucide-react';
import { formatScheduleTime, travelTime } from './format';
import type { RunPage, SortField, SortValue, TrainRun } from './types';

interface TableProps {
    data?: RunPage;
    loading: boolean;
    error?: string;
    filtered: boolean;
    sort: SortValue;
    page: number;
    limit: number;
    onSort: (field: SortField) => void;
    onPage: (page: number) => void;
    onLimit: (limit: number) => void;
    onOpen: (run: TrainRun) => void;
    onRetry: () => void;
    onReset: () => void;
}

/** Показывает активное направление сортировки и передаёт выбор столбца родителю. */
function SortHeader({
    field,
    label,
    sort,
    onSort,
}: {
    field: SortField;
    label: string;
    sort: SortValue;
    onSort: (field: SortField) => void;
}) {
    const active = sort.startsWith(`${field}:`);
    const descending = sort.endsWith(':desc');
    const Icon = descending ? ArrowDown : ArrowUp;

    return (
        <th scope="col" aria-sort={active ? (descending ? 'descending' : 'ascending') : undefined}>
            <button type="button" className="column-sort" onClick={() => onSort(field)}>
                {label}
                {active && <Icon aria-hidden="true" size={15} />}
            </button>
        </th>
    );
}

/** Показывает станцию и время по Москве, сохраняя исходный момент в разметке. */
function ScheduleTime({ value, station }: { value?: string | null; station?: string }) {
    const display = value ? formatScheduleTime(value) : undefined;
    return (
        <>
            <time className="schedule-time" dateTime={value ?? undefined}>
                <strong>{display?.time ?? '—'}</strong>
                {display && <span>{display.date}</span>}
            </time>
            {station && (
                <span className="station-name" title={station}>
                    {station}
                </span>
            )}
        </>
    );
}

/** Собирает сводку из первой и последней остановок и открывает карточку маршрута. */
function ScheduleRow({ run, onOpen }: { run: TrainRun; onOpen: (run: TrainRun) => void }) {
    const first = run.stops.at(0);
    const last = run.stops.at(-1);
    return (
        <tr>
            <th scope="row">
                <div className="train-cell">
                    <span className="train-number">{run.train.number}</span>
                    {run.train.name && (
                        <span className="train-name" title={run.train.name}>
                            {run.train.name}
                        </span>
                    )}
                </div>
            </th>
            <td>
                <ScheduleTime value={first?.departureAt} station={first?.station.name} />
            </td>
            <td className="direction-cell">
                <ArrowRight aria-hidden="true" size={22} />
            </td>
            <td>
                <ScheduleTime value={last?.arrivalAt} station={last?.station.name} />
            </td>
            <td className="duration-cell">
                {travelTime(first?.departureAt ?? null, last?.arrivalAt ?? null)}
            </td>
            <td className="details-cell">
                <button
                    type="button"
                    className="bare-icon route-button"
                    aria-label={`Маршрут поезда ${run.train.number}`}
                    onClick={() => onOpen(run)}
                >
                    <ChevronRight aria-hidden="true" size={22} />
                </button>
            </td>
        </tr>
    );
}

/** Показывает диапазон рейсов, крайние и соседние страницы и выбор размера выдачи. */
function Pagination({
    data,
    page,
    limit,
    loading,
    onPage,
    onLimit,
}: Pick<TableProps, 'data' | 'page' | 'limit' | 'loading' | 'onPage' | 'onLimit'>) {
    const total = data?.total ?? 0;
    const lastPage = Math.max(1, Math.ceil(total / limit));
    const visiblePages =
        lastPage <= 5
            ? Array.from({ length: lastPage }, (_, index) => index + 1)
            : [...new Set([1, page - 1, page, page + 1, lastPage])]
                  .filter((number) => number > 0 && number <= lastPage)
                  .sort((a, b) => a - b);
    const first = data?.items.length ? (page - 1) * limit + 1 : 0;
    const last = first + (data?.items.length ?? 1) - 1;
    const summary = first
        ? `${first === last ? first : `${first}–${last}`} из ${total} ${total === 1 ? 'рейса' : 'рейсов'}`
        : `0 из ${total} ${total === 1 ? 'рейса' : 'рейсов'}`;

    return (
        <div className="pagination">
            <span className="page-summary">{loading ? 'Загрузка…' : summary}</span>
            <div className="pagination-controls">
                <label className="select-control limit-control">
                    <select
                        aria-label="Рейсов на странице"
                        value={limit}
                        onChange={(event) => onLimit(Number(event.target.value))}
                    >
                        {[6, 12, 24].map((size) => (
                            <option key={size} value={size}>
                                По {size}
                            </option>
                        ))}
                    </select>
                    <ChevronDown aria-hidden="true" size={16} />
                </label>
                <nav className="page-buttons" aria-label="Страницы расписания">
                    <button
                        type="button"
                        className="page-button"
                        aria-label="Предыдущая страница"
                        disabled={page <= 1 || loading}
                        onClick={() => onPage(page - 1)}
                    >
                        <ChevronLeft size={19} aria-hidden="true" />
                    </button>
                    {visiblePages.map((number, index) => (
                        <Fragment key={number}>
                            {index > 0 && number - visiblePages[index - 1] > 1 && (
                                <span className="page-gap">…</span>
                            )}
                            <button
                                type="button"
                                className="page-button page-number"
                                aria-label={`Страница ${number}`}
                                aria-current={page === number ? 'page' : undefined}
                                disabled={loading}
                                onClick={() => onPage(number)}
                            >
                                {number}
                            </button>
                        </Fragment>
                    ))}
                    <button
                        type="button"
                        className="page-button"
                        aria-label="Следующая страница"
                        disabled={page >= lastPage || loading}
                        onClick={() => onPage(page + 1)}
                    >
                        <ChevronRight size={19} aria-hidden="true" />
                    </button>
                </nav>
            </div>
        </div>
    );
}

/** Отрисовывает страницу расписания и различает загрузку, ошибку и пустую выдачу. */
export function ScheduleTable(props: TableProps) {
    const { data, error, filtered, loading, sort, onSort, onOpen, onRetry, onReset } = props;
    const StateIcon = error ? AlertCircle : filtered ? Search : TrainFront;

    return (
        <>
            <div className="results-heading" aria-live="polite">
                <h2>Рейсы{data ? <span> · {data.total}</span> : null}</h2>
            </div>
            <div className="table-scroll">
                <table
                    className="schedule-table"
                    aria-label="Расписание рейсов"
                    aria-busy={loading}
                >
                    <colgroup>
                        <col className="train-col" />
                        <col className="departure-col" />
                        <col className="direction-cell" />
                        <col className="arrival-col" />
                        <col className="duration-cell" />
                        <col className="details-cell" />
                    </colgroup>
                    <thead>
                        <tr>
                            <SortHeader
                                field={sort.startsWith('trainName:') ? 'trainName' : 'trainNumber'}
                                label="Поезд"
                                sort={sort}
                                onSort={onSort}
                            />
                            <SortHeader
                                field="departureAt"
                                label="Отправление"
                                sort={sort}
                                onSort={onSort}
                            />
                            <th className="direction-cell" aria-label="Направление" />
                            <SortHeader
                                field="arrivalAt"
                                label="Прибытие"
                                sort={sort}
                                onSort={onSort}
                            />
                            <th className="duration-cell" scope="col">
                                В пути
                            </th>
                            <th className="details-cell" aria-label="Маршрут" />
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 4 }, (_, index) => (
                                <tr className="skeleton-row" key={index} aria-hidden="true">
                                    <td colSpan={6}>
                                        <div className="skeleton-line" />
                                    </td>
                                </tr>
                            ))
                        ) : data?.items.length ? (
                            data.items.map((run) => (
                                <ScheduleRow key={run.id} run={run} onOpen={onOpen} />
                            ))
                        ) : (
                            <tr>
                                <td colSpan={6}>
                                    <div className="table-state" role={error ? 'alert' : 'status'}>
                                        <StateIcon aria-hidden="true" size={28} />
                                        <h3>
                                            {error
                                                ? 'Не удалось загрузить рейсы'
                                                : filtered
                                                  ? 'Рейсы не найдены'
                                                  : 'Расписание пусто'}
                                        </h3>
                                        {error && <p>{error}</p>}
                                        {error ? (
                                            <button
                                                type="button"
                                                className="button secondary"
                                                onClick={onRetry}
                                            >
                                                Повторить
                                            </button>
                                        ) : filtered ? (
                                            <button
                                                type="button"
                                                className="button secondary"
                                                onClick={onReset}
                                            >
                                                Сбросить фильтры
                                            </button>
                                        ) : null}
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <Pagination {...props} />
        </>
    );
}
