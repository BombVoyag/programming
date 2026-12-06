import { Module } from '@nestjs/common';
import { DatabaseModule } from '@/shared/infrastructure/database/database.module.js';
import { TRAIN_REPOSITORY } from './application/ports/repositories/train-repository.port.js';
import type { TrainRepository } from './application/ports/repositories/train-repository.port.js';
import { TrainsService } from './application/trains.service.js';
import { KnexTrainRepository } from './infrastructure/persistence/knex-train.repository.js';
import { TrainsController } from './presentation/http/trains.controller.js';

@Module({
    imports: [DatabaseModule],
    providers: [
        { provide: TRAIN_REPOSITORY, useClass: KnexTrainRepository },
        {
            provide: TrainsService,
            inject: [TRAIN_REPOSITORY],
            useFactory: (repository: TrainRepository) => new TrainsService(repository),
        },
    ],
    controllers: [TrainsController],
    exports: [TrainsService],
})
export class TrainsModule {}
