import { installSheets } from "./sheet";
import "./appearance";
import { supabase, configured } from "./supabase";
import { installPlatform } from "./platform";
import { installNetStatus } from "./netStatus";
import { isNetErr, storedUserId, forgetAll } from "./offline";
import { importZip } from "./importZip";
import { showGate, isResetLink } from "./auth";
import { logoMarkSvg } from "./components/logo";
import { APP_NAME, APP_SLUG, TAGLINE } from "./brand";
import { installDemo } from "./demo";
import * as commands from "./commands";
import * as tags from "./tags";
import * as imageTags from "./imageTags";
import * as convert from "./convert";
import * as attention from "./attention";
import * as search from "./search";
import * as find from "./find";
import * as exportView from "./exportView";
import * as dates from "./dates";
import * as eventTime from "./eventTime";
import * as mergeItems from "./mergeItems";
import * as basics from "./basics";
import * as roughDates from "./roughDates";
import * as visual from "./visual";
import * as library from "./library";
import * as kinds from "./kinds";
import * as workPersonal from "./workPersonal";
import * as about from "./about";
import * as sourceNotes from "./sourceNotes";
import * as processing from "./processing";
import * as when from "./when";
import * as names from "./names";
import * as rules from "./rules";
import * as captureKind from "./captureKind";
import * as noteType from "./noteType";
import * as glossary from "./glossary";
import * as documents from "./documents";
import * as docText from "./docText";
import * as docAi from "./docAi";
import * as readPictures from "./readPictures";
import * as titles from "./titles";
import * as lessons from "./lessons";
import * as timeline from "./timeline";
import * as dayActivity from "./dayActivity";
import * as activity from "./activity";
import * as lens from "./lens";
import * as digest from "./digest";
import { Conversation } from "./assistant";
import { installTapFeedback } from "./busy";
import { setPref, EVENT as PREFS_EVENT } from "./prefs";

// every tap shows it was felt; work it starts locks the control and shows progress (src/busy.ts)
installTapFeedback();
import * as inbound from "./inbound";
import * as mailSweep from "./mailSweep";
import * as exif from "./exif";
import * as photoPick from "./photoPick";
import * as drop from "./drop";
import * as ties from "./ties";
import * as updates from "./updates";
import { installAppUpdate } from "./appUpdate";
import * as sensitive from "./sensitive";
import * as calMatch from "./calMatch";
import * as calSkip from "./calSkip";
import * as reviewPeek from "./reviewPeek";
import * as lightEdit from "./lightEdit";
import * as voice from "./voice";
import * as recorder from "./recorder";
import * as enex from "./enex";
import * as blockSize from "./blockSize";
import * as motion from "./motion";
import * as doneTasks from "./doneTasks";
import * as personDupes from "./personDupes";
import * as morning from "./morning";
import * as keyDates from "./keyDates";
import * as recSuggest from "./recSuggest";
import * as eventDates from "./eventDates";
import * as heard from "./heard";
import * as nest from "./nest";
import * as places from "./places";
import { installMaps, pick as pickPin } from "./placeMap";
import { installGestures } from "./gestures";
import * as notify from "./notify";
import * as reminders from "./reminders";
import { installRowSwipes, openSwipeSettings } from "./rowSwipe";
import { installCombos } from "./combo";
import { installTimePick } from "./timePick";
import { installDatePick } from "./datePick";
import * as liveText from "./liveText";
import * as liveEditor from "./liveEditor";

