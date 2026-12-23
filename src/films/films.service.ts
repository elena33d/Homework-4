import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Film } from './entities/film.entity.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';

@Injectable()
export class FilmsService {
  constructor(@InjectRepository(Film) private readonly films: Repository<Film>) {}

  create(dto: CreateFilmDto): Promise<Film> {
    return this.films.save(this.films.create(dto));
  }
  findAll(): Promise<Film[]> { return this.films.find(); }
  async exists(id: string): Promise<boolean> { return this.films.existsBy({ id }); }
  async findOne(id: string): Promise<Film> {
    const film = await this.films.findOneBy({ id });
    if (!film) throw new NotFoundException('Film not found');
    return film;
  }
  async update(id: string, dto: UpdateFilmDto): Promise<Film> {
    const film = await this.findOne(id);
    Object.assign(film, dto);
    return this.films.save(film);
  }
  async remove(id: string): Promise<void> {
    const film = await this.findOne(id);
    try { await this.films.remove(film); }
    catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23503')
        throw new ConflictException('Film is used in existing showings');
      throw error;
    }
  }
}
