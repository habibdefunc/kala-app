# Kala Frontend

Frontend web app untuk **Kala** (*Ruang tenang untuk mencatat harimu*), dibangun dengan **React 19 + TypeScript + Vite + Tailwind CSS v4** mengikuti pola **Feature-Based Clean Architecture**.

## Tech Stack

- **Core:** React 19, TypeScript, Vite, React Router DOM
- **Styling & UI:** Tailwind CSS v4, Lucide React, Sonner
- **State & Data:** TanStack Query, Axios (auto-refresh token), Zustand (auth & theme)
- **Form & Validation:** React Hook Form + Zod
- **Testing & Quality:** Vitest, Testing Library, ESLint, Prettier

## Menjalankan Lokal

```powershell
Copy-Item .env.example .env
# Isi VITE_APP_NAME=Kala dan VITE_API_BASE_URL=http://localhost:3000
npm install
npm run dev
```

## Script Tersedia

```powershell
npm run dev      # Jalankan dev server (http://localhost:5173)
npm run build    # Type-check dan build produksi
npm run test     # Jalankan unit & component tests (Vitest)
npm run lint     # Jalankan ESLint
npm run format   # Format kode dengan Prettier
```