// the assistant layer, for the legacy app (public/legacy/app.js) to use
(window as unknown as { tabulaAssistant: unknown }).tabulaAssistant = { ...commands, Conversation };
// the note editor that looks like reading: Markdown drawn as lines, typed into in place (src/liveText.ts, src/liveEditor.ts)
(window as unknown as { tabulaRte: unknown }).tabulaRte = { ...liveText, ...liveEditor };
// the tags read layer (docs/product/plan-tags.md), for the legacy app; set before the app's script loads
(window as unknown as { tabulaTags: unknown }).tabulaTags = { ...tags, ...imageTags }; // images file through src/imageTags.ts
// converting an item to another kind (src/convert.ts)
(window as unknown as { tabulaConvert: unknown }).tabulaConvert = convert;
// attention tiles, priority cap and the Waiting for follow-up rule (src/attention.ts)
(window as unknown as { tabulaAttention: unknown }).tabulaAttention = attention;
// prefix search (@ # >) and Export This View (src/search.ts, src/exportView.ts)
(window as unknown as { tabulaSearch: unknown }).tabulaSearch = search;
// search everywhere: the instant search and the AI search settings (src/find.ts, `FD` in app.js)
(window as unknown as { tabulaFind: unknown }).tabulaFind = find;
(window as unknown as { tabulaExport: unknown }).tabulaExport = exportView;
// due periods (a week or a month), durations and the day's capacity (src/dates.ts)
(window as unknown as { tabulaDates: unknown }).tabulaDates = dates;
// clock times in titles and same-event matching, moved out of app.js (`TM` there)
(window as unknown as { tabulaTime: unknown }).tabulaTime = eventTime;
// day strings, dates for people and text helpers, moved out of app.js (`BX` there)
(window as unknown as { tabulaBasics: unknown }).tabulaBasics = basics;
// rough dates ("summer 1998"), moved out of app.js (`RD` there)
(window as unknown as { tabulaRough: unknown }).tabulaRough = roughDates;
// the desktop's icons, kind tiles, source icons and Inbox layouts (src/visual.ts, `VZ` in app.js)
(window as unknown as { tabulaVisual: unknown }).tabulaVisual = visual;
(window as unknown as { tabulaLibrary: unknown }).tabulaLibrary = library;
// types and kinds: an Event is a Meeting, a Call, a Trip…; a Note is a Day note or a Source (src/kinds.ts, `KN` in app.js)
(window as unknown as { tabulaKinds: unknown }).tabulaKinds = kinds;
// Work or Personal, worked out per link: relationship, family, shared organizations (src/workPersonal.ts, `WP` in app.js)
(window as unknown as { tabulaWP: unknown }).tabulaWP = workPersonal;
(window as unknown as { tabulaAbout: unknown }).tabulaAbout = about;
// source notes: Day notes, long reflections across spheres, source documents (src/sourceNotes.ts)
(window as unknown as { tabulaSources: unknown }).tabulaSources = sourceNotes;
// everything is processed, and read again when processing learns something new (src/processing.ts, `PX` in app.js)
(window as unknown as { tabulaProc: unknown }).tabulaProc = processing;
// a day and a time in typed words ("lunch Friday at noon"), moved out of app.js (`WH` there)
(window as unknown as { tabulaWhen: unknown }).tabulaWhen = when;
// is a word really someone's name, moved out of app.js (`NM` there)
(window as unknown as { tabulaNames: unknown }).tabulaNames = names;
// a list's filters, words box and rules, moved out of app.js (`RU` there)
(window as unknown as { tabulaRules: unknown }).tabulaRules = rules;
// the local reading of a capture (task, event or note, and why), moved out of smartParse in app.js (`CK` there)
(window as unknown as { tabulaKind: unknown }).tabulaKind = captureKind;
// notes that are really a task, an event, or a reflection that belongs in its event (src/noteType.ts, `NTY` in app.js)
(window as unknown as { tabulaNoteType: unknown }).tabulaNoteType = noteType;
// the glossary: the owner's own spellings for processing to use (src/glossary.ts, `GL` in app.js)
(window as unknown as { tabulaGloss: unknown }).tabulaGloss = glossary;
// short descriptive titles: the full text moves into the body (src/titles.ts)
(window as unknown as { tabulaTitles: unknown }).tabulaTitles = titles;
// what the AI learns from the owner's Dismiss reasons and corrections (src/lessons.ts)
(window as unknown as { tabulaLessons: unknown }).tabulaLessons = lessons;
(window as unknown as { tabulaSensitive: unknown }).tabulaSensitive = sensitive;
// where completed tasks go in a list: kept in place, at the bottom of their section, or hidden (src/doneTasks.ts)
(window as unknown as { tabulaDone: unknown }).tabulaDone = doneTasks;
// why two people look like duplicates, and what merging them would do (src/personDupes.ts)
(window as unknown as { tabulaDupes: unknown }).tabulaDupes = personDupes;
// the Timeline layout: what goes on a person's rail and in what order (src/timeline.ts)
(window as unknown as { tabulaTimeline: unknown }).tabulaTimeline = timeline;
// what merging items carries over, so nothing on the folded ones is lost (src/mergeItems.ts)
(window as unknown as { tabulaMerge: unknown }).tabulaMerge = mergeItems;
// what each day held, for the Month grid, the Year in days and the photo strips on a timeline (src/dayActivity.ts)
(window as unknown as { tabulaDays: unknown }).tabulaDays = dayActivity;
// the day's activity log: what was added, changed, finished in the app each day (src/activity.ts)
(window as unknown as { tabulaActivity: unknown }).tabulaActivity = activity;
// lenses and the Digest for a page's connected items (src/lens.ts, src/digest.ts)
(window as unknown as { tabulaLens: unknown }).tabulaLens = lens;
(window as unknown as { tabulaDigest: unknown }).tabulaDigest = digest;
// settings that follow the owner across devices (src/prefs.ts): the app saves them with set and redraws on the event
(window as unknown as { tabulaPrefs: unknown }).tabulaPrefs = { set: setPref, event: PREFS_EVENT };
// documents: reading a link or a drop, the new record, and the text read from a page or file (src/documents.ts, src/docText.ts)
(window as unknown as { tabulaDocuments: unknown }).tabulaDocuments = { ...documents, ...docText, ...docAi, ...readPictures };

