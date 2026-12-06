# Capture from outside the app

Three ways to get something into Second Thoughts without opening it first. Each lands as a capture and is processed
into Inbox proposals the next time the app is open (the From your note card shows what it found).

## Why a Shortcut on iPhone
iPhone gives an app added to the Home Screen from Safari no long-press menu and no place in the Share sheet. The app's
manifest lists a Quick Capture shortcut and a share target anyway: they work for the installed app on a Mac (Dock icon,
Share menu), on Android and in Chrome, and would start working on iPhone if Apple adds them. On iPhone, a Shortcut does
the same job and can sit in more places: the Share sheet, Control Center, the Lock Screen, the Action button, Back Tap,
Siri, or as its own Home Screen icon next to the app.

## 1. Email
Connect Google on the Data page. The Data page then shows your forwarding address, your Gmail address with `+capture`
added (name+capture@gmail.com). Send or forward anything there, from any account that can forward to Gmail. The app
looks for it when it opens or comes back to the front (at most every 10 minutes) and turns each email into one capture:
its subject, anything you wrote above the forward, then the forwarded message with its sender and date. The email
stays in Gmail. Optional: a Gmail filter on that address can skip the inbox and label it.

## 2. The iPhone Shortcut
### Set up once
1. Pick a long random token (at least 24 characters; a password manager can make one).
2. In Supabase, Edge Functions, Secrets, add `CAPTURE_TOKEN` (the token) and `CAPTURE_OWNER` (your user id, from
   Authentication, Users).
3. The Deploy Supabase functions workflow deploys `capture-in` when it changes (Actions › Deploy Supabase functions ›
   Run workflow to deploy by hand). JWT checking is off for it in `supabase/config.toml`; the token protects it instead.

### Make the Shortcut
In the Shortcuts app, make a new shortcut named "Capture to Second Thoughts":
1. Open its settings (the ⓘ button) and turn on **Show in Share Sheet**. Set it to receive Text, URLs and Safari web
   pages. Under "If there's no input", choose **Ask For** › Text (or Dictate Text, if you'd rather speak).
2. **Get Contents of URL**: the URL is your Supabase project address followed by `/functions/v1/capture-in`. Method POST.
   Header `x-capture-token` set to your token. Request Body JSON: `text` = Shortcut Input, `process` = true (or false
   to keep it as a draft only), `source` = Shortcut. A shared page can also send `title` and `url`; the function joins
   them without repeating a line.
3. Optional: **Show Notification** with the result.

Then put it where you want it:
- **Share sheet**: it shows up there after step 1 (scroll the app row to the end, then Edit Actions to move it up).
- **Next to the app on the Home Screen**: in the shortcut's Share menu, Add to Home Screen.
- **Control Center or the Lock Screen**: edit Control Center (or the Lock Screen), Add a Control, Shortcuts, pick it.
- **Action button**: Settings › Action Button › Shortcut.
- **Siri**: "Hey Siri, Capture to Second Thoughts".

If the token ever leaks, change `CAPTURE_TOKEN`; the old one stops working at once.

## 3. A link that opens a new capture
`/?capture` opens the app with a new capture; `/?capture=some%20text` fills it in. The manifest's Quick Capture and
share target use the same link. (On iPhone a Shortcut's Open URLs opens Safari, not the Home Screen app, so use the
Shortcut above there instead.)
