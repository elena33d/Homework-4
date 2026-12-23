# Cinema API (ДЗ 4: автентифікація та ролі)

NestJS + PostgreSQL (TypeORM). Реєстрація, вхід, access/refresh токени, ролі `user` та `admin`.

## Вимоги
- Node.js 22+
- Docker Desktop / Docker Compose

## Встановлення залежностей
```bash
npm install
```

## Змінні оточення
```bash
cp .env.example .env
```
```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=cinema
DB_PASSWORD=cinema_password
DB_DATABASE=cinema_db
JWT_ACCESS_SECRET=change-me-to-a-long-random-string-32+
JWT_ACCESS_TTL_MINUTES=15
JWT_REFRESH_TTL_DAYS=7
ADMIN_EMAIL=admin@cinema.local
ADMIN_PASSWORD=admin12345
```

## База даних
```bash
docker compose up -d
npm run migration:run
npm run seed
```
Увага: міграція `AddAuth` видаляє наявні бронювання (у них немає власника).
Відкат останньої міграції: `npm run migration:revert`.

## Перший адміністратор
`npm run seed` створює адміністратора з `ADMIN_EMAIL` та `ADMIN_PASSWORD`. Якщо користувач із такою
поштою вже є, йому надається роль `admin` (пароль не змінюється). Через `/auth/register` стати
адміністратором неможливо.

## Запуск у режимі розробки
```bash
npm run start:dev
```
API: http://localhost:3000, Swagger: http://localhost:3000/docs (кнопка Authorize приймає access-токен).

## Токени
- Access-токен — JWT (`sub`, `role`), живе хвилини, у базі не зберігається.
- Refresh-токен — випадковий рядок, у базі лежить лише його SHA-256 хеш.
- `/auth/refresh` споживає старий токен одним запитом `DELETE ... RETURNING`.
- `/auth/refresh` і `/auth/logout` приймають тіло `{ "refreshToken": "..." }`.
- Після logout уже виданий access-токен діє до кінця свого терміну.

## Перевірка
`requests.http` (VS Code REST Client) виконується згори вниз після `npm run seed`;
очікуваний код помилки вказано в назві запиту.

```bash
npm run test:e2e
```
