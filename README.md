# Room Booking System

Система бронирования переговорных комнат с ролями `employee` и `manager`.
Стек: **Nuxt 4**, **Supabase**, **Prisma**, **TypeScript**.

---

## Функционал

### Для всех пользователей (`employee`)

* Просмотр списка комнат.
* Просмотр календаря бронирований комнаты.
* Создание нового бронирования (максимум 2 часа, проверка пересечений).
* Удаление только своих будущих бронирований.
* Реальное время обновлений через Supabase Realtime (`postgres_changes`).

### Для менеджеров (`manager`)

* Все возможности `employee`.
* Добавит и удалить комнату.
* Удаление любых бронирований.
* Просмотр всех бронирований всех пользователей.
* Реальное время обновлений для комнат и бронирований.

### Авторизация

* Email/password через Supabase.
* Роли хранятся в `user_metadata.role`.

---

## Установка и запуск

### 1. Клонирование репозитория

```bash
git clone <repo-url>
cd room-booking-system
```

### 2. Установка зависимостей

```bash
npm install
```

### 3. Настройка `.env`

Создайте файл `.env` в корне проекта и добавьте:

```env
# Supabase
SUPABASE_URL=https://your-supabase-url.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_KEY=your-key
SUPABASE_SERVICE_KEY=your-service-key
SUPABASE_JWT_SECRET=yor-jwt-secret

# Prisma (PostgreSQL)
DATABASE_URL=postgresql://username:password@localhost:5432/dbname
```

> ⚠️ Для Supabase используйте ключи из проекта Supabase.
> `ANON_KEY` — для фронтенда, `SERVICE_ROLE_KEY` — для серверных операций.

### 4. Инициализация Prisma

```bash
npx prisma generate
npx prisma migrate dev --name init
```

> Это создаст таблицы `Room` и `Booking` согласно вашей схеме Prisma.

### 5. Запуск Nuxt

```bash
npm run dev
```

Перейдите на [http://localhost:3000](http://localhost:3000)

---

## Архитектура

### Страницы

* `/login` — авторизация и регистрация.
* `/rooms` — список комнат, кнопки CRUD (для менеджера), logout.
* `/bookings` — бронирования выбранной комнаты, реальное время обновлений.

### Composables

* `useSupabaseClient` — возвращает клиент Supabase.
* `useSupabaseUser` — управление пользователем:

  * `login(email, password)`
  * `register(email, password, role)`
  * `getUser()` — получить текущую сессию
  * `logout()` — выйти из системы

### Реальное время

* Подписка через Supabase `channel().on('postgres_changes')`:

  * Для комнат: manager видит все, employee только свои.
  * Для бронирований: manager видит все, employee только свои.
* Автоматическое обновление списка без перезагрузки страницы.

### RLS и безопасность

* Supabase Row-Level Security:

  * `employee` — CRUD только для своих бронирований.
  * `manager` — CRUD для любых бронирований и комнат.

---

## Скрипты

* `npm run dev` — запуск dev-сервера Nuxt.
* `npx prisma migrate dev` — применить миграции.
* `npx prisma studio` — открыть Prisma Studio для просмотра БД.

---

## Таблицы (Prisma)

```ts
model Room {
  id       String    @id @default(uuid())
  name     String
  capacity Int
  bookings Booking[]
}

model Booking {
  id        String   @id @default(uuid())
  roomId    String
  userId    String
  startTime DateTime
  endTime   DateTime
  room      Room     @relation(fields: [roomId], references: [id])
}
```

---

## Примечания

* Максимальная длительность бронирования — 2 часа.
* Проверка пересечений выполняется на сервере при создании бронирования.
* Реальные обновления работают через Supabase Realtime без ручного обновления.
