import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FilmsController } from './films.controller.js';
import { FilmsService } from './films.service.js';
import { Film } from './entities/film.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Film])],
  controllers: [FilmsController],
  providers: [FilmsService],
  exports: [FilmsService, TypeOrmModule],
})
export class FilmsModule {}
