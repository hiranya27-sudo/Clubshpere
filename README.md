# ClubSphere

Plymouth Batch 13 PUSL3120 (Group 33)

## Member 1 Week 3 setup

1. Copy `.env.example` to `.env` and set `JWT_SECRET`.
2. Run `docker compose up --build`.
3. Open `http://localhost:5174`.
4. Use the API health endpoint at `http://localhost:5001/api/health`.

The backend and MongoDB containers communicate over the Compose network. Socket clients must use a valid JWT and can join `club:{clubId}` only with an active `ClubMembership`.

## Club administrators

The global main admin remains a separate identity from a club's `ClubMembership` role. Club admin management changes only the membership role for the specified club; the main admin's JWT role is not modified. These endpoints require an authenticated JWT with `role: "Admin"` or `role: "Main Admin"`, or `isMainAdmin: true`.

- `GET /api/clubs/:clubId/admins` lists active admins of one club.
- `POST /api/clubs/:clubId/admins` with `{ "userId": "..." }` promotes an existing active member of that club.
- `DELETE /api/clubs/:clubId/admins/:userId` returns that club membership to the `Member` role.

Only the main admin can manage club admins. Each operation is scoped to the provided club ID.
