import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Film } from '../films/entities/film.entity.js';
import { Hall } from '../halls/entities/hall.entity.js';
import { Showing } from '../showings/entities/showing.entity.js';
import { Booking } from '../bookings/entities/booking.entity.js';
import { BookingSeat } from '../bookings/entities/booking-seat.entity.js';
import { InitialSchema1710000000000 } from './migrations/1710000000000-InitialSchema.js';
import { User } from '../users/entities/user.entity.js';
import { RefreshToken } from '../auth/entities/refresh-token.entity.js';
import { AddAuth1720000000000 } from './migrations/1720000000000-AddAuth.js';
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME, password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE, entities: [Film, Hall, Showing, Booking, BookingSeat, User, RefreshToken],
  migrations: [InitialSchema1710000000000, AddAuth1720000000000], synchronize: false, uuidExtension: 'pgcrypto',
});
