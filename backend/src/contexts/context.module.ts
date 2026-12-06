import { Module } from '@nestjs/common';
import { StationsModule } from './stations/stations.module.js';
import { TrainsModule } from './trains/trains.module.js';
import { TrainsScheduleModule } from './trains-schedule/trains-schedule.module.js';

@Module({
    imports: [TrainsScheduleModule, StationsModule, TrainsModule],
})
export class ContextModule {}
