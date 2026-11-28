# URL Shortener

Express + MongoDB (Mongoose) URL shortener.

## Setup
    npm install
    cp .env.example .env     # then edit MONGO_URI (Atlas or local MongoDB)

`.env` values:

    PORT=3000
    BASE_URL=http://localhost:3000
    MONGO_URI=mongodb://127.0.0.1:27017/url-shortener

Local MongoDB with Docker:

    docker run -d --name mongo -p 27017:27017 mongo:7

## Run
    npm run dev    # development (nodemon)
    npm start      # production
    npm test       # tests (use an in-memory MongoDB, no setup needed)

## Endpoints
| Method | Path                    | Description                                   |
|--------|-------------------------|-----------------------------------------------|
| POST   | /api/links              | Create a short link. Body: `{ url, alias? }`  |
| GET    | /:code                  | 302 redirect to the original URL (counts visit)|
| GET    | /api/links/:code/stats  | Link statistics                               |
| GET    | /api/links              | List links. Query: `page`, `limit` (max 100)  |
| DELETE | /api/links/:code        | Delete a link (204)                           |

## Example
    curl -X POST http://localhost:3000/api/links \
      -H "Content-Type: application/json" \
      -d '{"url":"https://example.com/very/long/path"}'

## Status codes
- 201 created, 204 deleted, 302 redirect
- 400 invalid url / alias, 404 not found, 409 alias already taken
