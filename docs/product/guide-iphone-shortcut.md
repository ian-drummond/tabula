# Capture from outside the app

Ways to get something into Second Thoughts without opening it first. Text and email land as a capture and are processed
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

## 3. Photos, from the Photos app
A second Shortcut sends photos to the same `capture-in` function, made small first. The next time the app opens, a
**Shared photos** sheet shows them, one day at a time, with what is on the day they were taken (events first, then tasks
and notes) and a Find field for any event, task, note or person. Tap one: the photos are attached (a person is tagged
instead), with Undo. Keep in Images leaves them unattached in Library › Images; × asks again next time.

Make a shortcut named "Add to Second Thoughts":
1. In its settings (ⓘ), turn on **Show in Share Sheet** and set it to receive **Images** only.
2. **Repeat with Each** item in Shortcut Input:
   - **Get Details of Images**: Date Taken. Then **Format Date**: ISO 8601, include time.
   - **Resize Image**: Repeat Item to width 1280 (keeps the height in proportion). Smaller saves more space; 1280 is
     sharp on a phone.
   - **Convert Image** to JPEG, quality about 0.7.
   - **Base64 Encode** the converted image (line breaks: None).
   - **Dictionary**: `data` = Base64 Encoded, `taken` = Formatted Date.
3. After the repeat: **Get Contents of URL**, the same URL, method and `x-capture-token` header as above. Request Body
   JSON: `images` = Repeat Results (an array). Optional `text`: a caption, kept as the photos' description.
4. Optional: **Show Notification** with the result.

Up to 20 photos at a time, each under 2 MB after resizing. In Photos, select the photos, tap Share, then "Add to Second
Thoughts". Photos added inside the app (an item's Add Images) also keep the date they were taken now.

## 4. A link that opens a new capture
`/?capture` opens the app with a new capture; `/?capture=some%20text` fills it in. The manifest's Quick Capture and
share target use the same link. (On iPhone a Shortcut's Open URLs opens Safari, not the Home Screen app, so use the
Shortcut above there instead.)
