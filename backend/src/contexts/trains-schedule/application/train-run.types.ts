import type { StationInput, StationProps } from '@/contexts/stations/domain/station.entity.js';
import type { TrainInput, TrainProps } from '@/contexts/trains/domain/train.entity.js';
import type { ScheduledStopProps } from '../domain/scheduled-stop.vo.js';
import type { TimelineIssue } from '../domain/train-timeline.js';

export interface TrainRunStopInput extends Omit<ScheduledStopProps, 'stationId'> {
    readonly stationId?: string;
    readonly station?: StationInput;
}

export interface SaveTrainRunInput {
    readonly trainId?: string;
    readonly train?: TrainInput;
    readonly stops: readonly TrainRunStopInput[];
}

export interface TrainRunStopDetails {
    readonly sequence: number;
    readonly station: StationProps;
    readonly arrivalAt: string | null;
    readonly departureAt: string | null;
}

export interface TrainRunDetails {
    readonly id: string;
    readonly train: TrainProps;
    readonly departureDate: string;
    readonly arrivalDate: string;
    readonly stops: readonly TrainRunStopDetails[];
}

export interface TrainTimelineRun extends TrainRunDetails {
    readonly issues: readonly TimelineIssue[];
}

export const trainRunSortFields = [
    'departureAt',
    'arrivalAt',
    'trainNumber',
    'trainName',
    'origin',
    'destination',
] as const;

export type TrainRunSortField = (typeof trainRunSortFields)[number];
export type TrainRunSortDirection = 'asc' | 'desc';

export interface ListTrainRunsQuery {
    readonly page: number;
    readonly limit: number;
    readonly search?: string;
    readonly sortBy?: TrainRunSortField;
    readonly sortDirection?: TrainRunSortDirection;
    readonly trainName?: string;
    readonly trainNumber?: string;
    readonly origin?: string;
    readonly destination?: string;
    readonly arrivalStation?: string;
    readonly departureDate?: string;
    readonly arrivalDate?: string;
}

export interface TrainRunPage {
    readonly items: readonly TrainRunDetails[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
}
