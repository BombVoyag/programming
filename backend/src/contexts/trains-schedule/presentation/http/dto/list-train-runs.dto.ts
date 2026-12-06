import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsDateString,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Matches,
    Max,
    Min,
} from 'class-validator';
import { trainRunSortFields } from '../../../application/train-run.types.js';
import type {
    ListTrainRunsQuery,
    TrainRunSortDirection,
    TrainRunSortField,
} from '../../../application/train-run.types.js';

const localDate = /^(?!0000)\d{4}-\d{2}-\d{2}$/;
const pageLimit = 100;

export class ListTrainRunsDto implements ListTrainRunsQuery {
    @ApiPropertyOptional({ default: 1, minimum: 1 })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(Math.floor(Number.MAX_SAFE_INTEGER / pageLimit))
    readonly page = 1;

    @ApiPropertyOptional({ default: 20, minimum: 1, maximum: pageLimit })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(pageLimit)
    readonly limit = 20;

    @ApiPropertyOptional({ description: 'Часть номера или названия поезда' })
    @IsOptional()
    @IsString()
    @Matches(/\S/)
    readonly search?: string;

    @ApiPropertyOptional({ enum: [...trainRunSortFields], default: 'departureAt' })
    @IsOptional()
    @IsIn([...trainRunSortFields])
    readonly sortBy?: TrainRunSortField;

    @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
    @IsOptional()
    @IsIn(['asc', 'desc'])
    readonly sortDirection?: TrainRunSortDirection;

    @ApiPropertyOptional({ description: 'Часть названия поезда' })
    @IsOptional()
    @IsString()
    @Matches(/\S/)
    readonly trainName?: string;

    @ApiPropertyOptional({ description: 'Часть номера поезда' })
    @IsOptional()
    @IsString()
    @Matches(/\S/)
    readonly trainNumber?: string;

    @ApiPropertyOptional({ description: 'Часть названия начальной станции' })
    @IsOptional()
    @IsString()
    @Matches(/\S/)
    readonly origin?: string;

    @ApiPropertyOptional({ description: 'Часть названия конечной станции' })
    @IsOptional()
    @IsString()
    @Matches(/\S/)
    readonly destination?: string;

    @ApiPropertyOptional({ description: 'Часть названия любой станции прибытия в рейсе' })
    @IsOptional()
    @IsString()
    @Matches(/\S/)
    readonly arrivalStation?: string;

    @ApiPropertyOptional({
        format: 'date',
        description: 'Дата отправления с начальной станции по московскому времени',
    })
    @IsOptional()
    @Matches(localDate)
    @IsDateString({ strict: true })
    readonly departureDate?: string;

    @ApiPropertyOptional({
        format: 'date',
        description: 'Дата прибытия на arrivalStation или конечную станцию по московскому времени',
    })
    @IsOptional()
    @Matches(localDate)
    @IsDateString({ strict: true })
    readonly arrivalDate?: string;
}
