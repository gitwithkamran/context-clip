# Context Clip

A small browser extension that copies the page you are reading as clean Markdown, ready to paste into an AI chat, a note or an issue. It also shows the word count and a rough token estimate, so you know how much of a model's context the page will use.

Everything runs inside your browser. The extension makes no network requests and stores nothing.

## What it does

- **Copy the whole page:** click the toolbar button, then **Copy as Markdown**. Menus, footers, forms, scripts and hidden elements are left out.
- **Copy part of a page:** select the text first, then click the button. Only the selection is copied.
- **Keeps the structure:** headings, bold and italic, links, lists (nested too), code blocks with their language, quotes and tables.
- **Adds the source:** the page title and its address go at the top, so the pasted text says where it came from.
- **Shows the size:** words, characters and estimated tokens.

Example output:

````markdown
# Git basics for beginners

Source: https://example.com/post

## Video

A 6-minute walkthrough with a real demo: https://www.youtube.com/watch?v=Pt5Kj7KVrl8 (Explained by Kamran, public from 12 Dec 2026, 19:00 CET).

## Steps

1. Stage files
   - one file
   - all files
2. Commit

```bash
git add .
git commit -m "first"
```
````

## Install

The extension is not in the browser stores yet. Load it from this folder:

| Browser | Steps |
|---|---|
| Chrome, Edge, Brave | Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, choose this folder. |
| Firefox (desktop) | Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, choose `manifest.json`. It stays until Firefox restarts. |
| Firefox for Android | Needs a signed build; not published yet. |
| Safari (macOS, iOS) | Not packaged. The code uses only standard extension APIs, so it can be converted with Xcode on a Mac. |

## Permissions

| Permission | Why |
|---|---|
| `activeTab` | Read the tab you are on, only after you click the button. |
| `scripting` | Run the converter in that tab. |

No host permissions, no background script, no storage, no analytics.

## Limits

- The token count is an estimate (about four characters per token). Real counts differ by model and language.
- The browser blocks extensions on its own pages (settings, the extension stores), so those cannot be copied.
- Content inside frames is not included.
- Pages that draw their text on a canvas, or load it only after scrolling, may copy incomplete.
- Tested with the automated tests below and against a sample page in headless Chromium. It has not yet been tried by hand across browsers.

## Development

Needs Node 20 or newer. There are no dependencies.

```bash
npm test        # converter tests
npm run check   # manifest and permission check
```

The converter is in `lib/md.js` and works on any DOM-shaped object, which is how the tests run without a browser.

## Licence

MIT. See [LICENSE](LICENSE).
