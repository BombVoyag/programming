import { defineErrorCatalog } from '../../error-catalog.js';
import { stationsDomainErrors } from './stations.js';
import { trainsDomainErrors } from './trains.js';
import { trainsScheduleDomainErrors } from './trains-schedule.js';

export const domainErrors = defineErrorCatalog('DOMAIN', {
    stations: stationsDomainErrors,
    trains: trainsDomainErrors,
    'trains-schedule': trainsScheduleDomainErrors,
});
