/* The note editor that looks like reading (owner, 2026-12-17: "I don't like how the note displays differently when editing vs
   not. Should be the same. Also, the editor should be more beautiful, like Slack or Evernote or Confluence").

   An item's text stays plain Markdown. This module draws it as lines that look like the formatted read view, while every
   character of the Markdown stays in the page: the markers (**, ##, "- ", "[ ] ") sit in hidden spans, so the text of the
   drawn lines is exactly the stored text and a caret offset is an offset into it. src/liveEditor.ts makes the same lines
   editable; the read view draws them too, so reading and typing look the same.

   Pure functions only (no DOM): what a line is, its HTML, and the formatting commands as changes to the text. */

export interface Cb {
  /** plain words to HTML (escaped; app.js adds the tinted links of the people tagged on the item) */
  plain(s: string): string
  /** an inline image token's HTML, or "" when there is no such image */
  img(id: string): string
}

export type Kind = "blank" | "p" | "h" | "li" | "ol" | "quote" | "hr"
export interface Line {
  kind: Kind
  /** characters before the words: "## ", "  - ", "1. ", "> " (a list's "[ ] " is not part of it) */
  pre: number
  /** heading level 1-4 */
  level?: number
  /** list depth from the leading spaces (two spaces a step) */
  depth?: number
  /** a checklist item: " " open, "x" done */
  check?: " " | "x"
  /** the number of an ordered item as typed */
  num?: string
}

export const esc = (s: string) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const HEAD = /^(#{1,4})([ \t]+)/
const HR = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/
const QUOTE = /^>[ \t]?/
const UL = /^(\s*)([-*+•])([ \t]+)/
const OL = /^(\s*)(\d+[.)])([ \t]+)/
const CHECK = /^\[( |x|X)\][ \t]+/

/** what a line of Markdown is, as the read view (mdRender in app.js) draws it */
export function lineOf(s: string): Line {
  if (!s.trim()) return { kind: "blank", pre: 0 }
  let m = s.match(HEAD)
  if (m) return { kind: "h", pre: m[0].length, level: m[1].length }
  if (HR.test(s)) return { kind: "hr", pre: s.length }
  m = s.match(QUOTE)
  if (m) return { kind: "quote", pre: m[0].length }
  m = s.match(UL)
  if (m) {
    const c = s.slice(m[0].length).match(CHECK)
    return { kind: "li", pre: m[0].length, depth: depthOf(m[1]), check: c ? (c[1] === " " ? " " : "x") : undefined }
  }
  m = s.match(OL)
  if (m) return { kind: "ol", pre: m[0].length, depth: depthOf(m[1]), num: m[2] }
  return { kind: "p", pre: 0 }
}
const depthOf = (sp: string) => Math.min(6, Math.floor(sp.replace(/\t/g, "    ").length / 2))

const mk = (s: string, cls = "mk") => `<span class="${cls}">${esc(s)}</span>`

