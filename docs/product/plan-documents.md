# Plan: documents
Status: steps 1 to 4 merged (2026-12-03); step 5 built in part (title and summary; the Inbox suggestions of people, tags and
sphere, OCR and the "changed in Drive" hint are not built). Supersedes the "Drive" half of `plan-google-and-attachments.md`. One decision waits on the owner
(see "Open decision").

## What the owner asked for
A new **document** item kind. The file itself lives somewhere else (Google Drive, or any link); the app keeps the link and the
stripped-down text. Ideally:
- Drag a Google Doc into the app and get a new document with the link, the text scraped out and a title applied.
- Not only Google Drive: any link or file can become a document.
- A file uploaded straight to the app can go into a "Second Thoughts" folder in the owner's Drive. The owner may then move it
  anywhere in Drive and the link must keep working.

## The record
An item with `kind: "document"` (saved only through `save("items", …)`):
- `title`; the stripped text in the item's body so the existing full-text index covers it (confirm the field in PR 1); a cap of
  about 200,000 characters, with a note when cut.
- `source`: `{ provider: "gdrive" | "web" | "upload" | "other", url, fileId?, mime?, bytes?, fetchedAt, textStatus: "ok" | "none" | "failed" }`.
- Usual item fields: day (date added), sphere, people, tags, `sensitive` (kept out of exports like other sensitive items).
- No due date, status or list. Convert to and from a note works (`src/convert.ts`: add `document` to `KINDS`; its own fields
  go into `was.document`).
- **A moved Drive file keeps its link** because the link is built from the Drive `fileId`, never from a folder path. A moved
  file keeps its id. If Drive says the file is gone or trashed, the page says "No longer in Drive" and keeps the saved text.

## Ways in
1. **Drop or paste a link.** Whole-window drop target plus paste in Quick Add. Reads `text/uri-list`, then `text/plain`, then
   `text/html`. What Drive's own file list puts in a drag is not something Claude can check from here, so this is a thing to
   try in PR 3; paste always works as the fallback.
2. **Drop or pick a file from the computer** (txt, md, PDF, Word first). Text is extracted in the browser (parsers loaded only
   when needed). The original goes where Settings › Attachments says: the app's storage, the owner's Drive, or nowhere (text and
   a note that the original is not kept).
3. **Command `add_document`** (`src/commands.ts`, with `touches` for Undo) so the assistant can do it too. Refresh text is a
   command as well.

## Getting the text
- **Google Docs, Slides:** Drive `files.export` as plain text. **Sheets:** export as CSV (first sheet only; say so).
- **Other Drive files (PDF, Word):** download, then parse in the Edge Function (size cap about 10 MB).
- **Any web page:** a new Edge Function `fetch-doc` fetches and strips it. SSRF guard: https only, no private or loopback
  addresses, redirects re-checked, byte and time caps. Pages that need a login or JavaScript come back with the title and link
  only, `textStatus: "none"`.
- **Scans and images:** no OCR in v1; the document is saved with its link and "No text found".

## Title, summary, suggestions
- Title: the Drive file name, the page's title, or the file name. If it is generic ("Untitled document", "IMG_1234", a
  hash), the AI proposes one from the first ~3,000 characters (existing `ai` function and its daily cap). The title is applied
  with an Undo toast.
- A one-line summary on the page, same call.
- People, tags and sphere: dropping is a clear capture, so the document is added without asking. The AI's suggestions
  appear as an Inbox proposal only when it had to work something out (owner preference).

## Drive upload
- Appearance › attach gets a third choice, "My Google Drive" (now "In the app" or "Link only"). The `google` function creates
  the "Second Thoughts" folder on first use (`drive.file` is enough: the app made it) and uploads there; the record stores
  `fileId` and the file's `webViewLink`.
- Existing `files` attachments on tasks, notes and events gain `where: "drive"` the same way, so one setting covers both.

## Open decision: how the app may read Drive
Dropping a Google Doc link only works if the app can read a file it did not create.
- **`drive.readonly`** (recommended): read-only access to the owner's whole Drive. Needed for "drop a link, get the text".
  The app only ever fetches a file the owner dropped. It is a restricted Google scope, which only matters for publishing an
  app; with the owner as the sole test user it needs no review. Costs one added scope in Google Auth Platform › Data Access and a
  Disconnect/Connect on the Data page.
- **Google Picker with `drive.file`:** no new permission, but the owner must pick each file in a Google window; pasting or
  dropping a link cannot work. Rejected for this reason.
Writing stays on `drive.file`.

## Order of work (one small pull request each)
1. `document` kind: record, list and page, convert, search, export, `add_document`, drop or paste a link with the title and
   link only. No Google, no server change.
2. Text from the web (`fetch-doc`) and from files on the computer (browser parsing), stored in the app or not kept.
3. Google reading: `drive.readonly`, export and download in the `google` function, Drive links become full documents. Owner
   steps: add the scope, Actions deploys the function, Disconnect and Connect Google. Update `guide-google-setup.md`.
4. Drive upload into "Second Thoughts"; `where: "drive"` for documents and attachments.
5. AI title, summary and suggestions; Refresh text; then later: OCR for scans, a "changed in Drive since" hint.

## Notes for the build
- `kind` is read in many places in `public/legacy/app.js` (every `kind === "note"` style check), the assistant, exports and
  the tags layer. PR 1 must go through each, with tests first for the parts moved to `src/`.
- The legacy app already accepts dropped files onto an item row to attach them (`addMany`, near the `hasF` handlers); the new
  window-level drop must not fight it. A row drop stays an attachment; a drop anywhere else makes a document.
- Read `docs/DESIGN.md` before any interface work: no new kind of popup, and the drop hint should reuse an existing
  component.
- Extracted text goes to the AI only for the title call (first ~3,000 characters). The daily backup includes document text
  but not the original files.
