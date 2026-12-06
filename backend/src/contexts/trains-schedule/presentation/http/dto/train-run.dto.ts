import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    ArrayMinSize,
    IsArray,
    IsDefined,
    IsInt,
    IsObject,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    Min,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import {
    SaveStationDto,
    StationDto,
} from '@/contexts/stations/presentation/http/dto/station.dto.js';
import { SaveTrainDto, TrainDto } from '@/contexts/trains/presentation/http/dto/train.dto.js';
import type {
    SaveTrainRunInput,
    TrainRunDetails,
    TrainRunPage,
    TrainRunStopDetails,
    TrainRunStopInput,
    TrainTimelineRun,
} from '../../../application/train-run.types.js';
import type { TimelineIssue } from '../../../domain/train-timeline.js';

const scheduleTimestampDescription =
    'Дата и время ISO 8601. Без явного смещения используется московское время.';

class TrainRunStopDto implements TrainRunStopInput {
    @ApiProperty({ example: 1, minimum: 0 })
    @IsInt()
    @Min(0)
    @Max(Number.MAX_SAFE_INTEGER)
    readonly sequence!: number;

    @ApiPropertyOptional({ format: 'uuid', description: 'ID станции из справочника' })
    @ValidateIf(
        (stop: TrainRunStopDto) => stop.stationId !== undefined || stop.station === undefined,
    )
    @IsDefined()
    @IsUUID()
    readonly stationId?: string;

    @ApiPropertyOptional({
        type: SaveStationDto,
        description: 'Данные станции для клиентов прежнего API',
    })
    @ValidateIf((stop: TrainRunStopDto) => stop.station !== undefined)
    @IsDefined()
    @IsObject()
    @ValidateNested()
    @Type(() => SaveStationDto)
    readonly station?: SaveStationDto;

    @ApiPropertyOptional({
        type: String,
        nullable: true,
        example: '2026-12-06T01:20',
        description: scheduleTimestampDescription,
    })
    @IsOptional()
    @IsString()
    readonly arrivalAt?: string | null;

    @ApiPropertyOptional({
        type: String,
        nullable: true,
        example: '2026-12-05T23:50',
        description: scheduleTimestampDescription,
    })
    @IsOptional()
    @IsString()
    readonly departureAt?: string | null;
}

export class SaveTrainRunDto implements SaveTrainRunInput {
    @ApiPropertyOptional({ format: 'uuid', description: 'ID поезда из справочника' })
    @ValidateIf((run: SaveTrainRunDto) => run.trainId !== undefined || run.train === undefined)
    @IsDefined()
    @IsUUID()
    readonly trainId?: string;

    @ApiPropertyOptional({
        type: SaveTrainDto,
        description: 'Данные поезда для клиентов прежнего API',
    })
    @ValidateIf((run: SaveTrainRunDto) => run.train !== undefined)
    @IsDefined()
    @IsObject()
    @ValidateNested()
    @Type(() => SaveTrainDto)
    readonly train?: SaveTrainDto;

    @ApiProperty({
        type: [TrainRunStopDto],
        minItems: 2,
        description: 'Для остановки передаётся stationId или station',
    })
    @IsArray()
    @ArrayMinSize(2)
    @ValidateNested({ each: true })
    @Type(() => TrainRunStopDto)
    readonly stops!: readonly TrainRunStopDto[];
}

class TrainRunStopResponseDto implements TrainRunStopDetails {
    @ApiProperty()
    readonly sequence!: number;

    @ApiProperty({ type: StationDto })
    readonly station!: StationDto;

    @ApiProperty({ type: String, format: 'date-time', nullable: true })
    readonly arrivalAt!: string | null;

    @ApiProperty({ type: String, format: 'date-time', nullable: true })
    readonly departureAt!: string | null;
}

export class TrainRunResponseDto implements TrainRunDetails {
    @ApiProperty({ format: 'uuid' })
    readonly id!: string;

    @ApiProperty({ type: TrainDto })
    readonly train!: TrainDto;

    @ApiProperty({ format: 'date' })
    readonly departureDate!: string;

    @ApiProperty({ format: 'date' })
    readonly arrivalDate!: string;

    @ApiProperty({ type: [TrainRunStopResponseDto] })
    readonly stops!: readonly TrainRunStopResponseDto[];
}

export class TrainRunPageDto implements TrainRunPage {
    @ApiProperty({ type: [TrainRunResponseDto] })
    readonly items!: readonly TrainRunResponseDto[];

    @ApiProperty()
    readonly page!: number;

    @ApiProperty()
    readonly limit!: number;

    @ApiProperty()
    readonly total!: number;
}

export class TrainTimelineRunDto extends TrainRunResponseDto implements TrainTimelineRun {
    @ApiProperty({ enum: ['overlap', 'station-gap'], isArray: true })
    readonly issues!: readonly TimelineIssue[];
}
