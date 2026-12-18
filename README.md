# ClubSphere

Plymouth Batch 13, PUSL 3120, Group 33.

## Member 4: Events and tournaments

Member 4 owns event CRUD, event registrations, categories, fixtures/schedules,
and competition results.

### Run locally

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- MongoDB: `mongodb://localhost:27017/clubsphere`

Set `JWT_SECRET` in the shell or `.env` before running multiple containers.

### Main API routes

- `GET /api/clubs/:clubId/events`
- `POST /api/clubs/:clubId/events`
- `GET|PUT|DELETE /api/clubs/:clubId/events/:eventId`
- `POST|DELETE /api/clubs/:clubId/events/:eventId/register`
- `GET /api/clubs/:clubId/events/:eventId/registrations`
- `POST|PATCH /api/clubs/:clubId/events/:eventId/fixtures`
- `GET|POST /api/clubs/:clubId/events/:eventId/results`
