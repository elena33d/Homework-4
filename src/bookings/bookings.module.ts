import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { Booking } from './entities/booking.entity.js';
import { BookingSeat } from './entities/booking-seat.entity.js';
import { ShowingsModule } from '../showings/showings.module.js';
@Module({ imports: [TypeOrmModule.forFeature([Booking, BookingSeat]), ShowingsModule], controllers: [BookingsController], providers: [BookingsService], exports: [BookingsService] })
export class BookingsModule {}
