import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
    Query,
    UsePipes,
    ValidationPipe,
} from '@nestjs/common';
import {
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiNoContentResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiTags,
} from '@nestjs/swagger';
import { TrainsService } from '../../application/trains.service.js';
import type { TrainProps } from '../../domain/train.entity.js';
import { ListTrainsDto, SaveTrainDto, TrainDto } from './dto/train.dto.js';

@ApiTags('trains')
@Controller('trains')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
export class TrainsController {
    constructor(private readonly trains: TrainsService) {}

    /** Возвращает справочник поездов с поиском по части номера или названия. */
    @Get()
    @ApiOkResponse({ type: [TrainDto] })
    getList(@Query() query: ListTrainsDto): Promise<TrainProps[]> {
        return this.trains.getList(query.search);
    }

    /** Возвращает сведения о поезде по UUID из пути запроса. */
    @Get(':id')
    @ApiOkResponse({ type: TrainDto })
    @ApiNotFoundResponse()
    getById(@Param('id', ParseUUIDPipe) id: string): Promise<TrainProps> {
        return this.trains.getById(id);
    }

    /** Добавляет поезд в справочник и возвращает его с присвоенным UUID. */
    @Post()
    @ApiCreatedResponse({ type: TrainDto })
    @ApiConflictResponse()
    create(@Body() input: SaveTrainDto): Promise<TrainProps> {
        return this.trains.create(input);
    }

    /** Заменяет номер и название поезда, сохраняя его идентификатор. */
    @Put(':id')
    @ApiOkResponse({ type: TrainDto })
    @ApiNotFoundResponse()
    @ApiConflictResponse()
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() input: SaveTrainDto,
    ): Promise<TrainProps> {
        return this.trains.update(id, input);
    }

    /** Удаляет поезд и возвращает конфликт, если у него есть рейсы. */
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    @ApiNotFoundResponse()
    @ApiConflictResponse({ description: 'У поезда есть рейсы' })
    remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
        return this.trains.remove(id);
    }
}
