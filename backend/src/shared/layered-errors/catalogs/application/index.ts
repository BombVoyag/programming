import { defineErrorCatalog } from '../../error-catalog.js';
import { stationsApplicationErrors } from './stations.js';
import { trainsApplicationErrors } from './trains.js';
import { trainsScheduleApplicationErrors } from './trains-schedule.js';

export const applicationErrors = defineErrorCatalog('APPLICATION', {
    stations: stationsApplicationErrors,
    trains: trainsApplicationErrors,
    'trains-schedule': trainsScheduleApplicationErrors,
});
