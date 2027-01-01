# Pokemon-Novel

The reading website for a serialized Pokémon alternate-reality novel: chapters, interludes, side stories
and a character/world wiki, with an author area behind a password.

This repository holds only the site's code. The novel's text lives in a separate private repository and
its illustrations in Google Drive; nothing from either is committed here.

## How it's built

`.github/workflows/cloudflare.yml` checks out the text, downloads the illustrations, builds the site
with `scripts/build.mjs` and uploads it to Cloudflare Pages. It checks for changes every hour (`timer/`),
and also runs after each push here and on demand (Actions, "Run workflow"). A copy can also run on a NAS
(`docker-compose.yml`, `nas/`).

What gets published is set in `site.config.json`: which wiki sections are public, which headings and
statuses are held back, and file-name patterns for chapters and interludes. Author-area pages are
encrypted in the build (PBKDF2 + AES-256-GCM) and only open with the author password.

## Reader features

- Clean, adjustable reading view: serif/sans, text size, line width, light/sepia/dark
- Chapters grouped into arcs; side stories grouped in reading order
- A "Before you read" box for interludes: the story's intro, the point of view, and newcomers
- A codex: the first mention of a character, place, organization or piece of lore opens a card, and the
  wiki's front page lists them all, under a reader version of the wiki's own home page (`wiki/index.md`,
  minus author-only sections and links) with a filter bar on top. `codex.html` forwards there. Entries come from the public wiki: character pages, world pages, and the
  named entries on registry pages (locations, campus organizations; see `codex` in `site.config.json`).
  A `- Aliases: …` line on a wiki page adds names it can be found by.
- "Latest updates" on the wiki's front page: the 10 most recently created or revised public wiki pages
  (`wikiUpdates.show` in `site.config.json` changes the number). A page counts as revised when its
  reader-visible text changes.
- A spoiler shield for characters and codex entries not met yet. A character page's `> ` summary line is
  held back (blurred, tap to show) until the chapter that reveals it: the chapter named on a
  `- Reveal: Ch. 12` line on the page, else the character's first appearance. An `- Intro:` line is
  written for readers and always shows. Peeks are remembered in the browser, per title; "Forget what
  I've peeked at" under the T button clears them. "## Spoilers" and "## Notes for writers" sections
  never reach readers.
- Illustrations between paragraphs, search, "Latest updates" and "What changed" pages. "What changed" lists
  every revision of a chapter, newest first, from the text repository's git history (one revision per day;
  edits readers can't see, such as the author note, don't count)
- A browser-tab icon: a picture named `favicon.png` in the illustrations folder (cropped square; the name
  can be changed with `favicon` in `site.config.json`), else a 万 in the accent colour
- Extras: a "Who Said It?" quiz and a "Cast Shuffle" prompt toy, both behind the spoiler shield and both
  growing with the story. The quiz mixes the lines in `Quiz_Lines.md` (text repository) with lines mined
  from every chapter, the speaker worked out from the prose (speech tags, action beats, first-person
  narrators, she/he, back-and-forth dialogue) and a hint built from the same prose. Cast Shuffle deals met
  characters, places (`Cast_Shuffle.md`, plus places linked to a chapter on the wiki's locations page),
  moods and sparks.
- Author area: the full wiki, reference files, a build report, a tidy board for the wiki's punch list,
  writing stats, and a Continuity page: every character (public or not) and codex entry with its
  mentions per chapter, who has gone quiet, and its progression (the details its wiki page ties to a
  chapter, by link or "Ch. N", plus any `## Progression` section of `- Ch. N: …` lines)

## More than one title

The main title lives at the top of the text repository. Any other title is a top-level folder there
holding a `Book.md`, laid out the same way inside (chapter files at the top of the folder, its own
`wiki/` beneath); illustrations are shared. `Book.md` names it:

```md
# Lantern Street
- Subtitle: …
- Description: one or two sentences for the shelf
- Cover: lantern_cover.png
- Status: Ongoing
- Order: 2
```

plus, optionally, a ```` ```json ```` block of `site.config.json` settings for that title alone. With a
second title the front page becomes a shelf of titles, each title gets its own folder (the main one
`/manyo/`, `"id"` in `site.config.json`; its old addresses forward there), and each keeps its own
reading progress, spoiler shield, extras and author area. The main title's cover is `"cover"` in
`site.config.json`; the shelf's heading is `"library": {"title", "subtitle"}`.

## HTML in chapters

A chapter may carry raw HTML: a `<details>` toggle, a small styled figure, even a `<script>`. It is
published as HTML, so it works on the page. Leave a blank line after an opening tag and before its
closing tag, and Markdown inside renders as usual, pictures (`![[file.png|Caption]]`) included:

```html
<details><summary>Show paper titles</summary>

![[Seating_with_papers.png|Seating on the bus]]

</details>
```

Curly quotes and character links are not applied inside `<script>` or `<style>`, and search skips
them. Wiki pages, summaries and intros still show raw HTML as text.

A chapter that holds the comment `<!-- no character links -->` (anywhere; comments are never shown)
names people without linking them: no character cards to tap, no "met" for the spoiler shield, and
no point-of-view card in the chapter's opening box. Use it for a chapter under the characters' old
names, such as a prologue set before the story's world, where a card would give away who they become.

## Interactive pages

A self-contained `.html` page (a seating chart, a map, a family tree) goes in a `pages/` folder: in a
title's folder for that title, or at the top of the text repository for the main title. Pictures,
styles or scripts it uses can sit next to it. Each page is shown inside the site's frame (top bar,
reading theme passed on) and listed under "Maps and charts" on that title's Extras page. In the file,
`<title>` names it, `<meta name="description" content="…">` gives the line under the name, and
`<meta name="spoilers-from" content="Chapter 2">` keeps it behind the spoiler shield until that
chapter has been read.

## Other pages

Files in the text repository's `site-files/` folder are published as they are at the top of the site
(`site-files/trip/index.html` → `/trip/`), behind the same login. They never replace a file the build
made.

## Working locally

```sh
npm install
CONTENT_DIR=path/to/content AUTHOR_PASSWORD=… npm run preview   # build and serve on http://localhost:8000
```

`CONTENT_DIR` is a folder laid out like the text repository (Markdown at the top, `wiki/` beneath, an
`illustrations/` folder for pictures).
