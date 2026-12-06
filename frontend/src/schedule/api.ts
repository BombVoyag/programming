import { deleteResource, requestJson, saveJson } from '../api/http';
import type {
    RunFilters,
    RunPage,
    SaveRunInput,
    SortValue,
    TrainRun,
    TrainTimelineRun,
} from './types';

const runsUrl = '/api/trains-schedule';

/** Собирает параметры серверной пагинации и сортировки, пропуская пустые фильтры. */
export function scheduleQuery(
    filters: RunFilters,
    sort: SortValue,
    page: number,
    limit: number,
): string {
    const [sortBy, sortDirection] = sort.split(':');
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortDirection,
    });

    for (const [field, value] of Object.entries(filters)) {
        const text = value.trim();
        if (text) params.set(field, text);
    }
    return params.toString();
}

/** Загружает страницу расписания вместе с общим числом подходящих рейсов. */
export function getRuns(query: string, signal: AbortSignal): Promise<RunPage> {
    return requestJson<RunPage>(`${runsUrl}?${query}`, { signal });
}

/** Создаёт рейс со ссылками на поезд и станции из справочников. */
export function createRun(input: SaveRunInput): Promise<TrainRun> {
    return saveJson<TrainRun>(runsUrl, 'POST', input);
}

/** Заменяет данные существующего рейса, включая полный маршрут. */
export function updateRun(id: string, input: SaveRunInput): Promise<TrainRun> {
    return saveJson<TrainRun>(`${runsUrl}/${encodeURIComponent(id)}`, 'PUT', input);
}

/** Запрашивает рейсы одного поезда и обнаруженные сервером конфликты. */
export function getTimeline(trainId: string, signal: AbortSignal): Promise<TrainTimelineRun[]> {
    return requestJson<TrainTimelineRun[]>(`${runsUrl}/timeline/${encodeURIComponent(trainId)}`, {
        signal,
    });
}

/** Удаляет рейс и допускает повтор запроса, если рейс уже удалён. */
export function deleteRun(id: string): Promise<void> {
    return deleteResource(
        `${runsUrl}/${encodeURIComponent(id)}`,
        'application.trains-schedule.RUN_NOT_FOUND',
    );
}
