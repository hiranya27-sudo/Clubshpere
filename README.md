# ClubSphere

Plymouth Batch 13 PUSL 3120 (Group 33)

## Local development

1. Copy `.env.example` to `.env` and set a strong `JWT_SECRET`.
2. Run `docker compose up --build`.
3. Open `http://localhost:5173`.
4. Use the API health endpoint at `http://localhost:5000/api/health`.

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
