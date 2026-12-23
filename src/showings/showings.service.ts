import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FilmsService } from '../films/films.service.js';
import { HallsService } from '../halls/halls.service.js';
import { Showing } from './entities/showing.entity.js';
import { BookingSeat } from '../bookings/entities/booking-seat.entity.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';

@Injectable()
export class ShowingsService {
  constructor(
    @InjectRepository(Showing) private readonly showings: Repository<Showing>,
    @InjectRepository(BookingSeat) private readonly bookingSeats: Repository<BookingSeat>,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}
  async create(dto: CreateShowingDto): Promise<Showing> {
    if (!(await this.filmsService.exists(dto.filmId))) throw new BadRequestException(`Film with id ${dto.filmId} not found`);
    if (!(await this.hallsService.exists(dto.hallId))) throw new BadRequestException(`Hall with id ${dto.hallId} not found`);
    const startsAt = new Date(dto.startsAt);
    if (!Number.isFinite(startsAt.getTime())) throw new BadRequestException('startsAt must be a valid ISO 8601 date');
    if (startsAt.getTime() <= Date.now()) throw new BadRequestException('startsAt must not be in the past');
    return this.showings.save(this.showings.create({ ...dto, startsAt }));
  }
  async findAll(filmId?: string, date?: string, page = 1, limit = 20, sort: 'asc' | 'desc' = 'asc') {
    const qb = this.showings.createQueryBuilder('showing')
      .leftJoinAndSelect('showing.film', 'film')
      .leftJoinAndSelect('showing.hall', 'hall');
    if (filmId) qb.andWhere('showing.filmId = :filmId', { filmId });
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(start.getTime() + 86400000);
      qb.andWhere('showing.startsAt >= :start AND showing.startsAt < :end', { start, end });
    }
    const total = await qb.getCount();
    const rows = await qb.orderBy('showing.startsAt', sort.toUpperCase() as 'ASC' | 'DESC')
      .addOrderBy('showing.id', 'ASC')
      .skip((page - 1) * limit).take(limit).getMany();
    return { items: rows.map(s => ({ id: s.id, filmTitle: s.film.title, hallName: s.hall.name, startsAt: s.startsAt, price: s.price })), total, page, limit };
  }
  async findOne(id: string) {
    const s = await this.showings.findOne({ where: { id }, relations: { film: true, hall: true } });
    if (!s) throw new NotFoundException('Showing not found');
    return { id: s.id, filmTitle: s.film.title, hallName: s.hall.name, startsAt: s.startsAt, price: s.price };
  }
  async getEntity(id: string): Promise<Showing> {
    const s = await this.showings.findOne({ where: { id }, relations: { hall: true } });
    if (!s) throw new NotFoundException('Showing not found');
    return s;
  }
  async getSeats(id: string) {
    const showing = await this.getEntity(id);
    const booked = await this.bookingSeats.find({ where: { showingId: id } });
    const set = new Set(booked.map(s => `${s.row}:${s.seat}`));
    const seats = [];
    for (let row = 1; row <= showing.hall.rows; row++)
      for (let seat = 1; seat <= showing.hall.seatsPerRow; seat++)
        seats.push({ row, seat, isBooked: set.has(`${row}:${seat}`) });
    return seats;
  }
}
