# Guide: set up Google for Second Thoughts
About 20 minutes, done once, in a browser. Use the Google account whose mail and calendar you want connected.
You do not need to pay anything or have a business.

## Part 1: Create the project
1. Go to https://console.cloud.google.com and sign in.
2. At the top left, click the project name (or "Select a project"), then **New project**.
3. Name it `Second Thoughts`. Leave Organization as is. Click **Create**, then make sure it is selected at the top.

## Part 2: Turn on the three services
1. Menu (three lines, top left) > **APIs & Services** > **Library**.
2. Search for **Gmail API**, open it, click **Enable**.
3. Go back to the Library, do the same for **Google Calendar API**, then **Google Drive API**.

## Part 3: The consent screen
Google shows this when you sign in.
1. **APIs & Services** > **OAuth consent screen** (it may be called **Google Auth Platform**).
2. Click **Get started** (or **Configure**).
3. App name: `Second Thoughts`. User support email: your email. Click Next.
4. Audience: choose **External**. Click Next.
5. Contact email: your email. Agree to the policy. Click **Create**.
6. Under **Audience**, click **Add users** and add your own Google address as a test user. Save.
   Leave the app in **Testing**. That is correct: only you will use it, and you never need Google's review.
   Note: while in Testing, Google signs you out of the connection about every 7 days, so you will have to reconnect weekly.
   Tell me if that bothers you; there is a longer fix (publishing the app for personal use).
   Since 2026-12-11 the app tells you when this happens: a "Reconnect Google" notification (checked every 3 hours, 7 AM to
   10 PM) and a Reconnect line on Today, Start the Day and Close the Day.
   To stop the weekly sign-out: Google Auth Platform > **Audience** > **Publish app** (status becomes **In production**), then
   Disconnect and Connect Google in the app once so the new connection is made under that status. Google will keep showing
   "Google hasn't verified this app" at sign-in (Advanced > continue); for an app with under 100 users that is allowed without a
   review. Google's forums report this ends the 7-day limit, though not every case; if it still ends weekly, the notification covers it.
7. Under **Data Access**, click **Add or remove scopes** and add these, then Save:
   - `.../auth/calendar.readonly`
   - `.../auth/gmail.readonly`
   - `.../auth/drive.file`
   - `.../auth/drive.readonly` (later, for Documents; see "Google Drive reading" below)
   Use the filter box to find each one.

## Part 4: Create the sign-in key (OAuth client)
1. **APIs & Services** > **Credentials** (or **Clients** in Google Auth Platform) > **Create credentials** / **Create client** > **OAuth client ID**.
2. Application type: **Web application**. Name: `Second Thoughts web`.
3. **Authorized redirect URIs** > **Add URI**, and paste:
   `https://YOUR-SUPABASE-PROJECT.supabase.co/functions/v1/google-callback`
   Replace YOUR-SUPABASE-PROJECT with the name in your Supabase project's URL (Supabase dashboard > Project Settings > API > Project URL).
   I will build that function; the address just has to match.
4. Click **Create**. A box shows a **Client ID** and a **Client secret**.

## Part 5: Hand it over safely
- **Client ID**: safe to paste to me in chat. It is not secret.
- **Client secret**: do NOT paste it in chat or commit it. Put it in Supabase: Dashboard > Edge Functions > Secrets > add
  `GOOGLE_CLIENT_SECRET` with the value. Also add `GOOGLE_CLIENT_ID` with the ID.
- Then tell me: "Google is set up", plus the Client ID and your Supabase project name (the part before `.supabase.co`).

## If something goes wrong
- "Access blocked: app not verified": you are not on the test user list (Part 3, step 6).
- "redirect_uri_mismatch": the address in Part 4 does not match exactly (watch for a trailing slash or a typo).
- You can't find a menu: Google renames these screens often. Search the console's top bar for "OAuth consent screen" or "Credentials".

## Part 6: Put the sign-in code on Supabase (after the code is merged)
Do these in the Supabase dashboard (no command line needed).
1. **Database:** the `google_tokens` table comes from `supabase/migrations/20261130000000_google_tokens.sql`, applied by the Database migrations workflow (`supabase/README.md`). Already done on the live project.
2. **Function `google`:** Edge Functions > Deploy a new function > Via Editor. Name it exactly `google`. Paste `supabase/functions/google/index.ts` and Deploy.
   Turn "Verify JWT with legacy secret" OFF after deploying (Settings tab, then Save changes). The function checks the signed-in user itself.
3. **Function `google-callback`:** same way, name it exactly `google-callback`, paste `supabase/functions/google-callback/index.ts`.
   Open its settings and turn "Verify JWT" OFF (Google's redirect carries no Supabase login; the function checks its own signed state).
4. Check Edge Functions > Secrets has `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
5. In the app: Data page > Google > **Connect Google**. Sign in, allow the three permissions, and you return to the app showing "Connected as ...".
   Google will warn "Google hasn't verified this app". That is expected for your own test app: click Advanced, then continue.

## Updating a function after the code changes
Edge Functions > the function > **Code** tab > select all, paste the new file from GitHub, **Deploy updates**.
The `google` function gained calendar and Gmail actions after the first version, so redeploy it once.

## Google Drive reading (for Documents)
The `drive.file` permission only covers files this app creates. Reading a Google Doc or Drive file you drop into the app as a
document needs one more permission, `drive.readonly` (read-only; the app only ever fetches a file you dropped).
1. Google Auth Platform > **Data Access** > Add or remove scopes > add `https://www.googleapis.com/auth/drive.readonly` > Update > Save.
2. The `google` function is deployed by GitHub Actions when the pull request merges (nothing to paste).
3. In the app: Data page > Google > **Disconnect**, then **Connect Google** again, and allow "See and download all your Google
   Drive files". The reconnect has to come after the deploy: the old code did not ask for this permission.
Then dropping or pasting a Google Doc link makes a document with the file's real name and its text. A Doc or Slides file is read
as text; a Sheet as CSV (first sheet only); PDF, Word and text files kept in Drive as their text. Folders, forms and drawings
get their name only. If a document says Drive needs reconnecting, repeat step 3.

## Contacts and email details for people (added later)
1. Google Cloud console > APIs & Services > Library > search **People API** > **Enable**.
2. Google Auth Platform > **Data Access** > Add or remove scopes > add `https://www.googleapis.com/auth/contacts.readonly` > Update > Save.
3. Supabase > Edge Functions > `google` > Code > paste the new `supabase/functions/google/index.ts` > Deploy updates.
4. In the app: Data page > Google > **Disconnect**, then **Connect Google** again, and allow Contacts.
Then: a sweep called "People: details found in Google Contacts" appears, and people review has a "Look up in Google" button.
