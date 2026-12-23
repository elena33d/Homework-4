import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Hall } from './entities/hall.entity.js';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { Seat } from './interfaces/hall.interface.js';

@Injectable()
export class HallsService {
  constructor(@InjectRepository(Hall) private readonly halls: Repository<Hall>) {}
  async create(dto: CreateHallDto): Promise<Hall> {
    try { return await this.halls.save(this.halls.create(dto)); }
    catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505')
        throw new ConflictException('Hall with this name already exists');
      throw error;
    }
  }
  findAll(): Promise<Hall[]> { return this.halls.find(); }
  exists(id: string): Promise<boolean> { return this.halls.existsBy({ id }); }
  async findOne(id: string) {
    const hall = await this.halls.findOneBy({ id });
    if (!hall) throw new NotFoundException('Hall not found');
    const seats: Seat[] = [];
    for (let row = 1; row <= hall.rows; row++)
      for (let seat = 1; seat <= hall.seatsPerRow; seat++) seats.push({ row, seat });
    return { ...hall, seats };
  }
  async remove(id: string): Promise<void> {
    const hall = await this.halls.findOneBy({ id });
    if (!hall) throw new NotFoundException('Hall not found');
    try { await this.halls.remove(hall); }
    catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23503')
        throw new ConflictException('Hall is used in existing showings');
      throw error;
    }
  }
}
