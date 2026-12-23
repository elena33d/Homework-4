import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Showing } from './entities/showing.entity.js';
import { ShowingsController } from './showings.controller.js';
import { ShowingsService } from './showings.service.js';
import { FilmsModule } from '../films/films.module.js';
import { HallsModule } from '../halls/halls.module.js';
import { BookingSeat } from '../bookings/entities/booking-seat.entity.js';
@Module({ imports: [TypeOrmModule.forFeature([Showing, BookingSeat]), FilmsModule, HallsModule], controllers: [ShowingsController], providers: [ShowingsService], exports: [ShowingsService, TypeOrmModule] })
export class ShowingsModule {}
