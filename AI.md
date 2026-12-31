# Connect your own AI and test whether it helps

[Session Memory](README.md) · [По-русски](AI.ru.md) · [English demo](https://v95503297-svg.github.io/session-memory/#en) · [Import your own files](GUIDE.md)

**What can I safely write in my notes?** The cross-check finds places where transcripts differ. A model can help you notice when even an accurate quote would fall short of supporting your conclusion. Try the distinction in the first minute of the demo.

| Goal | Start here | Requirements |
| --- | --- | --- |
| Check a single claim | [Your usual chat](#chat) | A browser and a chat approved for that text |
| Process excerpts on your computer | [Local model](#local-model) | ZIP, Node.js 22+ and a running model |
| Use an existing API | [Hosted or internal server](#server) | ZIP, Node.js 22+, endpoint, model ID and a key if required |
| Compare transcripts, listen to audio and take notes | [Offline app](https://github.com/v95503297-svg/session-memory/releases/download/v1.0.0/Session-Memory.html) | A browser. AI is optional. |

## Where a model can help

[The Friday letter](https://v95503297-svg.github.io/session-memory/#en) has eight turns. **Without AI**, the rules compare three transcripts in three pairs and flag four distinct turns. The middle column contains questions written for this guide. Actual model output will vary.

| What the rules flag | A useful question a model might ask | How to check it |
| --- | --- | --- |
| **00:42**. “I am not ready” versus “I am ready”. The client then wants to read the letter again. | “Even if they said ‘ready’, did they promise to send it on Friday?” | Listen for the negative and the surrounding turns. Separately check whether the summary can justify the word “agreed”. |
| **01:10**. The suggested reading time differs, 15 or 50 minutes. | “How long did they suggest, and did anyone accept that duration?” | Check the number and the status of the proposal separately. A quick listen may settle the number. |
| **01:25**. One transcript omits a remark about reading the letter here. | “Could the missing turn change the order of the next steps?” | Check nearby timestamps and whether a source split the turn differently. |
| **01:38**. The last sentence has conflicting speaker labels. | “Who proposed returning to the question? Did the other person respond?” | Verify the voice. One speaker's suggestion alone cannot establish mutual agreement. |

**Expect the most value when interpreting a claim.** Readiness, a proposal and a commitment can sound similar in short notes. One good question could change “The client agreed to send the letter on Friday” to “The client wants to read the letter again. The sending date needs confirmation.” Check this alternative against the source too. For a simple number, listening directly is often quicker.

Across the 24 invented sessions in each language, the rules align 146 turns, compare 75 transcript pairs and flag 54 turns. These are reproducible counts for the teaching examples. **We have no measured improvement in accuracy or time saved.** The model has no audio, prior sessions, summary or review notes. It cannot recover missing speech, verify speaker identity or establish a diagnosis. Multiple transcripts may share the same mistake.

## Chat

1. [Open the demo](https://v95503297-svg.github.io/session-memory/#en). In *The Friday letter*, select **00:42** and click **AI prompt** below the transcripts.
2. Review the text. The prompt includes the selected turn plus one turn on either side where available, across all sources. Here that means 9 of the session's 23 transcript entries. Remove identifying details, including names in speaker labels. Edits in this dialog affect the copy only.
3. Click **Select prompt**, copy the selection and paste it into an approved chat. The browser makes no model request. Be mindful of clipboard history. This route needs no API key.
4. If the reply simply counts matching versions, ask *“Which exact words support a promise? What would remain uncertain even if we resolved the missing ‘not’?”* Check the reply against the original lines. The demo has no recording.
5. Return to **Review**. If the evidence is insufficient, select **Leave open**, write your own question and click **Save to notes**. In a real session, **Check audio** lets you play your local recording. Review the summary separately.

The chat has no automatic connection to the app. To bring suggestions back beside the relevant turns, use one of the following API options.

## Set up either API option

[Download the ZIP](https://github.com/v95503297-svg/session-memory/archive/refs/tags/v1.0.0.zip), extract it and install [Node.js](https://nodejs.org/en/download) 22 or later. Open a terminal in the directory containing `cli.mjs`. No packages are required. The single HTML file and the hosted demo run without Node.js and cannot make API calls themselves.

```sh
node --version
node cli.mjs demo en trial.json
node cli.mjs check trial.json
node cli.mjs preview trial.json en --rows=3-5
```

Look for `"sources": 3` and `"cues": 8` in the check. The last command **prints locally** the instructions and input for a request. You should see the question about Friday, the disputed line and the wish to read the letter again. Terminal history and logging may retain text. Keep this output private.

Use **Timeline** numbers starting at 1, with both ends included. For just turn 4 use `--rows=4-4`. Omitting the range includes **every turn from every source in this session**, including matching passages. In the JSON, `index` starts at 0, so turn 4 has `index: 3`. Preview again if you change the range or inputs.

## Local model

One option is [Ollama](https://ollama.com/download) with a model installed on your computer. Start the app. If you already have a suitable model, get its exact name with `ollama list`. Otherwise, you can download [qwen2.5:7b](https://ollama.com/library/qwen2.5:7b) as an example. The download needs an internet connection and disk space. Model performance varies by language and task.

```sh
ollama pull qwen2.5:7b
ollama list
```

For the default [local Chat Completions endpoint](https://docs.ollama.com/api/openai-compatibility), run **one** of these blocks in the same terminal. Confirm that the model runs locally, the server does not forward requests and the cloud key is unset.

**Windows PowerShell**

```powershell
$env:SM_ENDPOINT = 'http://127.0.0.1:11434/v1/chat/completions'
$env:SM_MODEL = 'qwen2.5:7b'
$env:SM_API_KEY = $null
node cli.mjs proposals trial.json en questions.json --rows=3-5 --send-text
```

**macOS or Linux, Bash**

```bash
export SM_ENDPOINT='http://127.0.0.1:11434/v1/chat/completions'
export SM_MODEL='qwen2.5:7b'
unset SM_API_KEY
node cli.mjs proposals trial.json en questions.json --rows=3-5 --send-text
```

The `--send-text` option authorizes this request to the configured server. [Open the result](#results). You can skip the hosted option below.

## Server

First check your authorization to send the material to that specific recipient. Review access controls, retention, logging, deletion and pricing. API keys can incur charges. Get the **full Chat Completions POST URL**, the exact model ID and the authentication method from your provider. A chat website address will not work.

The adapter expects a single non-streaming response. It supports `Authorization: Bearer`. Remote URLs must start with `https://`. Query parameters, embedded credentials and redirects are blocked. For example, [Ollama Cloud](https://docs.ollama.com/api/openai-compatibility) uses `https://ollama.com/v1/chat/completions`. Verify the domain with your provider before entering any key.

Use one block **with the fictional session** after running `preview`. Key input is hidden. Use a trusted terminal because subprocesses can access environment variables. Keep keys out of chat, HTML, project files and the command itself.

**Windows PowerShell**

```powershell
$env:SM_ENDPOINT = Read-Host 'Full HTTPS Chat Completions URL'
$env:SM_MODEL = Read-Host 'Model ID'
$secret = Read-Host 'API key' -AsSecureString
try {
    $env:SM_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
    node cli.mjs proposals trial.json en cloud.json --rows=3-5 --send-text
} finally {
    $env:SM_API_KEY = $null
    $secret.Dispose()
}
```

**macOS or Linux, Bash**

```bash
(
  read -rp 'Full HTTPS Chat Completions URL: ' SM_ENDPOINT
  read -rp 'Model ID: ' SM_MODEL
  read -rsp 'API key: ' SM_API_KEY
  printf '\n'
  export SM_ENDPOINT SM_MODEL SM_API_KEY
  node cli.mjs proposals trial.json en cloud.json --rows=3-5 --send-text
)
```

## Results

1. Open **local** `docs/index.html` or the downloaded HTML app. Click **Open review** and choose `trial.json`. If the right session is already open, keep it active.
2. Click **Open review** again and select `questions.json` or `cloud.json`. If any questions came back, the first opens automatically. Look for **AI draft · unverified**. Use **Go to AI draft** to cycle through questions. You can load multiple ranges for one revision. The latest draft for each turn replaces any previous draft at that turn.
3. Loading questions leaves sources and review decisions intact. Check each question and choose what to save. **Export session JSON before closing the tab.** Draft questions stay separate. Reopen the draft file next time to see them again.

For your own work, export the session JSON. Replace `trial.json` with that path, start with `preview` and choose a new output name. Use a private directory outside the repository. Files are unencrypted. There is no automatic redaction. [See data handling](SECURITY.md).

### Request and response details

The `proposals` command sends the instruction, model ID, revision, selected indices, rule flags and each source's ordinal number, speaker label and text. A missing turn appears as `null`. Audio, dates, file names, case code, session title, provider labels, summary, review notes and other meetings are excluded as fields. The dialogue itself may still contain these details. The preview omits authentication headers.

The string in `choices[0].message.content` must be plain JSON without Markdown. A **sample** response for turn 4 follows.

```json
{"proposals":[{"index":3,"note":"Did the speaker promise to send the letter or only ask to read it again?"}]}
```

The adapter validates index values, uniqueness, range and a maximum of 1,500 characters per draft. It attaches drafts to the input revision. Validation cannot tell you whether the suggestion is sound.

| Symptom | What to check |
| --- | --- |
| `consent`, `range` or `size` | Check the final `--send-text` flag, timeline range and size. The adapter limits input JSON to 120,000 UTF-16 code units. The model's context may be smaller. Use a shorter range. |
| `endpoint`, `api`, a connection error or a 90-second timeout | Check the URL, running server, model ID, key, limits and Chat Completions support. Check provider usage before retrying a paid request. |
| `invalid input or response` or `proposals` | Run `check` on the session. Make sure the model returns only the expected JSON with unique indices. Try a shorter passage. |
| `output already exists` | Choose another filename. Existing files are never overwritten. |
| No questions or version mismatch | An empty list is valid and proves nothing. Open the original revision. Generate new suggestions after revising inputs. |

## Measure the benefit for your workflow

Choose several comparable fictional or authorized excerpts. Establish the important facts from the recording first. Start half with the ordinary review and half with AI suggestions. Reverse the order on a fresh set. Include the time spent reading and checking responses.

Record four figures for each method — **important errors caught, important errors missed, unnecessary questions checked and minutes spent**. Record request costs separately. Keep AI for cases where it helps correct a conclusion or saves time without increasing misses. If it merely repeats a flag, the regular comparison may be enough.
