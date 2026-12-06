import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/shared/infrastructure/database/database.module.js';
import { STATION_REPOSITORY } from './application/ports/repositories/station-repository.port.js';
import type { StationRepository } from './application/ports/repositories/station-repository.port.js';
import { StationsService } from './application/stations.service.js';
import { KnexStationRepository } from './infrastructure/persistence/knex-station.repository.js';
import { StationsController } from './presentation/http/stations.controller.js';

@Module({
    imports: [DatabaseModule],
    providers: [
        { provide: STATION_REPOSITORY, useClass: KnexStationRepository },
        {
            provide: StationsService,
            inject: [STATION_REPOSITORY],
            useFactory: (repository: StationRepository) => new StationsService(repository),
        },
    ],
    controllers: [StationsController],
    exports: [StationsService],
})
export class StationsModule {}
