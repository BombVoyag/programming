import { defineErrorCatalog } from '../../error-catalog.js';
import { databaseInfrastructureErrors } from './database.js';

export const infrastructureErrors = defineErrorCatalog('INFRASTRUCTURE', {
    database: databaseInfrastructureErrors,
});
