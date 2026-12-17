/* The editable side of src/liveText.ts: an item's text typed into lines that look like the read view (owner, 2026-12-17:
   "I don't like how the note displays differently when editing vs not. Should be the same… like Slack or Evernote").

   The box is a contenteditable div whose drawn text is exactly the stored Markdown (markers in hidden spans), so it can stand
   in for the textarea it replaces: it has `value`, `selectionStart`, `selectionEnd`, `setSelectionRange` and `setRangeText`,
   counted in the Markdown, and it fires `input` while typing and `change` when left changed. Everything app.js does to a
   textarea (saving, the @ and # pickers, the link bar, ✨ AI edit, voice notes, pasted images) works on it through those.
   Typing inside a line is left to the browser and the line is drawn again after; Enter, Backspace at a line's start, a
   selection across lines, paste and the formatting commands are done on the text and drawn. The browser's own undo can't
   follow that, so the box keeps its own (⌘Z, ⇧⌘Z). */

import {
  autoBlock,
  backAtStart,
  docHtml,
  enter,
  indent,
  lineHtml,
  lineOf,
  minCol,
  setBlock,
  toggleCheck,
  toggleWrap,
  type Block,
  type Cb,
  type Edit,
} from "./liveText"

export interface Opts {
  /** how plain words and images are drawn (app.js: the item's tinted links, its images) */
  cb: () => Cb
}

export interface Rte {
  el: HTMLElement
  render(): void
  cmd(name: string): void
  caretXY(): { x: number; y: number }
  links(): { st: number; en: number; go: string; words: string }[]
  lineRect(): DOMRect | null
}

type Sel = { a: number; b: number }

/* the text of a node as the box counts it: widgets (an image, a checkbox) by their data-md, other non-editable bits (a link's
   icon) as nothing */
function textOf(n: Node): string {
  if (n.nodeType === 3) return (n.nodeValue || "").replace(/\u00a0/g, " ")
  if (n.nodeType === 1) {
    const e = n as Element
    if (e.hasAttribute("data-md")) return e.getAttribute("data-md") || ""
    if (e.getAttribute("contenteditable") === "false") return ""
    if (e.tagName === "BR") return ""
  } else if (n.nodeType !== 11) return ""
  let s = ""
  n.childNodes.forEach((c) => (s += textOf(c)))
  return s
}
/* a box's (or a fragment's) lines: each block child is a line; loose text joins the line before it */
function linesOf(root: Node): string[] {
  const out: string[] = []
  let loose = false
  root.childNodes.forEach((c) => {
    const block = c.nodeType === 1 && /^(DIV|P|LI|H[1-6]|BLOCKQUOTE)$/.test((c as Element).tagName)
    if (block) {
      out.push(textOf(c))
      loose = false
    } else {
      const t = textOf(c)
      if (loose && out.length) out[out.length - 1] += t
      else {
        out.push(t)
        loose = true
      }
    }
  })
  return out.length ? out : [""]
}

const lineStart = (v: string, i: number) => v.lastIndexOf("\n", i - 1) + 1
const lineEnd = (v: string, i: number) => {
  const e = v.indexOf("\n", i)
  return e < 0 ? v.length : e
}
const hidden = (n: Node) => {
  const p = n.nodeType === 1 ? (n as Element) : n.parentElement
  return !p || p.getClientRects().length === 0
}

const CMD_WRAP: Record<string, string> = { bold: "**", italic: "*", strike: "~~", code: "`" }
const CMD_BLOCK: Record<string, Block> = {
  h1: "h1",
  h2: "h2",
  h3: "h3",
  p: "p",
  bullet: "bullet",
  num: "num",
  check: "check",
  quote: "quote",
}

