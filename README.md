# ClubSphere

Plymouth Batch 13 PUSL3120 (Group 33)

## Member 1 Week 3 setup

1. Copy `.env.example` to `.env` and set `JWT_SECRET`.
2. Run `docker compose up --build`.
3. Open `http://localhost:5174`.
4. Use the API health endpoint at `http://localhost:5001/api/health`.

The backend and MongoDB containers communicate over the Compose network. Socket clients must use a valid JWT and can join `club:{clubId}` only with an active `ClubMembership`.
