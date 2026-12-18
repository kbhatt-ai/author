# गजेन्द्र भट्ट ‘हृदयेश’ — लेखक वेबसाइट

A dependency-free Node.js website for Gajendra Bhatt ‘Hridayesh’, featuring the book **वक़्त की लकीरें**, official author links, an upcoming-book notice, and an ongoing reader subscription form.

## Run locally

Requires Node.js 20 or newer.

```bash
npm start
```

Open `http://127.0.0.1:3000`.

## Test

```bash
npm test
```

The tests cover validation, persistent subscriber storage, concurrent signups, static page delivery, and the subscription API.

## Reader subscriptions

The form sends JSON to `POST /api/subscribe`. Valid subscriptions are stored in `data/subscribers.json`; returning readers have their preferences updated instead of being duplicated. The data file is gitignored and should be backed up with the deployment.

There is no public endpoint for reading subscriber data.

## Configuration

- `PORT`: HTTP port, default `3000`.
- `HOST`: bind address, default `127.0.0.1`.
- `DATA_FILE`: subscriber storage path, default `data/subscribers.json`.

## Deployment

Deploy as a Node.js application with persistent storage for the subscriber data file. GitHub Pages alone cannot run the subscription API. Set `HOST` to the value required by the hosting platform and keep `data/subscribers.json` on persistent, backed-up storage.

## Official links

- Author page: https://hridayesh.in
- Blog: https://blog.hridayesh.in
- Book cover: `public/assets/book-cover.png`
