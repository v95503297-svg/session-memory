# Using Session Memory

[English overview](README.md) · [По-русски](GUIDE.ru.md) · [Demo](https://v95503297-svg.github.io/session-memory/#en)

## First session

1. Extract the ZIP into a new folder. Keep its files together and open `docs/index.html` in a modern desktop browser with JavaScript and Web Crypto. Choose **EN**. When serving a development copy, use `127.0.0.1`. The public demo deliberately hides local import controls.
2. Choose **New session**. On a narrow screen, open the menu at the top left. Enter a fictional case code, date and title. Use the same case code only for sessions that belong together. Check identity and recording boundaries yourself.
3. Choose one file per source or paste a timed excerpt. Remove unused inputs with ×. Add sources as needed, up to 12. Give them distinct labels. You can use any providers. The sample labels describe the source of a transcript export. There is no automatic connection to those providers.
4. Optionally paste a separate summary. Confirm the inputs are from the same meeting, then click **Compare transcripts**.

For a first trial, paste one block per source.

```text
[00:42] Client: I am not ready to send the letter on Friday.
[00:56] Client: I want to read it again.
```

```text
Client 00:43
I am ready to send the letter on Friday.
Client 00:57
I want to read it again.
```

```text
WEBVTT

00:00:41.000 --> 00:00:45.000
<v Client>I am ready to send the letter on Friday.</v>

00:00:55.000 --> 00:00:59.000
<v Client>I want to read it again.</v>
```

Use UTF-8. Supported inputs include SRT, WebVTT and timed text in the examples above. Separate subtitle cues with blank lines. Keep each turn on one line in TXT or place it on the line after the timed speaker heading. A file, if selected, overrides its text field. Include clear speaker labels. An unlabelled speaker stays unknown. Normalize different labels for the same person yourself. Use pseudonyms.

If a transcript clock is 15 seconds ahead, enter **−15** in its offset field. Check the first and last turns. Adjust the matching tolerance from 0.5 to 20 seconds, initially 4. Inspect the source ranges and any gaps. Mark incomplete transcripts as partial. A range does not establish recording completeness.

## Review and retain

- **Cross-check.** Select a time or click Timeline to jump to a cue number. An orange dot needs attention, green indicates a reviewed item with a source. Select a pair to see differences and cycle through them. Open a line label to inspect the original text. **Check audio** lets you play a local recording starting near the cue. Align that file to the common clock yourself.
- **Review.** Leave the question open, or pick an evidence source, select the type of claim and explain your choice when sources differ. Edit the suggested wording before saving. A cue holds one current decision. Saving again replaces that decision. An open question carries the alternatives without choosing a source.
- **Session notes.** Check each quote and speaker. Read the separate summary and record what is consistent, conflicting or unclear. Any note edit clears the summary review. Open questions and gaps can remain visible in the report.
- **Memory.** Search a word or phrase within one case across sessions currently loaded. Include transcripts to search beyond notes. Click a result to return to its evidence.
- **Export.** Download the JSON review archive for each session before refreshing or closing the tab. Open it next time with **Open review**. Markdown is a reading copy. Files are plain text. Audio and optional draft suggestions are excluded. Only one revision per session ID is active at a time. To inspect an earlier archive separately, open a new tab.
- **Updates.** In a local case use **Sources → Revise inputs** to update a transcript or summary. A new revision starts with empty notes and review statuses. Export earlier revisions separately before closing. Nothing is saved automatically.

## Optional AI review

At **00:42** click **AI prompt**. You can edit a copy of this turn and the neighboring turns across all transcripts, then select the prompt for a chat you trust. The browser does not send it. Ask which words support a promise and check the answer yourself.

**[Connect a chat, a local model or a hosted API](AI.md)**. The illustrated case covers what each step adds. Try Node.js 22+ with invented data to inspect the request without contacting a model.

```sh
node cli.mjs demo en trial.json
node cli.mjs preview trial.json en --rows=3-5
```

Only `proposals` with `--send-text` sends text to your endpoint. Without a range the request includes every turn. After checking access and cost, follow [the steps to load suggestions](AI.md#results). Keep a separate copy of any draft file you want to reopen.

## Batch import

For a local text-only batch, use `node cli.mjs import CASE-A 2026-10-21 session.json a.vtt b.srt c.txt`. Confirm all files belong to the same meeting first. The CLI labels them in argument order and assumes complete sources, zero offsets and a four-second tolerance. Use the browser for other settings. The command refuses to overwrite files. See [limits and architecture](ARCHITECTURE.md).
