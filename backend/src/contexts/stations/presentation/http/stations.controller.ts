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
import { StationsService } from '../../application/stations.service.js';
import type { StationProps } from '../../domain/station.entity.js';
import { ListStationsDto, SaveStationDto, StationDto } from './dto/station.dto.js';

@ApiTags('stations')
@Controller('stations')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
export class StationsController {
    constructor(private readonly stations: StationsService) {}

    /** Возвращает справочник станций с поиском по части названия или кода. */
    @Get()
    @ApiOkResponse({ type: [StationDto] })
    getList(@Query() query: ListStationsDto): Promise<StationProps[]> {
        return this.stations.getList(query.search);
    }

    /** Возвращает сведения о станции по UUID из пути запроса. */
    @Get(':id')
    @ApiOkResponse({ type: StationDto })
    @ApiNotFoundResponse()
    getById(@Param('id', ParseUUIDPipe) id: string): Promise<StationProps> {
        return this.stations.getById(id);
    }

    /** Добавляет станцию в справочник и возвращает её с присвоенным UUID. */
    @Post()
    @ApiCreatedResponse({ type: StationDto })
    @ApiConflictResponse()
    create(@Body() input: SaveStationDto): Promise<StationProps> {
        return this.stations.create(input);
    }

    /** Заменяет название и код станции, сохраняя её идентификатор. */
    @Put(':id')
    @ApiOkResponse({ type: StationDto })
    @ApiNotFoundResponse()
    @ApiConflictResponse()
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() input: SaveStationDto,
    ): Promise<StationProps> {
        return this.stations.update(id, input);
    }

    /** Удаляет станцию и возвращает конфликт, если она входит в маршрут рейса. */
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    @ApiNotFoundResponse()
    @ApiConflictResponse({ description: 'Станция используется в маршруте' })
    remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
        return this.stations.remove(id);
    }
}
