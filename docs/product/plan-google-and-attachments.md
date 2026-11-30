# Plan: Google connector and attachment storage
Status: plan only. Needs owner steps first (see "Owner steps").

## Google connector (Gmail, Calendar; Drive doubles as file storage)
Where it fits: `src/platform.ts` has `mcp: null`; the app code already checks `S.mcp` for calendar pull and Evernote.
1. Owner steps: create a Google Cloud project, enable Gmail, Calendar and Drive APIs, create an OAuth client
   (web), add the app's redirect URL, add the owner as a test user. Give Claude the client id; the secret goes
   into Supabase function secrets, never the repo.
2. Edge function `google` in `supabase/functions/`: start sign-in, handle the callback, store the refresh token
   encrypted in a table readable only by that function, and expose narrow actions (`calendar.list`, `calendar.get`,
   `gmail.search`, `gmail.get`, `drive.upload`, `drive.get`). Scopes: read-only calendar and mail first;
   `drive.file` (only files the app creates) when attachments land.
3. App: Settings > Connections panel (Connect, status, Disconnect) and `platform.ts` returns an `mcp` object backed by
   the function, so existing calendar/Evernote hooks light up.
4. Mail and calendar items arrive as proposals in the Inbox (same path as smart capture), never written directly.
Evernote follows the same pattern later.

## Attachments: choose where files live
Per-owner setting (Settings > Attachments), default "In the app":
- **In the app**: stored in Supabase storage, shrunk if images.
- **In my Google Drive**: the app uploads to a folder it creates (`drive.file` scope) and keeps only the link and
  a thumbnail. Nothing but metadata is stored in the app.
- **Link only**: paste or pick a link (Drive, Evernote, any URL); the app stores no file.
An attachment record = `{id, name, type, where, link, thumb?, capturedFrom}` so every mode looks the same in lists.
Build order: record type and "link only" first (no Google needed), then in-app storage, then Drive after the
Google connector exists.
