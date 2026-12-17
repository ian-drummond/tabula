import { describe, expect, it } from "vitest"
import { autoBlock, backAtStart, docHtml, enter, indent, inlineHtml, lineHtml, lineOf, minCol, setBlock, slashRows, toggleCheck, toggleWrap, type Cb } from "./liveText"

const cb: Cb = {
  plain: (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
  img: (id) => (id === "gone" ? "" : `<img class="inl" src="/x/${id}.jpg">`),
}
const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
/* the text a browser would count in the drawn line: widgets by data-md, tags and <br> as nothing */
function textOf(html: string): string {
  return unesc(
    html
      .replace(/<span class="(?:rimg|ck)"[^>]*data-md="([^"]*)"[^>]*>(?:<img[^>]*>)?<\/span>/g, (_m, md) => "⟦" + md + "⟧")
      .replace(/<[^>]+>/g, ""),
  ).replace(/⟦([^⟧]*)⟧/g, (_m, md) => unesc(md))
}

const SAMPLES = [
  "",
  "Plain words",
  "Data Annotation",
  "**First: VPN**",
  "I'm **sure** it was *my* error ~~maybe~~ and `code`",
  "# Big",
  "## Second: Gemini debug files",
  "#### four",
  "#hashtag is not a heading",
  "- one",
  "  - nested",
  "* star item",
  "• old bullet",
  "1. first",
  "12) twelfth",
  "- [ ] open box",
  "- [x] done box",
  "  - [X] nested done",
  "> quoted **words**",
  ">no space quote",
  "---",
  "***",
  "see [the site](https://example.com/a?b=1&c=2) now",
  "bare https://example.com/path and (https://x.y/z)",
  "pic [img:abc-1] inline",
  "[img:gone]",
  "a < b & c > d \"q\"",
  "**unclosed bold",
  "trailing spaces   ",
  "- ",
  "## ",
  "under_scores and snake_case_words",
  "**bold with [link](https://a.b)** after",
]

describe("lineOf", () => {
  it("reads blocks as the read view does", () => {
    expect(lineOf("")).toMatchObject({ kind: "blank" })
    expect(lineOf("## Hi")).toMatchObject({ kind: "h", level: 2, pre: 3 })
    expect(lineOf("#tag")).toMatchObject({ kind: "p" })
    expect(lineOf("  - x")).toMatchObject({ kind: "li", depth: 1, pre: 4 })
    expect(lineOf("- [x] y")).toMatchObject({ kind: "li", check: "x" })
    expect(lineOf("3. z")).toMatchObject({ kind: "ol", num: "3." })
    expect(lineOf("> q")).toMatchObject({ kind: "quote", pre: 2 })
    expect(lineOf("---")).toMatchObject({ kind: "hr" })
  })
})

