# गजेन्द्र भट्ट ‘हृदयेश’ — लेखक वेबसाइट

A Hindi author website for Gajendra Bhatt ‘Hridayesh’, featuring **वक़्त की लकीरें**, official author links, an upcoming-book notice, and an ongoing reader subscription form.

The repository supports two runtimes:

- Local preview: dependency-free Node.js server with JSON storage.
- Cloudflare production: static Pages assets, a Pages Function at `functions/api/subscribe.js`, and a D1 database.

## Run locally

Requires Node.js 20 or newer.

```bash
npm start
```

Open `http://127.0.0.1:3000`. No `npm install` is required.

## Test

```bash
npm test
```

The tests cover shared validation, local JSON storage, static page delivery, the local API, D1 storage behavior with a mock binding, and Cloudflare Pages Function responses.

## Reader subscriptions

The form sends JSON to `POST /api/subscribe`. Returning readers have their preferences updated instead of being duplicated.

- Local preview stores records in `data/subscribers.json`.
- Cloudflare production stores records in the `subscribers` D1 table defined in `migrations/0001_create_subscribers.sql`.
- There is no public endpoint for reading subscriber data.

## Cloudflare deployment

Use a **new** Pages project and a **new** D1 database. Do not attach the new project to `hridayesh.in` or its DNS. This leaves the existing author site unchanged. A separate Cloudflare account is optional; a separate project and database in the same account are sufficient.

Requirements: Node.js 20 or newer and a Cloudflare account. Wrangler is invoked through `npx`, so no project dependency is added.

1. Authenticate Wrangler:

   ```bash
   npx wrangler@4 login
   ```

2. Create a separate D1 database:

   ```bash
   npx wrangler@4 d1 create hridayesh-author
   ```

3. Copy the returned `database_id` into `wrangler.toml`, replacing `REPLACE_WITH_D1_DATABASE_ID`.

4. Create a separate Pages project and follow the prompts, using `hridayesh-author` as the project name:

   ```bash
   npx wrangler@4 pages project create
   ```

5. Apply the database migration:

   ```bash
   npx wrangler@4 d1 migrations apply hridayesh-author --remote
   ```

6. Deploy the static site and Pages Function:

   ```bash
   npx wrangler@4 pages deploy public --project-name hridayesh-author
   ```

The deployment produces a new `pages.dev` URL. Do not add a custom domain until you intentionally want to replace or redirect the existing site.

`wrangler.toml` is the configuration source of truth when using Wrangler. Keep the D1 binding name `DB` and the real database ID in sync with the deployed project.

## Local configuration

- `PORT`: HTTP port, default `3000`.
- `HOST`: bind address, default `127.0.0.1`.
- `DATA_FILE`: local subscriber storage path, default `data/subscribers.json`.

## Official links

- Author page: https://hridayesh.in
- Blog: https://blog.hridayesh.in
- Book cover: `public/assets/book-cover.png`