// capture from outside the app: the forwarding address, forwarded email as capture text, and /?capture links (src/inbound.ts)
(window as unknown as { tabulaInbound: unknown }).tabulaInbound = { ...inbound, ...exif };
// reading Gmail as whole threads: reviewed days, threads read, the thread as text (src/mailSweep.ts)
(window as unknown as { tabulaMail: unknown }).tabulaMail = mailSweep;
// picking from a pile of imported photos: by day or event, the best one or two (src/photoPick.ts)
(window as unknown as { tabulaPhotoPick: unknown }).tabulaPhotoPick = photoPick;
// what a drop from the computer becomes, and what is refused as too large (src/drop.ts)
(window as unknown as { tabulaDrop: unknown }).tabulaDrop = drop;
// is a calendar event one the owner already has: its link, or the same time and a word in common (src/calMatch.ts)
(window as unknown as { tabulaCalMatch: unknown }).tabulaCalMatch = calMatch;
// which calendar events are marked "won't add": learned from the owner's dismissals, his own only by default (src/calSkip.ts)
(window as unknown as { tabulaCalSkip: unknown }).tabulaCalSkip = calSkip;
// what a suggestion says in Start the Day and Close the Day, and its peek sheet (src/reviewPeek.ts)
(window as unknown as { tabulaPeek: unknown }).tabulaPeek = reviewPeek;
// the ✨ menu's Light edit: its prompt, the questions it asks, and what changed (src/lightEdit.ts)
(window as unknown as { tabulaLight: unknown }).tabulaLight = lightEdit;
// voice notes: recording in pieces, the transcript, the automatic clean-up and where the words go (src/voice.ts, src/recorder.ts)
(window as unknown as { tabulaVoice: unknown }).tabulaVoice = { ...voice, ...recorder };
(window as unknown as { tabulaEnex: unknown }).tabulaEnex = enex;
// how wide a block on Today is: a third, half, two thirds or full, and where a dragged edge snaps (src/blockSize.ts)
(window as unknown as { tabulaBlockSize: unknown }).tabulaBlockSize = blockSize;
// how sheets, panels, pages and new rows move in and out (src/motion.ts)
(window as unknown as { tabulaMotion: unknown }).tabulaMotion = motion;
motion.watchMenus();
// relationships between people, households and the suggestions that fill them in (src/ties.ts)
(window as unknown as { tabulaTies: unknown }).tabulaTies = ties;
// the morning review: reflection prompts and the summary line; open() is what the morning notification calls (src/morning.ts)
(window as unknown as { tabulaMorning: unknown }).tabulaMorning = morning;
// a tap on the morning notification opens /?open=morning-review: turn it into #morning before the app reads the address
morning.takeOpenParam();
// updates to records the owner has, read from what notes say (src/updates.ts)
(window as unknown as { tabulaUpdates: unknown }).tabulaUpdates = updates;
// birthdays, anniversaries and other key dates on people, and the upcoming ones Today shows (src/keyDates.ts)
(window as unknown as { tabulaKeyDates: unknown }).tabulaKeyDates = keyDates;
// the Suggested box on tasks, events, notes, documents and people (src/recSuggest.ts)
(window as unknown as { tabulaRecSuggest: unknown }).tabulaRecSuggest = recSuggest;
// names caught while writing a capture, and what each likely is (src/heard.ts, `HD` in app.js)
(window as unknown as { tabulaHeard: unknown }).tabulaHeard = heard;
// days an event's title, details or linked items give that its saved days don't (src/eventDates.ts, `EDT` in app.js)
(window as unknown as { tabulaEventDates: unknown }).tabulaEventDates = eventDates;
// events inside events: a trip and what happens on it, a wedding and its weekend (src/nest.ts)
(window as unknown as { tabulaNest: unknown }).tabulaNest = nest;
// places: restaurants, churches, workplaces, towns and states, and the maps that show them (src/places.ts, src/placeMap.ts)
(window as unknown as { tabulaPlaces: unknown }).tabulaPlaces = places;
installMaps();
(window as unknown as { tabulaMaps: unknown }).tabulaMaps = { pick: pickPin };

