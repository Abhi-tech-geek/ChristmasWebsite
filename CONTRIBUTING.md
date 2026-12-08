# Contributing

Thanks for wanting to make Secret Santa merrier! 🎄

## Getting started
1. Fork and clone the repo.
2. `npm install`
3. Create a free Supabase project, run `supabase/migrations/0001_init.sql` in its SQL editor, then copy `.env.example` to `.env.local` and fill it in (see the README).
4. `npm run dev` and open http://localhost:3000/admin

## Before opening a pull request
- `npm run check` runs the TypeScript check and the test suite. CI also runs `npm run build`.
- Keep the app free of third-party scripts, fonts and CDNs. It must work behind strict corporate proxies.
- Keep all database access on the server (`src/lib/server`). Never expose the service-role key or the full pairing list to the browser.
- Respect `prefers-reduced-motion` for any new animation, and keep buttons keyboard accessible.
- If you change the database, add a new numbered file in `supabase/migrations/` rather than editing `0001_init.sql`.

## Ideas welcome
Check the open issues, or open a feature request to discuss before starting something big.
