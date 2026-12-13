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

## 4. A month of photos at once
Two ways; both end in **Photos to sort**, a review that keeps the best one or two of each day or event:
- **In the app** (no setup): Data › Capture from outside the app › **Import from Photos…**. In the iPhone photo picker,
  select many at once (drag across them, or select an album's photos). Nothing is uploaded until you press Add, and then
  only the photos you keep, shrunk to 1280 px.
- **A Shortcut** that finds them for you, named "Send Photos to Second Thoughts":
  1. **Find Photos** where Date Taken is in the last 1 month (and, if you like, Is Favorite, or Is not a Screenshot), sorted
     by Date Taken, limit 500.
  2. **Repeat with Each**: Get Details of Images (Date Taken) › Format Date (ISO 8601) › Resize Image to width 1024 ›
     Convert Image to JPEG (quality 0.6) › Base64 Encode › **Get Contents of URL** as in section 2, Request Body JSON:
     `images` = a list holding one Dictionary (`data` = Base64 Encoded, `taken` = Formatted Date), `import` = true.
     One photo per request keeps each request small; a month of photos takes a few minutes.
  The photos wait in the Inbox under Photos to sort. What you don't keep is removed from the app when you press Add.

In the review: choose **One a Day**, **One per Event** (photos taken during an event on your calendar, half an hour either
side), **Two a Day** or **All**; Skip screenshots; Only days with events. Tap a photo to keep or drop it. Each day or event
goes to the event it was taken during, or "Just the day" (it stays in Images on that date); tap that chip to Find another
event, task or note, or to tag a person in that group's photos.

## 5. Voice Memos and other recordings
For talking with the phone in your pocket (a web app loses the microphone when the phone locks), record in Apple's Voice
Memos, then share the memo to the app. It is stored as a voice note (Library › Audio) and transcribed on the server straight
away; the next time the app is open it tidies the words (the same Light edit + structure pass as a recording in the app) and
makes a note from them, with the audio attached. Needs the `OPENAI_API_KEY` secret (Supabase › Edge Functions › Secrets) and
the `CAPTURE_TOKEN` set up in section 2.

Make a shortcut named "Send to Second Thoughts":
1. In its settings (ⓘ), turn on **Show in Share Sheet** and set it to receive **Files** and **Media** only.
2. **Get Details of Files** three times on Shortcut Input: Name, File Extension, Creation Date. Then **Format Date** (the
   Creation Date): ISO 8601, include time.
3. **Get Contents of URL**: the same URL as section 2 (`…/functions/v1/capture-in`), method POST. Headers:
   `x-capture-token` = your token, `x-file-name` = Name, a dot, File Extension (type the dot between the two variables),
   `x-recorded` = Formatted Date, `Content-Type` = `audio/mp4` (the extension wins when it says otherwise).
   Request Body: **File**, set to Shortcut Input.
4. Optional: **Show Notification** with the result (`{"ok":true,...}` when it worked).

In Voice Memos, tap a memo, tap ••• › Share, then "Send to Second Thoughts". The same works for any recording another app
can share: a voice message in WhatsApp or Messages (press and hold › Share or Save, then Files), an audio file in the Files
app, or an audio attachment in Evernote (open it › Share). Files up to 50 MB (about 4 hours of a Voice Memo) are taken; long
ones are cut into parts for the transcript and play back part by part; formats the speech service doesn't read (AMR, AIFF)
are converted in the app.

On a computer, drag audio files anywhere into the app, or Library › Audio › + Add audio, or an item's … › Add Audio File…
(its words then go into that item). A file already brought in (same name and size) is skipped.

## 5a. Evernote notes
On a computer, in Evernote: select notes (or a notebook), File › Export Notes…, choose ENEX. Drag the .enex file into the app
(or Library › Audio › + Add audio and pick it). After a confirm that counts the notes, recordings, pictures and files, every note
comes in as a note here, whole: its title and date, its typed text (lists, checkboxes ☐ ☑ and links kept as plain text), then its
recordings' cleaned-up words below it, with the recordings kept as voice notes on it, its pictures as its images and its other files
attached. Its Evernote tags become tags here (an existing tag with the same name is used). Notes already imported are skipped, so
exporting the same notebook again later brings in only what's new. Undo on the closing message archives what was imported. A few
notes are processed straight away; a big import is processed by the daily sweep, a dozen notes a day (Settings › Sweeps can read
more). Dropped on one item, a one-note export goes into that item instead.

## 6. A link that opens a new capture
`/?capture` opens the app with a new capture; `/?capture=some%20text` fills it in. The manifest's Quick Capture and
share target use the same link. (On iPhone a Shortcut's Open URLs opens Safari, not the Home Screen app, so use the
Shortcut above there instead.)
