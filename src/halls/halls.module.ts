import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HallsController } from './halls.controller.js';
import { HallsService } from './halls.service.js';
import { Hall } from './entities/hall.entity.js';
@Module({ imports: [TypeOrmModule.forFeature([Hall])], controllers: [HallsController], providers: [HallsService], exports: [HallsService, TypeOrmModule] })
export class HallsModule {}
