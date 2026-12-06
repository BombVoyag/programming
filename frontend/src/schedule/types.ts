import type { Station } from '../stations/types';
import type { Train } from '../trains/types';

export interface ScheduleStop {
    sequence: number;
    station: Station;
    arrivalAt: string | null;
    departureAt: string | null;
}

export interface TrainRun {
    id: string;
    train: Train;
    departureDate: string;
    arrivalDate: string;
    stops: ScheduleStop[];
}

export interface RunPage {
    items: TrainRun[];
    page: number;
    limit: number;
    total: number;
}

export interface SaveRunInput {
    trainId: string;
    stops: (Omit<ScheduleStop, 'station'> & { stationId: string })[];
}

export type TimelineIssue = 'overlap' | 'station-gap';

export interface TrainTimelineRun extends TrainRun {
    issues: TimelineIssue[];
}

export const sortFields = {
    departureAt: 'Отправление',
    arrivalAt: 'Прибытие',
    trainNumber: 'Номер поезда',
    trainName: 'Название поезда',
    origin: 'Начальная станция',
    destination: 'Конечная станция',
} as const;

export type SortField = keyof typeof sortFields;
export type SortDirection = 'asc' | 'desc';
export type SortValue = `${SortField}:${SortDirection}`;

export const emptyFilters = {
    search: '',
    departureDate: '',
    origin: '',
    destination: '',
    arrivalStation: '',
    arrivalDate: '',
};

export type RunFilters = typeof emptyFilters;
