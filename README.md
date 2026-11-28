# URL Shortener

## Run
    npm run dev    # development (nodemon)
    npm start      # production
    npm test       # tests

## Endpoints
| Method | Path                    | Description            |
|--------|-------------------------|------------------------|
| POST   | /api/links              | Create a short link    |
| GET    | /:code                  | Redirect to original   |
| GET    | /api/links/:code/stats  | Link statistics        |
| GET    | /api/links              | List all links         |
| DELETE | /api/links/:code        | Delete a link          |
