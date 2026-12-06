import { deleteResource, requestJson, saveJson } from '../api/http';
import type { Station, StationInput } from './types';

const stationsUrl = '/api/stations';

/** Загружает справочник станций с возможностью отмены запроса. */
export function getStations(signal: AbortSignal): Promise<Station[]> {
    return requestJson<Station[]>(stationsUrl, { signal });
}

/** Регистрирует станцию и получает присвоенный сервером идентификатор. */
export function createStation(input: StationInput): Promise<Station> {
    return saveJson<Station>(stationsUrl, 'POST', input);
}

/** Обновляет название и код станции по её идентификатору. */
export function updateStation(id: string, input: StationInput): Promise<Station> {
    return saveJson<Station>(`${stationsUrl}/${encodeURIComponent(id)}`, 'PUT', input);
}

/** Запрашивает удаление станции. Сервер проверяет, используется ли она в рейсах. */
export function deleteStation(id: string): Promise<void> {
    return deleteResource(
        `${stationsUrl}/${encodeURIComponent(id)}`,
        'application.stations.STATION_NOT_FOUND',
    );
}
