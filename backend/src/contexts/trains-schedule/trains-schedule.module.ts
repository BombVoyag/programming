import { Module } from '@nestjs/common';
import { StationsService } from '@/contexts/stations/application/stations.service.js';
import { StationsModule } from '@/contexts/stations/stations.module.js';
import { TrainsService } from '@/contexts/trains/application/trains.service.js';
import { TrainsModule } from '@/contexts/trains/trains.module.js';
import type { Transaction } from '@/shared/application/ports/services/transaction/transaction.port.js';
import { DatabaseModule } from '@/shared/infrastructure/database/database.module.js';
import { TRANSACTION } from '@/shared/tokens.js';
import { TRAIN_RUN_REPOSITORY } from './application/ports/repositories/train-run-repository.port.js';
import type { TrainRunRepository } from './application/ports/repositories/train-run-repository.port.js';
import { TrainsScheduleService } from './application/trains-schedule.service.js';
import { KnexTrainRunRepository } from './infrastructure/persistence/knex-train-run.repository.js';
import { TrainsScheduleController } from './presentation/http/trains-schedule.controller.js';

@Module({
    imports: [DatabaseModule, StationsModule, TrainsModule],
    providers: [
        { provide: TRAIN_RUN_REPOSITORY, useClass: KnexTrainRunRepository },
        {
            provide: TrainsScheduleService,
            inject: [TRAIN_RUN_REPOSITORY, StationsService, TrainsService, TRANSACTION],
            useFactory: (
                repository: TrainRunRepository,
                stations: StationsService,
                trains: TrainsService,
                transaction: Transaction,
            ) => new TrainsScheduleService(repository, stations, trains, transaction),
        },
    ],
    controllers: [TrainsScheduleController],
})
export class TrainsScheduleModule {}
