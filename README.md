# Node MDM

RESTful API for Master Data Management (MDM) using Express.js

## Getting started

Set your environment variables and update all values in `.env`:

```bash
cp .env.example .env
```

Install dependencies (requires `pnpm` and Node.js `>=18`):

```bash
pnpm install
```

## Start app

First start PostgreSQL, Flyway migrations, and Adminer with Docker Compose, then start the RESTful API in development mode with [nodemon](https://nodemon.io/):

```bash
docker compose up -d
pnpm dev
```

Docker Compose also includes [Adminer](https://www.adminer.org/en/) to manage the database in a web browser. By default it runs at [http://localhost:8081/](http://localhost:8081/?pgsql=postgres&username=admin&db=mdm_db&ns=public).

The API listens on `PORT` from `.env` (defaults to `3000`).

## Sample data

- `car-brands` → `http://localhost:3000/v1/data/car-brands`
- Swagger UI → `http://localhost:3000/v1/docs`

## License

[MIT](LICENSE.md)