/* inline marks, in the order the read view applies them; the earliest match wins, ties go to the first listed */
const INLINE: { k: string; rx: RegExp }[] = [
  { k: "code", rx: /`([^`]+)`/ },
  { k: "img", rx: /\[img:([\w-]+)\]/ },
  { k: "link", rx: /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/ },
  { k: "b", rx: /\*\*([^*]+?)\*\*/ },
  { k: "s", rx: /~~([^~]+?)~~/ },
  { k: "i", rx: /(?<![*\w])\*([^*\s][^*]*?)\*(?![*\w])/ },
  { k: "url", rx: /(?<=^|[\s(])https:\/\/[^\s<)]+/ },
]

/** a run of words with its inline marks; every character of `s` is kept (markers in hidden spans) */
export function inlineHtml(s: string, cb: Cb): string {
  let out = ""
  let rest = s
  for (let guard = 0; rest && guard < 2000; guard++) {
    let best: { k: string; m: RegExpExecArray } | null = null
    for (const p of INLINE) {
      const m = p.rx.exec(rest)
      if (m && (!best || m.index < best.m.index)) best = { k: p.k, m }
    }
    if (!best) break
    const { k, m } = best
    if (m.index) out += cb.plain(rest.slice(0, m.index))
    const all = m[0]
    if (k === "code") out += `<span class="tk">${mk("`")}<code>${esc(m[1])}</code>${mk("`")}</span>`
    else if (k === "img") out += `<span class="rimg" contenteditable="false" data-md="${esc(all)}">${cb.img(m[1])}</span>`
    else if (k === "link")
      out += `<span class="tk">${mk("[")}<a class="rlk" href="${esc(m[2])}" target="_blank" rel="noopener">${esc(m[1])}</a>${mk("](" + m[2] + ")")}</span>`
    else if (k === "url") out += `<a class="rlk" href="${esc(all)}" target="_blank" rel="noopener">${esc(all)}</a>`
    else {
      const t = k === "b" ? "**" : k === "s" ? "~~" : "*"
      const tag = k === "b" ? "b" : k === "s" ? "s" : "i"
      out += `<span class="tk">${mk(t)}<${tag}>${inlineHtml(m[1], cb)}</${tag}>${mk(t)}</span>`
    }
    rest = rest.slice(m.index + all.length)
  }
  return out + (rest ? cb.plain(rest) : "")
}

/** one line as the editor and the read view draw it: a div whose text (hidden spans included, widgets by data-md) is the line */
export function lineHtml(s: string, cb: Cb, at?: number): string {
  const L = lineOf(s)
  const pre = s.slice(0, L.pre)
  let body = s.slice(L.pre)
  let cls = "rl rl-" + L.kind
  let head = ""
  let style = ""
  if (L.kind === "h") {
    cls += " rl-h" + L.level
    head = mk(pre, "mk pre")
  } else if (L.kind === "quote") head = mk(pre, "mk pre")
  else if (L.kind === "hr") {
    head = mk(pre, "mk pre")
    body = ""
  } else if (L.kind === "li" || L.kind === "ol") {
    style = ` style="--d:${L.depth || 0}"`
    if (L.kind === "li") head = mk(pre, "mk pre")
    else {
      const ind = pre.match(/^\s*/)![0]
      head = (ind ? mk(ind, "mk pre") : "") + mk(pre.slice(ind.length), "oln")
    }
    if (L.check) {
      const c = body.match(CHECK)![0]
      cls += " rl-ck" + (L.check === "x" ? " rl-done" : "")
      head += `<span class="ck" contenteditable="false" data-md="${esc(c)}" role="checkbox" aria-checked="${L.check === "x"}"></span>`
      body = body.slice(c.length)
    }
  }
  const inner = body ? inlineHtml(body, cb) : ""
  /* an empty line keeps a <br> so a caret has somewhere to sit */
  return `<div class="${cls}"${style}${at != null ? ` data-i="${at}"` : ""}>${head}${inner || "<br>"}</div>`
}

/** the whole text as lines */
export function docHtml(md: string, cb: Cb): string {
  return String(md || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => lineHtml(l, cb))
    .join("")
}

/* ---------- formatting commands: changes to the text and the selection ---------- */

export interface Edit {
  v: string
  a: number
  b: number
}

const lineStart = (v: string, i: number) => v.lastIndexOf("\n", i - 1) + 1
const lineEnd = (v: string, i: number) => {
  const e = v.indexOf("\n", i)
  return e < 0 ? v.length : e
}

/** where the caret may stand in a line: never inside the hidden prefix of a heading, list item, quote or rule */
export function minCol(line: string): number {
  const L = lineOf(line)
  if (L.kind === "hr") return L.pre
  if (L.check) return L.pre + line.slice(L.pre).match(CHECK)![0].length
  return L.pre
}

/** **bold**, *italic*, ~~strike~~ and `code` around the selection, or off again when it already has them */
export function toggleWrap(e: Edit, m: string): Edit {
  const { v } = e
  let { a, b } = e
  if (a > b) [a, b] = [b, a]
  const n = m.length
  /* already wrapped just outside the selection, or the selection includes the markers */
  if (v.slice(a - n, a) === m && v.slice(b, b + n) === m && !(m === "*" && (v[a - n - 1] === "*" || v[b + n] === "*")))
    return { v: v.slice(0, a - n) + v.slice(a, b) + v.slice(b + n), a: a - n, b: b - n }
  const sel = v.slice(a, b)
  if (sel.length > 2 * n && sel.startsWith(m) && sel.endsWith(m)) return { v: v.slice(0, a) + sel.slice(n, -n) + v.slice(b), a, b: b - 2 * n }
  if (a === b) return { v: v.slice(0, a) + m + m + v.slice(b), a: a + n, b: a + n }
  /* keep spaces at the ends outside the markers, or the mark doesn't take */
  const lead = sel.length - sel.trimStart().length
  const tail = sel.length - sel.trimEnd().length
  const core = sel.trim()
  if (!core) return e
  const a2 = a + lead
  const b2 = b - tail
  return { v: v.slice(0, a2) + m + core + m + v.slice(b2), a: a2 + n, b: b2 + n }
}

export type Block = "p" | "h1" | "h2" | "h3" | "bullet" | "num" | "check" | "quote"

const strip = (l: string) => {
  const L = lineOf(l)
  if (L.kind === "hr") return l
  let s = l.slice(L.pre)
  if (L.check) s = s.replace(CHECK, "")
  return s
}
const indentOf = (l: string) => {
  const L = lineOf(l)
  return L.kind === "li" || L.kind === "ol" ? l.match(/^\s*/)![0] : ""
}
const isBlock = (l: string, k: Block) => {
  const L = lineOf(l)
  if (k === "h1" || k === "h2" || k === "h3") return L.kind === "h" && L.level === +k[1]
  if (k === "bullet") return L.kind === "li" && !L.check
  if (k === "check") return L.kind === "li" && !!L.check
  if (k === "num") return L.kind === "ol"
  if (k === "quote") return L.kind === "quote"
  return L.kind === "p" || L.kind === "blank"
}

/** turn the selected lines into a heading, a list, a checklist or a quote (or back to plain text when they all already are) */
export function setBlock(e: Edit, k: Block): Edit {
  const { v } = e
  const a = Math.min(e.a, e.b)
  const b = Math.max(e.a, e.b)
  const ls = lineStart(v, a)
  const le = lineEnd(v, b)
  const lines = v.slice(ls, le).split("\n")
  const filled = lines.filter((l) => l.trim())
  const off = k !== "p" && filled.length > 0 && filled.every((l) => isBlock(l, k))
  let n = 0
  const out = lines.map((l) => {
    if (!l.trim() && lines.length > 1) return l
    const body = strip(l)
    const ind = indentOf(l)
    if (off || k === "p") return body
    if (k === "h1") return "# " + body
    if (k === "h2") return "## " + body
    if (k === "h3") return "### " + body
    if (k === "quote") return "> " + body
    if (k === "bullet") return ind + "- " + body
    if (k === "check") return ind + "- [ ] " + body
    return ind + ++n + ". " + body
  })
  const block = out.join("\n")
  const nv = v.slice(0, ls) + block + v.slice(le)
  /* one line: keep the caret where it was in the words; more: select the lines */
  if (lines.length === 1) {
    const col = Math.max(0, a - ls - minCol(lines[0]))
    const c = ls + Math.min(minCol(out[0]) + col, out[0].length)
    const w = b - a
    return { v: nv, a: c, b: Math.min(c + w, ls + out[0].length) }
  }
  return { v: nv, a: ls, b: ls + block.length }
}

/** two more (or fewer) spaces before each selected list line */
export function indent(e: Edit, by: 1 | -1): Edit {
  const { v } = e
  const a = Math.min(e.a, e.b)
  const b = Math.max(e.a, e.b)
  const ls = lineStart(v, a)
  const le = lineEnd(v, b)
  const lines = v.slice(ls, le).split("\n")
  let first = 0
  let total = 0
  const out = lines.map((l, i) => {
    const L = lineOf(l)
    if (L.kind !== "li" && L.kind !== "ol") return l
    let r = l
    if (by > 0) r = "  " + l
    else r = l.replace(/^( {1,2}|\t)/, "")
    if (i === 0) first = r.length - l.length
    total += r.length - l.length
    return r
  })
  const nv = v.slice(0, ls) + out.join("\n") + v.slice(le)
  return { v: nv, a: Math.max(ls, a + first), b: Math.max(ls, b + total) }
}

/** Enter: a list goes on with the same marker (the next number, an open box); Enter on an empty item ends the list */
export function enter(e: Edit): Edit {
  const { v } = e
  const a = Math.min(e.a, e.b)
  const b = Math.max(e.a, e.b)
  const ls = lineStart(v, a)
  const line = v.slice(ls, lineEnd(v, a))
  const L = lineOf(line)
  const col = a - ls
  const words = line.slice(minCol(line))
  if (a === b && (L.kind === "li" || L.kind === "ol" || L.kind === "quote") && !words.trim() && col >= minCol(line)) {
    /* an empty item: step out one level, or end the list */
    if ((L.kind === "li" || L.kind === "ol") && (L.depth || 0) > 0) return indent(e, -1)
    const nv = v.slice(0, ls) + v.slice(ls + line.length)
    return { v: nv, a: ls, b: ls }
  }
  let cont = ""
  if (col >= minCol(line) && col > 0) {
    if (L.kind === "li") cont = line.slice(0, L.pre) + (L.check ? "[ ] " : "")
    else if (L.kind === "ol") {
      const ind = line.match(/^\s*/)![0]
      const m = L.num!.match(/^(\d+)([.)])$/)!
      cont = ind + (+m[1] + 1) + m[2] + " "
    } else if (L.kind === "quote") cont = "> "
  }
  /* Enter in the hidden prefix (the very start of an item) puts an empty line above it */
  if (col < minCol(line) && a === b) return { v: v.slice(0, ls) + "\n" + v.slice(ls), a: ls + 1 + minCol(line), b: ls + 1 + minCol(line) }
  const ins = "\n" + cont
  const nv = v.slice(0, a) + ins + v.slice(b)
  const c = a + ins.length
  return { v: nv, a: c, b: c }
}

/** Backspace at the start of an item's words: a nested item steps out, any other heading, item or quote becomes plain text */
export function backAtStart(e: Edit): Edit | null {
  const { v, a, b } = e
  if (a !== b) return null
  const ls = lineStart(v, a)
  const line = v.slice(ls, lineEnd(v, a))
  const L = lineOf(line)
  const min = minCol(line)
  if (a - ls !== min || min === 0) return null
  if ((L.kind === "li" || L.kind === "ol") && (L.depth || 0) > 0) return indent(e, -1)
  if (L.check) {
    /* a checklist item becomes a plain list item first */
    const nv = v.slice(0, ls + L.pre) + v.slice(ls + min)
    return { v: nv, a: ls + L.pre, b: ls + L.pre }
  }
  const nv = v.slice(0, ls) + v.slice(ls + min)
  return { v: nv, a: ls, b: ls }
}

/** tick or untick the checklist item on the line that starts at `ls` */
export function toggleCheck(v: string, ls: number): string {
  const line = v.slice(ls, lineEnd(v, ls))
  const L = lineOf(line)
  if (!L.check) return v
  const at = ls + L.pre + 1
  return v.slice(0, at) + (L.check === " " ? "x" : " ") + v.slice(at + 1)
}

/** Markdown typed at the start of a line that the editor turns into its block: "[] " and "[ ] " become a checklist item */
export function autoBlock(e: Edit): Edit | null {
  const { v, a, b } = e
  if (a !== b) return null
  const ls = lineStart(v, a)
  const before = v.slice(ls, a)
  const m = before.match(/^(\s*)\[ ?\][ \t]$/)
  if (!m) return null
  const ins = m[1] + "- [ ] "
  return { v: v.slice(0, ls) + ins + v.slice(a), a: ls + ins.length, b: ls + ins.length }
}

/** the blocks the / menu offers, with words to find them by */
export const SLASH: { k: Block | "hr" | "image" | "time"; title: string; words: string; ic: string; md: string }[] = [
  { k: "h1", title: "Heading", words: "heading title h1 big", ic: "fH1", md: "#" },
  { k: "h2", title: "Subheading", words: "subheading heading h2", ic: "fH2", md: "##" },
  { k: "h3", title: "Small heading", words: "small heading h3", ic: "fH3", md: "###" },
  { k: "bullet", title: "Bulleted list", words: "bulleted list bullets unordered", ic: "fUl", md: "-" },
  { k: "num", title: "Numbered list", words: "numbered list ordered numbers", ic: "fOl", md: "1." },
  { k: "check", title: "Checklist", words: "checklist to-do todo checkbox tasks", ic: "fCheck", md: "[]" },
  { k: "quote", title: "Quote", words: "quote blockquote", ic: "fQuote", md: ">" },
  { k: "hr", title: "Divider", words: "divider line rule separator hr", ic: "fHr", md: "---" },
  { k: "image", title: "Image", words: "image picture photo", ic: "images", md: "" },
  { k: "time", title: "Current time", words: "time now clock", ic: "clock", md: "" },
  { k: "p", title: "Plain text", words: "plain text paragraph normal", ic: "fText", md: "" },
]
export function slashRows(q: string) {
  const s = q.trim().toLowerCase()
  if (!s) return SLASH
  return SLASH.filter((r) => r.title.toLowerCase().startsWith(s) || r.words.split(" ").some((w) => w.startsWith(s)))
}
