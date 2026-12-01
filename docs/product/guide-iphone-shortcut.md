# Capture from an iPhone Shortcut

Send dictated or shared text into Second Thoughts without opening it. It lands in Drafts, or is processed into Inbox
proposals the next time the app opens.

## Set up once (owner)
1. Pick a long random token (at least 24 characters; a password manager can make one).
2. In Supabase, Edge Functions, Secrets, add `CAPTURE_TOKEN` (the token) and `CAPTURE_OWNER` (your user id, from
   Authentication, Users).
3. Deploy: `supabase functions deploy capture-in`. JWT checking is off for it in `supabase/config.toml`; the token
   protects it instead.

## Make the Shortcut
In the Shortcuts app, make a new shortcut named "Capture to Second Thoughts":
1. **Dictate Text** (or **Ask for Input** to type; or turn on "Show in Share Sheet" and use **Shortcut Input** for
   shared text and links).
2. **Get Contents of URL**: the URL is your Supabase project address followed by `/functions/v1/capture-in`. Method POST.
   Header `x-capture-token` set to your token. Request Body JSON: `text` = the dictated text, `process` = true (or false
   to keep it as a draft only), `source` = Shortcut.
3. Optional: **Show Notification** with the result.

Add it to the Home Screen, the Action button or Back Tap, or say "Hey Siri, Capture to Second Thoughts".

If the token ever leaks, change `CAPTURE_TOKEN`; the old one stops working at once.
