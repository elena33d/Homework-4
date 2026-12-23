import { ApiProperty } from '@nestjs/swagger';
import { ShowingListItemDto } from '../../showings/dto/showings-page-response.dto.js';
import type { Booking } from '../entities/booking.entity.js';

export class MySeatDto {
  @ApiProperty() row!: number;
  @ApiProperty() seat!: number;
}

export class MyBookingDto {
  @ApiProperty() id!: string;
  @ApiProperty() totalPrice!: number;
  @ApiProperty() createdAt!: Date;
  @ApiProperty({ type: [MySeatDto] }) seats!: MySeatDto[];
  @ApiProperty({ type: ShowingListItemDto }) showing!: ShowingListItemDto;

  static from(booking: Booking): MyBookingDto {
    const { showing } = booking;
    return {
      id: booking.id,
      totalPrice: booking.totalPrice,
      createdAt: booking.createdAt,
      seats: booking.seats.map(({ row, seat }) => ({ row, seat })),
      showing: {
        id: showing.id,
        filmTitle: showing.film.title,
        hallName: showing.hall.name,
        startsAt: showing.startsAt,
        price: showing.price,
      },
    };
  }
}
