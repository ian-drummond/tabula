# Database changes

The database schema lives in `migrations/`, one file per change, named `<timestamp>_<what>.sql`. Running them in
order builds the whole database from nothing. The live database records which ones it has run, so each runs once.
Nothing is pasted into the Supabase SQL editor any more.

## Making a change
1. Add a new file in `migrations/`, named with a timestamp later than the last one, for example
   `20261210000000_add_reminders.sql`. Never edit a file that has already been applied; fix it with a new one.
2. Open a pull request. The **Database migrations** check builds a throwaway database from every migration and
   lints it. It never touches the live database.
3. After the pull request is merged, apply it: GitHub › Actions › **Database migrations** › Run workflow ›
   `apply`. That run first saves an encrypted backup of the live database (kept 30 days as the run's artifact),
   then applies only the migrations the live database hasn't run yet, and lists the result.

Run `check` any time: it lists applied and pending migrations and shows any difference between the live schema
and this folder (for example something added by hand in the dashboard). It changes nothing.

## One-time setup
1. Repository secrets (GitHub › Settings › Secrets and variables › Actions):
   - `SUPABASE_ACCESS_TOKEN` (supabase.com › Account › Access Tokens; already used for functions). A fine-grained token
     works: without database-settings access the workflow finds the pooler from the project's region instead.
   - `SUPABASE_DB_PASSWORD` (Supabase › Project Settings › Database; reset it there if you don't have it).
   - `BACKUP_PASSPHRASE`: any long phrase. Keep it somewhere safe; it is the only way to open a backup.
2. Run the workflow with `check`. It should show the three existing migrations as local only (not yet recorded).
3. Run it with `baseline` (or go straight to `apply`, which does this first when the database has never been tracked).
   The first three migrations were pasted by hand before tracking began, so this records them as applied without running
   them. Changes no tables. Run it once only.
4. Run `check` again: all three should show in both columns, with nothing pending.

## Restoring a backup
Download the `db-backup-…` artifact from the apply run, then
`gpg -d backup.tgz.gpg > backup.tgz && tar -xzf backup.tgz` gives `schema.sql` and `data.sql`. Restoring is a
deliberate, manual step: ask Claude to walk through it before running anything.

## A brand-new project
Create the Supabase project, put its ref in `config.toml` and in the two workflows, add the secrets above, and run
the workflow with `apply` (skip `baseline`: a new database has run nothing). Then follow the rest of the setup in the
top-level `README.md`.
