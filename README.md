# Session outline

A Pi Roam plugin: an outline of a session's questions in a pane beside the chat, with bookmarks. Press a row to go to
its place in the conversation.

- **Questions**: every message sent to the agent, by its first line, with new ones added as they come. No model is
  called: the titles are your own words.
- **Bookmarks**: questions, whole answers, and passages of an answer. They are yours alone and follow you to every
  browser you sign in on.

## Install

Needs Pi Roam 1.10.0 or newer.

```sh
pi-roam plugin install git:github.com/anarcher/pi-roam-session-outline
```

Or on the Plugins page: Add plugin, with `git:github.com/anarcher/pi-roam-session-outline` as the source.

## Use

- **Open it**: press `+` after a session's tabs and choose Outline, or run "Open the outline" from the command menu.
- **Bookmark a question**: the bookmark at the end of its row.
- **Bookmark an answer**: the bookmark under it, beside Copy and Quote.
- **Bookmark a passage**: select text in an answer, then press the bookmark under that answer. Its bookmark goes to the
  passage and highlights it for a moment.
- **Remove one**: press its bookmark in the Bookmarks tab.

The page's texts are in English and Korean.

## Limits

- It lists questions, not the headings inside answers, and doesn't mark the question you are reading.
- Going to a message uses the transcript's own links. Bookmarking under an answer and going on to a passage read marks
  in the transcript's HTML, which a Pi Roam update can change. A bookmark then still goes to its message.
- It replaces the row under an answer (`AnswerFoot`), keeping Pi Roam's own buttons. Another plugin replacing that row
  can't be used with it.
- Opening the pane reads the whole conversation, 100 entries at a time.
- At most 1,000 bookmarks a person, over all sessions.
- Bookmarks are kept under the plugin's name (`anarcher.session-outline`): renaming the plugin loses them.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
PI_ROAM_BROWSER_TESTS=1 CHROMIUM_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm test
```

The last one also runs the browser tests, on a server of their own.

## License

[MIT](LICENSE). The icons in `icons.tsx` are Google Material Symbols (Apache-2.0).