describe("lineHtml keeps every character", () => {
  for (const s of SAMPLES)
    it(JSON.stringify(s), () => {
      expect(textOf(lineHtml(s, cb))).toBe(s)
    })
  it("a whole document", () => {
    const md = SAMPLES.join("\n")
    const html = docHtml(md, cb)
    const lines = html.split(/(?=<div class="rl )/).map(textOf)
    expect(lines.join("\n")).toBe(md)
  })
})

describe("what it draws", () => {
  it("hides markers and formats words", () => {
    const h = lineHtml("**First: VPN**", cb)
    expect(h).toContain('<span class="mk">**</span><b>First: VPN</b>')
    expect(h).toContain('class="tk"')
  })
  it("draws headings, lists, checkboxes and rules by their line", () => {
    expect(lineHtml("## Two", cb)).toMatch(/^<div class="rl rl-h rl-h2">/)
    expect(lineHtml("  - x", cb)).toContain('style="--d:1"')
    expect(lineHtml("- [x] done", cb)).toContain('class="ck" contenteditable="false" data-md="[x] "')
    expect(lineHtml("- [x] done", cb)).toContain("rl-done")
    expect(lineHtml("2. b", cb)).toContain('<span class="oln">2. </span>')
    expect(lineHtml("---", cb)).toContain("rl-hr")
  })
  it("an empty line keeps a place for the caret", () => {
    expect(lineHtml("", cb)).toBe('<div class="rl rl-blank"><br></div>')
    expect(lineHtml("- ", cb)).toContain("<br>")
  })
  it("plain words go through the app's drawing (its tinted names)", () => {
    const h = inlineHtml("Sam and **Jen**", { ...cb, plain: (s) => s.replace(/(Sam|Jen)/g, '<a class="tl" data-go="person:1">$1</a>') })
    expect(h).toContain('<a class="tl" data-go="person:1">Sam</a>')
    expect(h).toContain('<b><a class="tl" data-go="person:1">Jen</a></b>')
  })
  it("never lets markup through", () => {
    expect(lineHtml('<img src=x onerror="a()">', cb)).not.toContain("<img src=x")
    expect(lineHtml('[a](https://x.y/"onmouseover=1)', cb)).not.toContain('"onmouseover')
  })
})

describe("commands", () => {
  it("bold wraps and unwraps a selection", () => {
    const e = toggleWrap({ v: "a word here", a: 2, b: 6 }, "**")
    expect(e).toEqual({ v: "a **word** here", a: 4, b: 8 })
    expect(toggleWrap(e, "**")).toEqual({ v: "a word here", a: 2, b: 6 })
    expect(toggleWrap({ v: "a **word** here", a: 2, b: 10 }, "**").v).toBe("a word here")
  })
  it("keeps spaces outside the markers", () => {
    expect(toggleWrap({ v: "a word here", a: 1, b: 7 }, "*").v).toBe("a *word* here")
  })
  it("turns lines into a block and back", () => {
    expect(setBlock({ v: "one\ntwo", a: 0, b: 7 }, "bullet").v).toBe("- one\n- two")
    expect(setBlock({ v: "- one\n- two", a: 0, b: 11 }, "bullet").v).toBe("one\ntwo")
    expect(setBlock({ v: "one\ntwo", a: 0, b: 7 }, "num").v).toBe("1. one\n2. two")
    expect(setBlock({ v: "- one", a: 3, b: 3 }, "check")).toEqual({ v: "- [ ] one", a: 7, b: 7 })
    expect(setBlock({ v: "Title", a: 5, b: 5 }, "h2")).toEqual({ v: "## Title", a: 8, b: 8 })
    expect(setBlock({ v: "## Title", a: 8, b: 8 }, "h2").v).toBe("Title")
    expect(setBlock({ v: "## Title", a: 8, b: 8 }, "p").v).toBe("Title")
  })
  it("Enter goes on with the list, and ends it on an empty item", () => {
    expect(enter({ v: "- one", a: 5, b: 5 })).toEqual({ v: "- one\n- ", a: 8, b: 8 })
    expect(enter({ v: "1. one", a: 6, b: 6 }).v).toBe("1. one\n2. ")
    expect(enter({ v: "- [x] one", a: 9, b: 9 }).v).toBe("- [x] one\n- [ ] ")
    expect(enter({ v: "- one\n- ", a: 8, b: 8 })).toEqual({ v: "- one\n", a: 6, b: 6 })
    expect(enter({ v: "- one\n  - ", a: 10, b: 10 }).v).toBe("- one\n- ")
    expect(enter({ v: "## Head", a: 7, b: 7 }).v).toBe("## Head\n")
    expect(enter({ v: "plain", a: 2, b: 2 })).toEqual({ v: "pl\nain", a: 3, b: 3 })
  })
  it("Backspace at an item's start takes its marker off", () => {
    expect(backAtStart({ v: "## Head", a: 3, b: 3 })).toEqual({ v: "Head", a: 0, b: 0 })
    expect(backAtStart({ v: "- [ ] x", a: 6, b: 6 })).toEqual({ v: "- x", a: 2, b: 2 })
    expect(backAtStart({ v: "  - x", a: 4, b: 4 })!.v).toBe("- x")
    expect(backAtStart({ v: "plain", a: 0, b: 0 })).toBeNull()
    expect(backAtStart({ v: "## Head", a: 5, b: 5 })).toBeNull()
  })
  it("indents list lines only", () => {
    expect(indent({ v: "- a\nb", a: 0, b: 5 }, 1).v).toBe("  - a\nb")
    expect(indent({ v: "  - a", a: 4, b: 4 }, -1)).toEqual({ v: "- a", a: 2, b: 2 })
  })
  it("ticks a checklist item", () => {
    expect(toggleCheck("x\n- [ ] y", 2)).toBe("x\n- [x] y")
    expect(toggleCheck("- [x] y", 0)).toBe("- [ ] y")
    expect(toggleCheck("- y", 0)).toBe("- y")
  })
  it("[] at a line's start makes a checklist item", () => {
    expect(autoBlock({ v: "[] ", a: 3, b: 3 })).toEqual({ v: "- [ ] ", a: 6, b: 6 })
    expect(autoBlock({ v: "a [] ", a: 5, b: 5 })).toBeNull()
  })
  it("the caret never stands in a hidden prefix", () => {
    expect(minCol("## x")).toBe(3)
    expect(minCol("- [ ] x")).toBe(6)
    expect(minCol("plain")).toBe(0)
  })
  it("the / menu filters by words", () => {
    expect(slashRows("").length).toBeGreaterThan(8)
    expect(slashRows("todo").map((r) => r.k)).toEqual(["check"])
    expect(slashRows("head").map((r) => r.k)).toContain("h1")
    expect(slashRows("zzz")).toEqual([])
  })
})
