import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';
import type { TrainInput, TrainProps } from '../../../domain/train.entity.js';

export class SaveTrainDto implements TrainInput {
    @ApiProperty({ example: '001А' })
    @IsString()
    @Matches(/\S/, { message: 'Укажите номер поезда' })
    readonly number!: string;

    @ApiPropertyOptional({ type: String, example: 'Северный экспресс', nullable: true })
    @IsOptional()
    @IsString()
    readonly name?: string | null;
}

export class TrainDto implements TrainProps {
    @ApiProperty({ format: 'uuid' })
    readonly id!: string;

    @ApiProperty({ example: '001А' })
    readonly number!: string;

    @ApiPropertyOptional({ example: 'Северный экспресс' })
    readonly name?: string;
}

export class ListTrainsDto {
    @ApiPropertyOptional({ description: 'Часть номера или названия поезда' })
    @IsOptional()
    @IsString()
    readonly search?: string;
}
