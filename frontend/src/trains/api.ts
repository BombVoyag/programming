import { deleteResource, requestJson, saveJson } from '../api/http';
import type { Train, TrainInput } from './types';

const trainsUrl = '/api/trains';

/** Загружает справочник поездов для выбора в форме или на экране графика. */
export function getTrains(signal: AbortSignal): Promise<Train[]> {
    return requestJson<Train[]>(trainsUrl, { signal });
}

/** Регистрирует поезд и получает присвоенный сервером идентификатор. */
export function createTrain(input: TrainInput): Promise<Train> {
    return saveJson<Train>(trainsUrl, 'POST', input);
}

/** Обновляет номер и название поезда по его идентификатору. */
export function updateTrain(id: string, input: TrainInput): Promise<Train> {
    return saveJson<Train>(`${trainsUrl}/${encodeURIComponent(id)}`, 'PUT', input);
}

/** Запрашивает удаление поезда. Сервер проверяет наличие связанных рейсов. */
export function deleteTrain(id: string): Promise<void> {
    return deleteResource(
        `${trainsUrl}/${encodeURIComponent(id)}`,
        'application.trains.TRAIN_NOT_FOUND',
    );
}
