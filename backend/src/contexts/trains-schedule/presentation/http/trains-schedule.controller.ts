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
import type {
    TrainRunDetails,
    TrainRunPage,
    TrainTimelineRun,
} from '../../application/train-run.types.js';
import { TrainsScheduleService } from '../../application/trains-schedule.service.js';
import { ListTrainRunsDto } from './dto/list-train-runs.dto.js';
import {
    SaveTrainRunDto,
    TrainRunPageDto,
    TrainRunResponseDto,
    TrainTimelineRunDto,
} from './dto/train-run.dto.js';

@ApiTags('trains-schedule')
@Controller('trains-schedule')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
export class TrainsScheduleController {
    constructor(private readonly schedules: TrainsScheduleService) {}

    /** Возвращает страницу рейсов и общее число результатов по переданным фильтрам. */
    @Get()
    @ApiOkResponse({ type: TrainRunPageDto })
    getList(@Query() filters: ListTrainRunsDto): Promise<TrainRunPage> {
        return this.schedules.getList(filters);
    }

    /** Возвращает последовательность рейсов поезда с отметками о проблемах расписания. */
    @Get('timeline/:trainId')
    @ApiOkResponse({ type: [TrainTimelineRunDto] })
    @ApiNotFoundResponse()
    getTimeline(@Param('trainId', ParseUUIDPipe) trainId: string): Promise<TrainTimelineRun[]> {
        return this.schedules.getTimeline(trainId);
    }

    /** Возвращает рейс с данными поезда и всеми остановками. */
    @Get(':id')
    @ApiOkResponse({ type: TrainRunResponseDto })
    @ApiNotFoundResponse()
    getById(@Param('id', ParseUUIDPipe) id: string): Promise<TrainRunDetails> {
        return this.schedules.getById(id);
    }

    /** Принимает маршрут рейса и сохраняет его после проверки расписания поезда. */
    @Post()
    @ApiCreatedResponse({ type: TrainRunResponseDto })
    @ApiNotFoundResponse()
    @ApiConflictResponse()
    create(@Body() input: SaveTrainRunDto): Promise<TrainRunDetails> {
        return this.schedules.create(input);
    }

    /** Заменяет маршрут рейса и при необходимости назначает его другому поезду. */
    @Put(':id')
    @ApiOkResponse({ type: TrainRunResponseDto })
    @ApiNotFoundResponse()
    @ApiConflictResponse()
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() input: SaveTrainRunDto,
    ): Promise<TrainRunDetails> {
        return this.schedules.update(id, input);
    }

    /** Удаляет рейс и возвращает конфликт, если нарушится стыковка соседних рейсов. */
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    @ApiNotFoundResponse()
    @ApiConflictResponse()
    remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
        return this.schedules.remove(id);
    }
}
