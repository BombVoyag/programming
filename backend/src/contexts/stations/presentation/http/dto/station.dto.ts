import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';
import type { StationInput, StationProps } from '../../../domain/station.entity.js';

export class SaveStationDto implements StationInput {
    @ApiProperty({ example: 'Тверь' })
    @IsString()
    @Matches(/\S/, { message: 'Укажите название станции' })
    readonly name!: string;

    @ApiPropertyOptional({ type: String, example: '0002', nullable: true })
    @IsOptional()
    @IsString()
    readonly code?: string | null;
}

export class StationDto implements StationProps {
    @ApiProperty({ format: 'uuid' })
    readonly id!: string;

    @ApiProperty({ example: 'Тверь' })
    readonly name!: string;

    @ApiPropertyOptional({ example: '0002' })
    readonly code?: string;
}

export class ListStationsDto {
    @ApiPropertyOptional({ description: 'Часть названия или кода станции' })
    @IsOptional()
    @IsString()
    readonly search?: string;
}
