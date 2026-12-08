# Security policy

Secret Santa links are bearer tokens, so security matters even for a holiday app.

## Reporting a vulnerability
Please **do not open a public issue**. Use GitHub's private
[**Report a vulnerability**](https://github.com/Abhi-tech-geek/ChristmasWebsite/security/advisories/new)
form instead. Include steps to reproduce and the impact you expect. You'll get a reply as soon as possible.

If that form isn't available, open an issue asking for a private contact, without any details of the problem.

## If you run your own copy
- Keep `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD` and `APP_SECRET` only in your host's environment variables. Never commit them.
- Use a long, unique admin password.
- If a participant's link leaks, use **New link** in the admin page. The old link stops working immediately.
- If you think your service-role key leaked, rotate it in Supabase (Project Settings → API) and update it in Vercel.
