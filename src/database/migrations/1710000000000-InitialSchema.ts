import { MigrationInterface, QueryRunner } from 'typeorm';
export class InitialSchema1710000000000 implements MigrationInterface {
  name = 'InitialSchema1710000000000';
  async up(q: QueryRunner): Promise<void> {
    await q.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    await q.query('CREATE TABLE "films" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "title" varchar NOT NULL, "duration_minutes" integer NOT NULL, "release_year" integer NOT NULL)');
    await q.query('CREATE TABLE "halls" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "name" varchar NOT NULL UNIQUE, "rows" integer NOT NULL, "seats_per_row" integer NOT NULL)');
    await q.query('CREATE TABLE "showings" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "film_id" uuid NOT NULL REFERENCES "films"("id") ON DELETE RESTRICT, "hall_id" uuid NOT NULL REFERENCES "halls"("id") ON DELETE RESTRICT, "starts_at" timestamptz NOT NULL, "price" integer NOT NULL)');
    await q.query('CREATE TABLE "bookings" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "showing_id" uuid NOT NULL REFERENCES "showings"("id") ON DELETE RESTRICT, "total_price" integer NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now())');
    await q.query('CREATE TABLE "booking_seats" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "booking_id" uuid NOT NULL REFERENCES "bookings"("id") ON DELETE CASCADE, "showing_id" uuid NOT NULL REFERENCES "showings"("id") ON DELETE RESTRICT, "row" integer NOT NULL, "seat" integer NOT NULL)');
    await q.query('CREATE UNIQUE INDEX "UQ_booking_seats_showing_row_seat" ON "booking_seats" ("showing_id", "row", "seat")');
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE "booking_seats"');
    await q.query('DROP TABLE "bookings"');
    await q.query('DROP TABLE "showings"');
    await q.query('DROP TABLE "halls"');
    await q.query('DROP TABLE "films"');
    await q.query('DROP EXTENSION IF EXISTS "pgcrypto"');
  }
}
