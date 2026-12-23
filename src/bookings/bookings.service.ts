import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { ShowingsService } from '../showings/showings.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { Role } from '../users/entities/user.entity.js';
import { MyBookingDto } from './dto/my-booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { Booking } from './entities/booking.entity.js';
import { BookingSeat } from './entities/booking-seat.entity.js';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly showingsService: ShowingsService,
  ) {}
  findAll() { return this.bookings.find({ relations: { seats: true } }); }
  async findMine(userId: string): Promise<MyBookingDto[]> {
    const bookings = await this.bookings.find({
      where: { userId },
      relations: { seats: true, showing: { film: true, hall: true } },
      order: { createdAt: 'DESC' },
    });
    return bookings.map((booking) => MyBookingDto.from(booking));
  }
  async findByShowing(showingId: string) {
    await this.showingsService.getEntity(showingId);
    return this.bookings.find({ where: { showingId }, relations: { seats: true } });
  }
  async create(userId: string, showingId: string, dto: CreateBookingDto) {
    const showing = await this.showingsService.getEntity(showingId);
    for (const { row, seat } of dto.seats) {
      if (row > showing.hall.rows || seat > showing.hall.seatsPerRow)
        throw new BadRequestException(`Seat row ${row}, seat ${seat} does not exist in the hall`);
    }
    try {
      return await this.dataSource.transaction(async manager => {
        const booking = manager.create(Booking, { userId, showingId, totalPrice: showing.price * dto.seats.length });
        await manager.save(booking);
        const seats = dto.seats.map(({ row, seat }) => manager.create(BookingSeat, { bookingId: booking.id, showingId, row, seat }));
        await manager.save(seats);
        return { ...booking, seats };
      });
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505')
        throw new ConflictException('One or more seats are already booked');
      throw error;
    }
  }
  async remove(id: string, user: AuthUser): Promise<void> {
    const booking = await this.bookings.findOneBy({ id });
    if (!booking) throw new NotFoundException('Booking not found');
    // перевірка власника тут, а не в guard: потрібен запит до бази
    if (user.role !== Role.Admin && booking.userId !== user.id) {
      throw new ForbiddenException('This booking belongs to another user');
    }
    await this.bookings.remove(booking);
  }
}
