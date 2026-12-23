import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';

import { CreateShowingDto } from './dto/create-showing.dto.js';
import { FindShowingsQueryDto } from './dto/find-showings-query.dto.js';
import { ShowingsPageResponseDto } from './dto/showings-page-response.dto.js';
import { ShowingsService } from './showings.service.js';
import { AdminOnly } from '../auth/decorators/api-access.decorators.js';
import { Public } from '../auth/decorators/public.decorator.js';

@ApiTags('Showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly showingsService: ShowingsService) {}

  @AdminOnly()
  @Post()
  @ApiOperation({ summary: 'Create a showing' })
  @ApiCreatedResponse({ description: 'Showing created' })
  @ApiBadRequestResponse({
    description:
      'Film/hall not found, invalid or past startsAt, or invalid price',
  })
  create(@Body() dto: CreateShowingDto) {
    return this.showingsService.create(dto);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List showings (optionally by film and/or day)' })
  @ApiQuery({ name: 'filmId', required: false })
  @ApiQuery({ name: 'date', required: false, example: '2027-12-20' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'sort', required: false, enum: ['asc', 'desc'] })
  @ApiOkResponse({ type: ShowingsPageResponseDto, description: 'Paginated showings with film and hall names' })
  @ApiBadRequestResponse({ description: 'date is not in YYYY-MM-DD format' })
  findAll(@Query() query: FindShowingsQueryDto) {
    return this.showingsService.findAll(query.filmId, query.date, query.page, query.limit, query.sort);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a showing' })
  @ApiOkResponse({ description: 'Showing with film title and hall name' })
  @ApiNotFoundResponse({ description: 'Showing not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.showingsService.findOne(id);
  }

  @Public()
  @Get(':id/seats')
  @ApiOperation({ summary: 'Seat map of the showing with booked flags' })
  @ApiOkResponse({ description: 'Array of { row, seat, isBooked }' })
  @ApiNotFoundResponse({ description: 'Showing not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID' })
  getSeats(@Param('id', ParseUUIDPipe) id: string) {
    return this.showingsService.getSeats(id);
  }
}
