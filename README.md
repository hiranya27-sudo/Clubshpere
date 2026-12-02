# ClubSphere

Plymouth batch 13 PUSL 3120 (Group 33)

## Local development

1. Copy `.env.example` to `.env` and set a strong `JWT_SECRET`.
2. Run `docker compose up --build`.
3. Open `http://localhost:5173`.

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