export function mount(el: HTMLElement, initial: string, o: Opts): Rte {
  const src = new WeakMap<Element, string>()
  let last: Sel = { a: initial.length, b: initial.length }
  let v0 = initial
  let composing = false
  let downFocused = false
  let pointerDown = 0
  const hist: { v: string; a: number; b: number; t: number }[] = []
  let hi = -1

  const cb = (): Cb => {
    const c = o.cb()
    /* a link to a person or record waits for a click while the box isn't being typed in (see the click handler) */
    return { plain: (s) => c.plain(s).replace(/ data-go="/g, ' data-rgo="').replace(/<span class="tli"/g, '<span class="tli" contenteditable="false"'), img: c.img }
  }
  const value = () => linesOf(el).join("\n")

  function paint(v: string) {
    const c = cb()
    el.innerHTML = docHtml(v, c)
    const lines = v.split("\n")
    ;[...el.children].forEach((d, i) => src.set(d, lines[i] ?? ""))
    el.classList.toggle("empty", !v)
  }
  /* only the lines that changed are drawn again, so a long note doesn't flicker or lose its spelling marks */
  function repaint(v: string) {
    const lines = v.split("\n")
    const kids = [...el.childNodes]
    const regular = kids.length === lines.length && kids.every((k) => k.nodeType === 1 && (k as Element).classList.contains("rl"))
    if (!regular) {
      paint(v)
      return
    }
    const c = cb()
    lines.forEach((l, i) => {
      const d = kids[i] as Element
      if (src.get(d) === l && textOf(d) === l) return
      const t = document.createElement("div")
      t.innerHTML = lineHtml(l, c)
      const n = t.firstElementChild!
      d.replaceWith(n)
      src.set(n, l)
    })
    el.classList.toggle("empty", !v)
  }

  /* ---- offsets in the Markdown ⇄ points in the page ---- */
  function offsetOf(node: Node, off: number): number {
    if (node === el) {
      const lines = value().split("\n")
      let s = 0
      for (let i = 0; i < Math.min(off, lines.length); i++) s += lines[i].length + 1
      return Math.min(s, value().length)
    }
    /* the lines before it (as last drawn: only the line being typed in can differ), then the part of its own line */
    const line = lineEl(node)
    const kids = [...el.childNodes]
    const i = line ? kids.indexOf(line as ChildNode) : -1
    if (line && i >= 0 && kids.every((k) => k.nodeType === 1)) {
      let s = 0
      for (let j = 0; j < i; j++) s += (src.get(kids[j] as Element) ?? textOf(kids[j])).length + 1
      const r = document.createRange()
      r.setStart(line, 0)
      try {
        r.setEnd(node, off)
      } catch {
        return s
      }
      return s + textOf(r.cloneContents()).length
    }
    const r = document.createRange()
    r.setStart(el, 0)
    try {
      r.setEnd(node, off)
    } catch {
      return value().length
    }
    const f = r.cloneContents()
    return linesOf(f).join("\n").length
  }
  function pointIn(line: Element, col: number): [Node, number] {
    let pos = 0
    let best: [Node, number] | null = null
    let score = -1
    const take = (p: [Node, number], s: number) => {
      if (s > score) {
        best = p
        score = s
      }
    }
    const walk = (n: Node) => {
      if (n.nodeType === 3) {
        const len = (n.nodeValue || "").length
        if (len && col >= pos && col <= pos + len) {
          if (!hidden(n)) take([n, col - pos], col === pos + len ? 4 : 3)
          else if (col === pos + len) {
            /* the end of hidden markers: just after their span */
            const mk = (n.parentElement as Element).closest(".mk") || n.parentElement!
            const par = mk.parentNode!
            take([par, [...par.childNodes].indexOf(mk as ChildNode) + 1], 1)
          } else take([n, col - pos], 0)
        }
        pos += len
        return
      }
      if (n.nodeType !== 1) return
      const e = n as Element
      if (e.hasAttribute("data-md") || e.getAttribute("contenteditable") === "false") {
        const len = textOf(e).length
        const par = e.parentNode!
        const i = [...par.childNodes].indexOf(e as ChildNode)
        if (col === pos) take([par, i], 2)
        if (col === pos + len) take([par, i + 1], 2)
        pos += len
        return
      }
      n.childNodes.forEach(walk)
    }
    line.childNodes.forEach(walk)
    if (best) return best
    /* an empty line: before its <br> */
    const br = [...line.childNodes].findIndex((c) => c.nodeType === 1 && (c as Element).tagName === "BR")
    return [line, br >= 0 ? br : line.childNodes.length]
  }
  function pointAt(off: number): [Node, number] {
    const lines = value().split("\n")
    let s = 0
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i].length
      if (off <= s + L || i === lines.length - 1) return pointIn(el.children[i] || el, Math.max(0, Math.min(off - s, L)))
      s += L + 1
    }
    return [el, 0]
  }
  const inside = (n: Node | null) => !!n && (n === el || el.contains(n))
  function readSel(): Sel {
    const s = document.getSelection()
    if (!s || !s.rangeCount || !inside(s.anchorNode) || !inside(s.focusNode)) return last
    const r = s.getRangeAt(0)
    const a = offsetOf(r.startContainer, r.startOffset)
    const b = r.collapsed ? a : offsetOf(r.endContainer, r.endOffset)
    return { a, b }
  }
  function setSel(a: number, b: number) {
    const len = value().length
    a = Math.max(0, Math.min(a, len))
    b = Math.max(0, Math.min(b, len))
    last = { a, b }
    if (document.activeElement !== el) return
    const s = document.getSelection()
    if (!s) return
    const [n1, o1] = pointAt(a)
    const [n2, o2] = a === b ? [n1, o1] : pointAt(b)
    const r = document.createRange()
    r.setStart(n1, o1)
    r.setEnd(n2, o2)
    s.removeAllRanges()
    s.addRange(r)
    marks()
  }

  /* the marks of the word being typed show (the ** around bold words), and the caret never stands in a hidden prefix */
  function marks() {
    const s = document.getSelection()
    const on = new Set<Element>()
    if (s && s.rangeCount && document.activeElement === el) {
      ;[s.anchorNode, s.focusNode].forEach((n) => {
        let e = n && (n.nodeType === 1 ? (n as Element) : n.parentElement)
        while (e && e !== el) {
          if (e.classList.contains("tk")) on.add(e)
          e = e.parentElement
        }
      })
      const line = s.focusNode && lineEl(s.focusNode)
      el.querySelectorAll(".rl.on").forEach((d) => d !== line && d.classList.remove("on"))
      if (line) line.classList.add("on")
    }
    el.querySelectorAll(".tk.on").forEach((t) => !on.has(t) && t.classList.remove("on"))
    on.forEach((t) => t.classList.add("on"))
  }
  const lineEl = (n: Node): Element | null => {
    let e: Node | null = n
    while (e && e.parentNode !== el) e = e.parentNode
    return e && e.nodeType === 1 ? (e as Element) : null
  }
  function fixCaret() {
    const s = document.getSelection()
    if (!s || !s.isCollapsed || document.activeElement !== el) return
    const { a } = readSel()
    const v = value()
    const ls = lineStart(v, a)
    const min = minCol(v.slice(ls, lineEnd(v, a)))
    if (a - ls < min) setSel(ls + min, ls + min)
  }

  /* ---- history ---- */
  function push(v: string, a: number, b: number, typing: boolean) {
    const now = Date.now()
    const top = hist[hi]
    if (top && top.v === v) {
      top.a = a
      top.b = b
      return
    }
    hist.splice(hi + 1)
    if (typing && top && hi > 0 && now - top.t < 900) {
      top.v = v
      top.a = a
      top.b = b
      top.t = now
      return
    }
    hist.push({ v, a, b, t: typing ? now : 0 })
    if (hist.length > 300) hist.shift()
    hi = hist.length - 1
  }
  function undo(dir: -1 | 1) {
    const n = hi + dir
    if (n < 0 || n >= hist.length) return
    hi = n
    const h = hist[n]
    paint(h.v)
    setSel(h.a, h.b)
    fire()
  }
  const fire = () => el.dispatchEvent(new Event("input", { bubbles: true }))

  /** a change made on the text: draw it, put the caret back, remember it for ⌘Z, and tell the app */
  function apply(e: Edit, quiet?: boolean) {
    repaint(e.v)
    setSel(e.a, e.b)
    push(e.v, e.a, e.b, false)
    if (!quiet) fire()
  }
  const replace = (v: string, a: number, b: number, s: string): Edit => ({ v: v.slice(0, a) + s + v.slice(b), a: a + s.length, b: a + s.length })

  /* ---- typing ---- */
  function sync() {
    const v = value()
    const s = readSel()
    const ab = autoBlock({ v, a: s.a, b: s.b })
    if (ab) {
      apply(ab, true)
      return
    }
    repaint(v)
    setSel(s.a, s.b)
    push(v, s.a, s.b, true)
  }
  /* before the app's own input listeners (some listen while capturing), so they read the box as drawn */
  const onInput = (e: Event) => {
    if (e.target !== el || composing) return
    if ((e as InputEvent).isComposing) return
    sync()
  }
  window.addEventListener("input", onInput, true)
  el.addEventListener("compositionstart", () => (composing = true))
  el.addEventListener("compositionend", () => {
    composing = false
    sync()
  })

  el.addEventListener("beforeinput", (e) => {
    const t = e.inputType
    if (t === "historyUndo" || t === "historyRedo") {
      e.preventDefault()
      undo(t === "historyUndo" ? -1 : 1)
      return
    }
    if (t === "formatBold" || t === "formatItalic" || t === "formatStrikeThrough" || t === "formatUnderline") {
      e.preventDefault()
      if (t !== "formatUnderline") cmd(t === "formatBold" ? "bold" : t === "formatItalic" ? "italic" : "strike")
      return
    }
    if (composing || e.isComposing) return
    const v = value()
    const { a, b } = readSel()
    if (t === "insertParagraph") {
      e.preventDefault()
      apply(enter({ v, a, b }))
      return
    }
    if (t === "insertLineBreak") {
      e.preventDefault()
      apply(replace(v, a, b, "\n"))
      return
    }
    if (t === "deleteContentBackward" && a === b) {
      const r = backAtStart({ v, a, b })
      if (r) {
        e.preventDefault()
        apply(r)
        return
      }
      if (a > 0 && a === lineStart(v, a)) {
        e.preventDefault()
        apply({ v: v.slice(0, a - 1) + v.slice(a), a: a - 1, b: a - 1 })
        return
      }
    }
    if (t === "deleteContentForward" && a === b && a === lineEnd(v, a) && a < v.length) {
      e.preventDefault()
      const next = v.slice(a + 1, lineEnd(v, a + 1))
      /* joining the next line brings its words, not its list marker */
      const cut = minCol(next)
      apply({ v: v.slice(0, a) + v.slice(a + 1 + cut), a, b: a })
      return
    }
    const ins = t.startsWith("insert") ? (e.data ?? e.dataTransfer?.getData("text/plain") ?? "") : null
    if (t === "insertFromPaste" || t === "insertFromDrop" || t === "insertFromPasteAsQuotation" || t === "insertReplacementText" && a !== b && v.slice(a, b).includes("\n")) {
      e.preventDefault()
      apply(replace(v, a, b, (ins || "").replace(/\r\n?/g, "\n")))
      return
    }
    /* a selection across lines: the change is made on the text */
    if (a !== b && v.slice(a, b).includes("\n")) {
      e.preventDefault()
      apply(replace(v, a, b, ins == null ? "" : ins.replace(/\r\n?/g, "\n")))
    }
  })

  el.addEventListener("paste", (e) => {
    const d = e.clipboardData
    if (!d || e.defaultPrevented) return
    /* a picture is the app's to add (app.js › paste) */
    if ([...d.items].some((i) => i.kind === "file")) return
    e.preventDefault()
    const t = d.getData("text/plain").replace(/\r\n?/g, "\n")
    const v = value()
    const { a, b } = readSel()
    /* a link pasted over words makes them a link (Slack, Notion) */
    if (a !== b && /^https:\/\/\S+$/.test(t.trim()) && !v.slice(a, b).includes("\n")) {
      const w = "[" + v.slice(a, b) + "](" + t.trim() + ")"
      apply({ v: v.slice(0, a) + w + v.slice(b), a: a + w.length, b: a + w.length })
      return
    }
    apply(replace(v, a, b, t))
  })

  el.addEventListener("keydown", (e) => {
    const mod = e.metaKey || e.ctrlKey
    if (mod && !e.altKey) {
      const k = e.key.toLowerCase()
      if (k === "z") {
        e.preventDefault()
        undo(e.shiftKey ? 1 : -1)
        return
      }
      if (k === "y" && e.ctrlKey) {
        e.preventDefault()
        undo(1)
        return
      }
      const c = !e.shiftKey && k === "b" ? "bold" : !e.shiftKey && k === "i" ? "italic" : e.shiftKey && k === "x" ? "strike" : e.shiftKey && e.code === "Digit7" ? "num" : e.shiftKey && e.code === "Digit8" ? "bullet" : e.shiftKey && e.code === "Digit9" ? "quote" : ""
      if (c) {
        e.preventDefault()
        cmd(c)
        return
      }
    }
    const v = value()
    const { a, b } = readSel()
    if (e.key === "Tab" && !mod && !e.altKey) {
      const ls = lineStart(v, a)
      const lines = v.slice(ls, lineEnd(v, b)).split("\n")
      if (lines.some((l) => /^(li|ol)$/.test(lineOf(l).kind))) {
        e.preventDefault()
        apply(indent({ v, a, b }, e.shiftKey ? -1 : 1))
      }
      return
    }
    if (e.key === "ArrowLeft" && !e.shiftKey && !mod && !e.altKey && a === b) {
      const ls = lineStart(v, a)
      const min = minCol(v.slice(ls, lineEnd(v, a)))
      if (min && a - ls === min) {
        e.preventDefault()
        if (ls > 0) setSel(ls - 1, ls - 1)
      }
    }
  })

  /* a checkbox ticks with a click, in the box or not */
  el.addEventListener("mousedown", (e) => {
    const ck = (e.target as Element).closest?.(".ck")
    if (!ck) return
    e.preventDefault()
    const line = lineEl(ck)
    if (!line) return
    const i = [...el.children].indexOf(line)
    const v = value()
    const ls = v.split("\n").slice(0, i).reduce((s, l) => s + l.length + 1, 0)
    const nv = toggleCheck(v, ls)
    const keep = document.activeElement === el ? readSel() : last
    repaint(nv)
    push(nv, keep.a, keep.b, false)
    if (document.activeElement === el) setSel(keep.a, keep.b)
    fire()
    if (document.activeElement !== el) el.dispatchEvent(new Event("change", { bubbles: true }))
  })

  /* a link: followed when the box wasn't being typed in (it reads like the read view), or with ⌘ or Ctrl */
  el.addEventListener("pointerdown", () => {
    downFocused = document.activeElement === el
    pointerDown = Date.now()
  }, true)
  el.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.("a.rlk,a.tl[data-rgo]") as HTMLAnchorElement | null
    if (!a || !el.contains(a)) return
    if (downFocused && !e.metaKey && !e.ctrlKey) return
    e.preventDefault()
    e.stopPropagation()
    el.blur()
    if (a.classList.contains("rlk")) window.open(a.getAttribute("href") || "", "_blank", "noopener")
    else location.hash = "#" + a.dataset.rgo
  })

  el.addEventListener("focus", () => {
    v0 = value()
    /* focused by the app (not a click): the caret goes back where it was, as a textarea's does */
    if (Date.now() - pointerDown > 400)
      requestAnimationFrame(() => {
        const s = document.getSelection()
        if (document.activeElement === el && !(s && s.rangeCount && inside(s.anchorNode))) setSel(last.a, last.b)
      })
  })
  el.addEventListener("blur", () => {
    el.querySelectorAll(".tk.on,.rl.on").forEach((t) => t.classList.remove("on"))
    if (value() !== v0) {
      v0 = value()
      el.dispatchEvent(new Event("change", { bubbles: true }))
    }
  })
  const onSel = () => {
    if (document.activeElement !== el) return
    const s = document.getSelection()
    if (!s || !inside(s.anchorNode)) return
    last = readSel()
    marks()
    fixCaret()
  }
  document.addEventListener("selectionchange", onSel)
  /* a box taken out of the page stops listening */
  const gone = new MutationObserver(() => {
    if (!el.isConnected) {
      window.removeEventListener("input", onInput, true)
      document.removeEventListener("selectionchange", onSel)
      gone.disconnect()
    }
  })
  requestAnimationFrame(() => el.parentNode && gone.observe(document.body, { childList: true, subtree: true }))

  /* ---- formatting ---- */
  function cmd(name: string) {
    const v = value()
    const s = readSel()
    if (document.activeElement !== el) el.focus({ preventScroll: true })
    const ed: Edit = { v, a: s.a, b: s.b }
    if (CMD_WRAP[name]) return apply(toggleWrap(ed, CMD_WRAP[name]))
    if (CMD_BLOCK[name]) return apply(setBlock(ed, CMD_BLOCK[name]))
    if (name === "indent" || name === "outdent") return apply(indent(ed, name === "indent" ? 1 : -1))
    if (name === "hr") {
      const le = lineEnd(v, s.b)
      const line = v.slice(lineStart(v, s.b), le)
      const ins = (line.trim() ? "\n" : "") + "---\n"
      const at = line.trim() ? le : lineStart(v, s.b)
      return apply({ v: v.slice(0, at) + ins + v.slice(line.trim() ? le + 1 : le), a: at + ins.length, b: at + ins.length })
    }
    if (name === "time") {
      const t = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + " "
      return apply(replace(v, s.a, s.b, t))
    }
  }

  /* ---- the textarea face ---- */
  Object.defineProperties(el, {
    value: {
      configurable: true,
      get: value,
      set(x: string) {
        const v = String(x ?? "").replace(/\r/g, "")
        paint(v)
        last = { a: v.length, b: v.length }
        if (document.activeElement === el) setSel(v.length, v.length)
        push(v, v.length, v.length, false)
      },
    },
    selectionStart: { configurable: true, get: () => readSel().a },
    selectionEnd: { configurable: true, get: () => readSel().b },
    setSelectionRange: { configurable: true, value: (a: number, b: number) => setSel(a, b ?? a) },
    select: { configurable: true, value: () => setSel(0, value().length) },
    setRangeText: {
      configurable: true,
      value(text: string, a?: number, b?: number, mode?: string) {
        const s = readSel()
        const v = value()
        const st = a ?? s.a
        const en = b ?? s.b
        const nv = v.slice(0, st) + text + v.slice(en)
        const end = st + text.length
        let sel: Sel
        if (mode === "select") sel = { a: st, b: end }
        else if (mode === "start") sel = { a: st, b: st }
        else if (mode === "end") sel = { a: end, b: end }
        else {
          const d = text.length - (en - st)
          const fix = (p: number) => (p <= st ? p : p >= en ? p + d : st)
          sel = { a: fix(s.a), b: fix(s.b) }
        }
        repaint(nv)
        setSel(sel.a, sel.b)
        push(nv, sel.a, sel.b, false)
      },
    },
    readOnly: { configurable: true, value: false },
    disabled: { configurable: true, value: false },
  })

  const api: Rte = {
    el,
    /** draw again (its links may have changed); keeps the text and the caret */
    render() {
      const s = readSel()
      paint(value())
      setSel(s.a, s.b)
    },
    cmd,
    caretXY() {
      const s = document.getSelection()
      if (s && s.rangeCount && inside(s.focusNode)) {
        const r = s.getRangeAt(0).cloneRange()
        r.collapse(false)
        const rect = r.getClientRects()[0] || (s.focusNode && lineEl(s.focusNode)?.getBoundingClientRect())
        if (rect && (rect.width || rect.height)) return { x: rect.left, y: rect.bottom }
      }
      const b = el.getBoundingClientRect()
      return { x: b.left, y: b.top + 24 }
    },
    links() {
      return [...el.querySelectorAll("a.tl[data-rgo]")].map((a) => {
        const st = offsetOf(a, 0)
        const words = textOf(a)
        return { st, en: st + words.length, go: (a as HTMLElement).dataset.rgo || "", words }
      })
    },
    lineRect() {
      const s = document.getSelection()
      const line = s && s.focusNode && inside(s.focusNode) ? lineEl(s.focusNode) : null
      return line ? line.getBoundingClientRect() : null
    },
  }
  ;(el as unknown as { _rte: Rte })._rte = api
  paint(initial)
  push(initial, initial.length, initial.length, false)
  return api
}

/** every editor box in the page that isn't running yet (app.js draws them as `div.rte[data-src]`, already drawn as lines) */
export function mountAll(root: ParentNode, cbFor: (el: HTMLElement) => Cb) {
  root.querySelectorAll<HTMLElement>(".rte[data-src]").forEach((el) => {
    const md = el.getAttribute("data-src") || ""
    el.removeAttribute("data-src")
    mount(el, md, { cb: () => cbFor(el) })
  })
}

/** runs mountAll whenever the app draws something new */
export function install(cbFor: (el: HTMLElement) => Cb) {
  const run = () => mountAll(document, cbFor)
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true })
  run()
}
