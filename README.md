# ClubSphere

Plymouth Batch 13 PUSL 3120 (Group 33)

## Local development

1. Copy `.env.example` to `.env` and set a strong `JWT_SECRET`.
2. Set `MAIN_ADMIN_USER_ID` to the MongoDB ID of the existing main admin account.
3. Run `docker compose up --build`.
4. Open `http://localhost:5173`.
5. Use the API health endpoint at `http://localhost:5000/api/health`.

The backend and MongoDB containers communicate over the Compose network. Socket clients must use a valid JWT and can join `club:{clubId}` only with an active `ClubMembership`.

## Direct development

Backend:

```powershell
cd server
npm install
npm run dev
```

Frontend:

```powershell
cd client
npm install
npm run dev
```

## Club administrators

The global main admin is identified by `MAIN_ADMIN_USER_ID` and remains separate from each club's `ClubMembership` role. Club admin management changes only the membership role for the specified club; it does not change the main admin's identity.

- `GET /api/clubs/:clubId/admins` lists active admins of one club.
- `POST /api/clubs/:clubId/admins` with `{ "userId": "..." }` promotes an existing active member of that club.
- `DELETE /api/clubs/:clubId/admins/:userId` returns that club membership to the `Member` role.

Only the main admin can manage club admins. Each operation is scoped to the provided club ID.
