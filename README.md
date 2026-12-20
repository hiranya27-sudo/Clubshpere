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

Club members and Club Admins can edit member profile details. Only Club Admins can add training equipment; active club members can view item names and available/total quantities. The club Training & equipment page includes a separate Sport coaches section with active coach profiles and Club Admin controls to assign or remove coaches.

- `GET /api/clubs/:clubId/admins` lists active admins of one club.
- `POST /api/clubs/:clubId/admins` with `{ "userId": "..." }` promotes an existing active member of that club.
- `DELETE /api/clubs/:clubId/admins/:userId` returns that club membership to the `Member` role.

Only the main admin can manage club admins. Each operation is scoped to the provided club ID.

## Membership application approval

Applicants submit to `POST /api/clubs/:clubId/membership-applications`. A club admin can review that club's queue at `GET /api/clubs/:clubId/membership-applications`; the main admin can review the global pending queue at `GET /api/admin/membership-applications`. Either can approve or reject with `PATCH` to the corresponding application route. One approval immediately creates or activates the applicant's `Member` membership; no second admin approval is required. Review actions are recorded and applicants are notified.

The client shows application review links to club admins on their club cards and a global review link to the configured main admin.
