import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuth1720000000000 implements MigrationInterface {
  name = 'AddAuth1720000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE "users" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "email" varchar NOT NULL UNIQUE,
      "password_hash" varchar NOT NULL,
      "role" varchar NOT NULL DEFAULT 'user' CHECK ("role" IN ('user', 'admin')),
      "created_at" timestamptz NOT NULL DEFAULT now())`);
    await q.query(`CREATE TABLE "refresh_tokens" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
      "token_hash" varchar NOT NULL UNIQUE,
      "expires_at" timestamptz NOT NULL,
      "created_at" timestamptz NOT NULL DEFAULT now())`);
    await q.query('CREATE INDEX "IDX_refresh_tokens_user_id" ON "refresh_tokens" ("user_id")');
    // Старі бронювання не мають власника (база розробки) — видаляємо, місця зникнуть каскадом
    await q.query('DELETE FROM "bookings"');
    await q.query('ALTER TABLE "bookings" ADD "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT');
    await q.query('CREATE INDEX "IDX_bookings_user_id" ON "bookings" ("user_id")');
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP INDEX "IDX_bookings_user_id"');
    await q.query('ALTER TABLE "bookings" DROP COLUMN "user_id"');
    await q.query('DROP TABLE "refresh_tokens"');
    await q.query('DROP TABLE "users"');
  }
}
