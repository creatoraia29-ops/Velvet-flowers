# Velvet — Премиальный цветочный бутик (Fullstack + 3D + AI Agents + MCP + Stripe)

Коммерческий веб-сервис премиального цветочного дома **«Velvet»** в лавандово-белой эстетике: интерактивная 3D-графика со скролл-режиссурой, 3D-конструктор букетов, мультиагентный AI-флорист на базе **Model Context Protocol (MCP)**, безопасная оплата через **Stripe Test Mode** и защищённая админ-панель `/admin`.

---

## Архитектура и стек

```text
Velvet/
├── prisma/          # Единая схема БД (SQLite локально / PostgreSQL в production) и seed
├── mcp-server/      # Автономный MCP-сервер (@modelcontextprotocol/sdk) с 4 инструментами
├── backend/         # Express + TypeScript + Zod + Prisma + Stripe + 3 AI-агента + SSE
├── frontend/        # Next.js 15 (App Router) + Tailwind + Framer Motion + R3F 3D + Recharts
└── docker-compose.yml
```

### Ключевые возможности
- **Дизайн-система Velvet:** лавандово-белая палитра (`#FFFFFF`, `#FAF8FD`, `#E6E0F8`, `#9F86C0`, `#5E548E`), типографика `Cormorant Garamond` + `Manrope`, glassmorphism, кинематографичный Preloader, кастомный курсор, магнитные кнопки, живые частицы.
- **3D-сцены (React Three Fiber + Drei):**
  - *Hero Scrollytelling:* процедурная 3D-роза и веточки французской лаванды (без внешних `.glb`), раскрытие бутона и смена света при скролле, параллакс, `Suspense` и `WebGLErrorBoundary`.
  - *3D-конструктор «Собери свой Velvet»:* мгновенная смена цветка, палитры и упаковки с пересчётом цены и отправкой в корзину или AI-чат.
- **Мультиагентная AI-система + MCP:**
  - `ORCHESTRATOR` (координация, `create_draft_order`, `get_order_status`),
  - `FLORIST` (подбор букетов через `search_bouquets`),
  - `LOGISTICS` (проверка склада и расчёт доставки через `check_inventory`).
  - Стриминг статусов агентов в реальном времени (SSE) и логирование каждого шага в таблицу `AgentLog`.
- **Безопасность и Stripe Test Mode:**
  - Серверный пересчёт всех цен (`backend/src/services/pricing.ts`) — подмена цены с клиента невозможна.
  - Валидация входящих данных через Zod.
  - Защищённый webhook `POST /api/webhooks/stripe` с проверкой подписи `Stripe-Signature`.
- **Админ-дашборд (`/admin`):** JWT-авторизация, KPI и графики Recharts, управление заказами и статусами, CRUD каталога и остатков, живой монитор AI-агентов и MCP.

---

## Быстрый локальный запуск

### 1. Настройка переменных окружения
Скопируйте `.env.example` в `.env`:
```bash
cp .env.example .env
```
> По умолчанию проект полностью работает «из коробки»: SQLite БД, реальный MCP-сервер, локальный NLU-оркестратор (либо OpenAI при указании `OPENAI_API_KEY`) и Stripe Test Simulator с криптографической проверкой подписи `Stripe-Signature` (либо реальный Stripe Checkout при указании `STRIPE_SECRET_KEY=sk_test_...`).

### 2. Установка зависимостей и инициализация БД
```bash
npm install
npm --prefix frontend install
npm run db:setup
```

### 3. Запуск в режиме разработки
```bash
npm run dev
```
- **Витрина Velvet:** http://localhost:3000
- **Админ-панель:** http://localhost:3000/admin  
  - Логин: `admin@velvet.flowers`
  - Пароль: `velvet-admin-2026`
- **Backend API:** http://localhost:4000/api/health

### Запуск через Docker Compose
```bash
docker compose up --build
```

---

## Демонстрация MCP-сервера на защите

MCP-сервер (`mcp-server/src/index.ts`) предоставляет 4 инструмента:
1. `search_bouquets` — поиск букетов по поводу, цвету, бюджету и составу.
2. `check_inventory` — проверка наличия на складе и расчёт стоимости/сроков доставки.
3. `create_draft_order` — создание черновика заказа с серверным пересчётом суммы.
4. `get_order_status` — получение актуального статуса заказа по номеру (`VLV-2026-1002`).

### Живой CLI-вызов MCP-сервера
Выполните из корня проекта:
```bash
npm run mcp:demo
```
Скрипт поднимает `velvet-floral-mcp` по `stdio`, выводит список зарегистрированных инструментов и последовательно вызывает `search_bouquets`, `check_inventory` и `get_order_status` с реальными данными из базы данных Velvet.

Также все вызовы MCP от AI-агентов в чате отображаются в реальном времени на вкладке **«AI-агенты и MCP»** в `/admin`.