// notifications on this device, the app icon's badge and task reminders (src/notify.ts, src/reminders.ts, supabase/functions/push)
(window as unknown as { tabulaNotify: unknown }).tabulaNotify = { ...notify, reminders };
notify.install();

// sheets close by dragging down, the left edge goes back, Today, Month and Year swipe (src/gestures.ts)
installGestures();
// every sheet laid out like an iOS sheet: navigation bar, grouped rows, footnotes (src/sheet.ts)
installSheets();
// swipe actions on rows, chosen in Settings › Swipe Actions… (src/rowSwipe.ts, src/swipeActions.ts)
installRowSwipes();
// every text box with a list filters as you type and offers "Add new …" (src/combo.ts)
installCombos();
// an event's Time box keeps typing and gets an hour grid you tap or slide across (src/timePick.ts)
installTimePick();
// a date shown in an item's details: tap for the date wheel, press and hold and slide to run through days (src/datePick.ts)
installDatePick();
(window as unknown as { tabulaSwipe: unknown }).tabulaSwipe = { openSettings: openSwipeSettings };

// development only: /?demo opens the app on made-up sample data, with no sign-in (see src/demo.ts)
const DEMO = import.meta.env.DEV && new URLSearchParams(location.search).has("demo");

let started = false;
async function start() {
  if (started) return;
  started = true;
  document.body.classList.remove("gate");
  const c = document.getElementById("content");
  if (c) c.innerHTML = `<p class="mute">Loading…</p>`;
  if (DEMO) installDemo(); else { installNetStatus(); await installPlatform(); }
  const w = window as unknown as { tabulaApp: boolean; tabulaImportZip: (f: File) => Promise<void> };
  w.tabulaApp = true;
  (window as unknown as { tabulaBrand: unknown }).tabulaBrand = { name: APP_NAME, slug: APP_SLUG, tagline: TAGLINE, mark: (size: number) => logoMarkSvg({ size }) };
  w.tabulaImportZip = importZip;
  const s = document.createElement("script");
  s.src = `/legacy/app.js?v=${__BUILD_ID__}`; // new on every build, so a deployed change is never hidden by a cached copy
  document.body.appendChild(s);
}

if (!DEMO) installAppUpdate(); // a new deploy is picked up when the app comes back to the screen (src/appUpdate.ts)
(async () => {
  if (DEMO) return start();
  if (!configured) return showGate("unconfigured");
  const resetting = isResetLink();
  const { data, error } = await supabase.auth.getSession();
  /* with no connection and a sign-in that has run out, the session can't be refreshed yet but is still on the device: open
     the local copy (src/offline.ts); supabase-js refreshes it once the connection is back */
  if (!data.session && !resetting && storedUserId() && (navigator.onLine === false || isNetErr(error))) return start();
  if (data.session && resetting) return showGate("reset", { email: data.session.user.email || "", onDone: start });
  if (data.session) return start();
  showGate(resetting ? "forgot" : "signin");
  supabase.auth.onAuthStateChange((ev, session) => {
    if (ev === "PASSWORD_RECOVERY") return showGate("reset", { email: session?.user.email || "", onDone: start });
    if (session && ev === "SIGNED_IN" && !isResetLink()) start();
  });
})();

// installed to the home screen: the service worker keeps the app's own files on the device (public/sw.js)
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    /* offline from the first visit: hand the worker the app files this page already loaded (public/sw.js keeps them) */
    setTimeout(() => navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({
      keep: performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.startsWith(location.origin)),
    })).catch(() => {}), 4000);
  });
}

// sign-out for the app's Data page
(window as unknown as { tabulaSignOut: () => Promise<void> }).tabulaSignOut = async () => { await supabase.auth.signOut(); await forgetAll(); location.reload(); }; // and the local copy (src/offline.ts)
