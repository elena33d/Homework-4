import 'reflect-metadata';
import { DataSource } from 'typeorm';
import bcrypt from 'bcrypt';
import { validate } from './config/env.validation.js';
import { BCRYPT_ROUNDS } from './auth/auth.service.js';
import { Role, User } from './users/entities/user.entity.js';
import dataSource from './database/data-source.js';
import { Film } from './films/entities/film.entity.js';
import { Hall } from './halls/entities/hall.entity.js';
import { Showing } from './showings/entities/showing.entity.js';
import { Booking } from './bookings/entities/booking.entity.js';
import { BookingSeat } from './bookings/entities/booking-seat.entity.js';

async function seed() {
  const env = validate(process.env);
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required for seeding');
  const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  await dataSource.initialize();
  try {
    const usersRepo = dataSource.getRepository(User);
    let admin = await usersRepo.findOneBy({ email: adminEmail });
    if (!admin) {
      admin = usersRepo.create({ email: adminEmail, passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, BCRYPT_ROUNDS), role: Role.Admin });
    }
    admin.role = Role.Admin;
    await usersRepo.save(admin);
    const filmsRepo = dataSource.getRepository(Film);
    const hallsRepo = dataSource.getRepository(Hall);
    const showingsRepo = dataSource.getRepository(Showing);
    const bookingsRepo = dataSource.getRepository(Booking);
    const seatsRepo = dataSource.getRepository(BookingSeat);
    const film1 = await filmsRepo.findOneBy({ title: 'Interstellar' }) ?? await filmsRepo.save(filmsRepo.create({ title: 'Interstellar', durationMinutes: 169, releaseYear: 2014 }));
    const film2 = await filmsRepo.findOneBy({ title: 'Dune' }) ?? await filmsRepo.save(filmsRepo.create({ title: 'Dune', durationMinutes: 155, releaseYear: 2021 }));
    const hall1 = await hallsRepo.findOneBy({ name: 'Hall 1' }) ?? await hallsRepo.save(hallsRepo.create({ name: 'Hall 1', rows: 5, seatsPerRow: 8 }));
    const hall2 = await hallsRepo.findOneBy({ name: 'Hall 2' }) ?? await hallsRepo.save(hallsRepo.create({ name: 'Hall 2', rows: 6, seatsPerRow: 10 }));
    const schedule = [
      [film1, hall1, '2030-06-15T18:00:00Z', 12500],
      [film2, hall2, '2030-06-16T19:00:00Z', 11000],
      [film1, hall2, '2030-06-17T17:00:00Z', 10000],
      [film2, hall1, '2030-06-18T20:00:00Z', 13000],
    ] as const;
    let seededShowingId = '';
    for (const [film, hall, startsAt, price] of schedule) {
      let showing = await showingsRepo.findOneBy({ filmId: film.id, hallId: hall.id, startsAt: new Date(startsAt) });
      if (!showing) showing = await showingsRepo.save(showingsRepo.create({ filmId: film.id, hallId: hall.id, startsAt: new Date(startsAt), price }));
      if (!seededShowingId) seededShowingId = showing.id;
    }
    // одне демонстраційне бронювання адміністратора
    if (!(await bookingsRepo.findOneBy({ showingId: seededShowingId }))) {
      const booking = await bookingsRepo.save(bookingsRepo.create({ userId: admin.id, showingId: seededShowingId, totalPrice: 12500 }));
      await seatsRepo.save(seatsRepo.create({ bookingId: booking.id, showingId: seededShowingId, row: 1, seat: 1 }));
    }
    console.log('Seed completed');
  } finally { await dataSource.destroy(); }
}
seed().catch(error => { console.error(error); process.exitCode = 1; });
