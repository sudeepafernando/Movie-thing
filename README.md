# Movie Festival Awards 2026

A mobile voting site and private control room for 18 participants. The Vercel function validates ballots; Supabase stores one ballot per voter in a shared database. No npm dependencies or paid API required by the code. Hosting plan limits and terms still apply.

## 1. Confirm nominations
Open `api/_config.mjs` in a text editor or in GitHub. Replace each group's `movie`, `editor`, and `director` placeholder with the actual title/name. By default all 18 participants are Best Actor nominees; change `actorNames` to an explicit array of the actual actors if necessary. Verify spelling of names (Chamara uses Latin characters). Do not change voter IDs, nominees or scoring after votes are cast. Best Director permits own-team votes. Worst Actor permits either Dineth or Kaveen for every voter, including themselves, per the requested rules.

The default scoring for Movie and Editor is votes divided by all eligible external voters (14 for Groups 1/2, 13 for Groups 3/4). All other categories use raw votes. Set `teamScoring = 'raw'` if you prefer raw counts for all categories. Announce the scoring and tie-break rule before voting. Ties are displayed; no arbitrary winner is chosen.

## 2. Create the database
1. Go to https://supabase.com/dashboard and create a project.
2. Open SQL Editor > New query. Paste all of `supabase/setup.sql` and run it.
3. In project settings / API keys, copy the project URL (e.g. `https://your-project.supabase.co`) and the **legacy `service_role` JWT key** (not the anon/public key). The API uses this JWT as the Bearer credential. Keep it private. The SQL grants access only to the service role; the browser never receives this key.

## 3. Deploy to Vercel
1. Extract the ZIP, then create a **private** GitHub repo. Upload the contents of the `movie-festival` folder to the root (the root should contain `package.json`, `vercel.json`, `api`, `public`, etc.). Do not commit secrets. Alternatively use the Vercel CLI in that folder.
2. Go to https://vercel.com/new and import the repository. Select **Other** if asked for a framework, leave root directory as the repository root, and use `public` as output directory (already configured). No build command needed. Node.js 22 is specified.
3. Add the following four environment variables for Production (and Preview only if required):

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL from Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Legacy service_role JWT key |
| `ADMIN_PASSWORD` | Unique strong password, at least 16 characters; preferably random 32+ characters |
| `VOTER_CODE_SECRET` | Independent random secret, at least 32 characters; keep unchanged through the event |

Generate a random secret on a Mac terminal with `openssl rand -hex 32`. Run it twice for two different secrets. Do not use the example test credentials. Deploy (or redeploy after adding environment variables).

## 4. Run the festival
- Participants: `https://YOUR-PROJECT.vercel.app/`
- Organiser: `https://YOUR-PROJECT.vercel.app/admin.html`
- Sign in with the admin password. Voting starts CLOSED. Expand Participant codes & turnout, download the private CSV, and send each participant only their own code. Codes act as bearer credentials, so don't share the list or project it on a screen.
- Share the public voting link or generate a QR code from that URL using a trusted QR tool (QR generation is not built in).
- Open voting after all screenings. The site identifies each person by their code and excludes prohibited options. Each voter selects all 5 categories and confirms submission. The database rejects second submissions, including concurrent attempts, and submissions after voting closes.
- The admin dashboard refreshes every five seconds, shows participation and aggregate results, and permits closing voting at any time. Once closed, reveal each award individually. Use a separate screen or share only the reveal view: the control room displays confidential codes and totals.
- If the result is a tie, the reveal shows all tied names. Apply the agreed tie-break procedure separately.

## 5. Test before the actual event
The repository includes automated tests (`npm test`, Node 22) that cover rules, normalization/ties, and the API using a simulated Supabase service. They do not validate your actual Vercel account or live database.

Use a separate Supabase test project and Vercel preview deployment for a real dry run: verify login, closed state, open voting, each of the four groups' choices, a submitted ballot appearing in admin, duplicate rejection from a second browser, closing and revealing results. Test all 18 if possible. Then switch to the fresh production database; don't use the test database for the real event. Check that the production count is 0 / 18 before distributing the codes. Do not reuse the same secrets in test and production if sharing test credentials.

If you accidentally submit test ballots to production, close voting and, **only before the real event begins**, run the following in Supabase SQL Editor (it permanently deletes all existing ballots):

```sql
begin;
update public.festival_state set is_open=false where id=1;
delete from public.festival_ballots;
commit;
```

## Privacy and limitations
Individual choices are not shown to other participants or the control-room UI; the database stores votes linked to voter IDs so a database administrator can inspect them. It is not a cryptographically anonymous election. Keep the database, code CSV, and admin password private. This is a small private event app, not a hardened public election platform; there is no dedicated rate-limiting, code revocation, or independent identity verification. Use strong secrets, HTTPS, and share codes only with their intended recipients. The code implements one festival per database and has no built-in reset button. If hosting or database setup fails, check the Vercel function logs, environment variables, and Supabase SQL setup.
