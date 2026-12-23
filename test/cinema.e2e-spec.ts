import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

describe('Cinema (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<INestApplication['getHttpServer']>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    http = app.getHttpServer();
    admin = await signUp(`admin${Date.now()}@e2e.test`);
    await app.get(DataSource).query("UPDATE users SET role = 'admin' WHERE id = $1", [admin.id]);
    admin = await signIn(admin.email, admin.id); // новий токен уже з роллю admin
    user = await signUp(`user${Date.now()}@e2e.test`);
  });

  type Session = { id: string; email: string; accessToken: string; refreshToken: string };
  let admin: Session;
  let user: Session;
  const bearer = (s: Session): [string, string] => ['Authorization', `Bearer ${s.accessToken}`];

  async function signIn(email: string, id: string): Promise<Session> {
    const { body } = await request(http).post('/auth/login').send({ email, password: 'secret123' }).expect(200);
    return { id, email, ...body };
  }
  async function signUp(email: string): Promise<Session> {
    const { body } = await request(http).post('/auth/register').send({ email, password: 'secret123' }).expect(201);
    expect(body).not.toHaveProperty('passwordHash');
    expect(body.role).toBe('user');
    return signIn(email, body.id);
  }

  afterAll(async () => {
    await app.close();
  });

  it('runs the whole booking flow', async () => {
    const film = (
      await request(http)
        .post('/films')
        .set(...bearer(admin))
        .send({ title: 'Dune', durationMinutes: 155, releaseYear: 2021 })
        .expect(201)
    ).body;
    const hallName = `Hall E2E ${Date.now()}`;

    const hall = (
      await request(http)
        .post('/halls')
        .set(...bearer(admin))
        .send({ name: hallName, rows: 3, seatsPerRow: 5 })
        .expect(201)
    ).body;
    await request(http)
      .post('/halls')
        .set(...bearer(admin))
      .send({ name: hallName, rows: 1, seatsPerRow: 1 })
      .expect(409);

    const halls = await request(http).get(`/halls/${hall.id}`).expect(200);
    expect(halls.body.seats).toHaveLength(15);

    const showing = (
      await request(http)
        .post('/showings')
        .set(...bearer(admin))
        .send({
          filmId: film.id,
          hallId: hall.id,
          startsAt: '2030-06-15T18:00:00.000Z',
          price: 12500,
        })
        .expect(201)
    ).body;

    await request(http).delete(`/films/${film.id}`)
        .set(...bearer(admin)).expect(409);
    await request(http).delete(`/halls/${hall.id}`)
        .set(...bearer(admin)).expect(409);

    const list = await request(http)
      .get('/showings?date=2030-06-15')
      .expect(200);
    expect(list.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          filmTitle: 'Dune',
          hallName,
        }),
      ]),
  );
    await request(http).get('/showings?date=15-06-2030').expect(400);

    const url = `/showings/${showing.id}/bookings`;
    const booking = (
      await request(http)
        .post(url)
        .set(...bearer(user))
        .send({
          seats: [
            { row: 1, seat: 1 },
            { row: 1, seat: 2 },
          ],
        })
        .expect(201)
    ).body;
    expect(booking.totalPrice).toBe(25000);

    // atomic conflict: row 3/3 must not be booked
    await request(http)
      .post(url)
        .set(...bearer(user))
      .send({
        seats: [
          { row: 3, seat: 3 },
          { row: 1, seat: 2 },
        ],
      })
      .expect(409);
    await request(http)
      .post(url)
        .set(...bearer(user))
      .send({
        seats: [
          { row: 2, seat: 1 },
          { row: 2, seat: 1 },
        ],
      })
      .expect(400);
    await request(http)
      .post(url)
        .set(...bearer(user))
      .send({ seats: [{ row: 4, seat: 1 }] })
      .expect(400);
    await request(http).post(url)
        .set(...bearer(user)).send({ seats: [] }).expect(400);

    let seats = (await request(http).get(`/showings/${showing.id}/seats`)).body;
    expect(seats).toHaveLength(15);
    expect(seats.filter((s: { isBooked: boolean }) => s.isBooked)).toHaveLength(
      2,
    );

    await request(http).delete(`/bookings/${booking.id}`)
      .set(...bearer(user)).expect(204);
    seats = (await request(http).get(`/showings/${showing.id}/seats`)).body;
    expect(seats.some((s: { isBooked: boolean }) => s.isBooked)).toBe(false);
    await request(http).delete(`/bookings/${booking.id}`)
      .set(...bearer(user)).expect(404);
  });

  it('rotates a refresh token exactly once under parallel requests', async () => {
    const session = await signUp(`rotate${Date.now()}@e2e.test`);
    const responses = await Promise.all(
      Array.from({ length: 10 }, () => request(http).post('/auth/refresh').send({ refreshToken: session.refreshToken })),
    );
    expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
    expect(responses.filter((r) => r.status === 401)).toHaveLength(9);
  });

  it('rejects expired tokens', async () => {
    const session = await signUp(`expired${Date.now()}@e2e.test`);
    await app.get(DataSource).query("UPDATE refresh_tokens SET expires_at = now() - interval '1 day' WHERE user_id = $1", [session.id]);
    await request(http).post('/auth/refresh').send({ refreshToken: session.refreshToken }).expect(401);

    const expired = await app.get(JwtService).signAsync({ sub: session.id, role: 'user', iat: Math.floor(Date.now() / 1000) - 3600 });
    await request(http).get('/auth/me').set('Authorization', `Bearer ${expired}`).expect(401);
  });

  it('protects admin routes', async () => {
    await request(http).get('/bookings').expect(401);
    await request(http).get('/bookings').set(...bearer(user)).expect(403);
    await request(http).get('/bookings').set(...bearer(admin)).expect(200);
  });
});
