# From transcript variants to memory

[По-русски](#как-работает-сверка) · [Example input](tests/fixture.sample) · [Guide](GUIDE.md)

```mermaid
flowchart LR
    A["Timed transcripts"] --> B["Session binding & SHA-256"]
    B --> C["Time alignment"]
    C --> D["Every source pair"]
    D --> E["Review disputed cues"]
    F["Local audio"] --> E
    E --> G["Notes with line references"]
    G --> H["Summary review"]
    I["Meeting summary"] --> H
    G --> J["Case search"]
    H --> K["Versioned export"]
    J --> K
```

## What runs

The browser and Node CLI share the same review engine. The browser uses static files in `docs/`. The CLI reads explicit paths. Both work without a database. The primary system that inspired this edition routes meetings, consults additional models and works with private services. This distribution begins at the transcript stage. Its source was written separately for the public release.

| Module | Responsibility |
| --- | --- |
| [engine.js](docs/engine.js) | Parsing, matching, pairwise flags, evidence, revisions, case search |
| [report.js](docs/report.js) | Markdown report, label translations, projection for a review model |
| [examples.js](docs/examples.js) | Three fictional cases, eight encounters each, two language versions |
| [ui.js](docs/ui.js) | Timeline, pair comparison, source inspection, review decisions and memory |
| [local.js](docs/local.js) | In-memory workspaces, file selection, audio seeking, version tracking and export |
| [cli.mjs](cli.mjs) | Batch import, archive verification, reports, optional model adapter |

## Data contract

A raw session has `id`, `client`, ISO `date`, `title`, optional `summary` and `window`, and a `sources` array. Each entry has `name`, UTF-8 `text` and optional signed `offset` in seconds and `partial` flag. A supplied source `session`, `client` or `date` must agree with the enclosing meeting. The importer cannot verify recording identity when these fields are missing. Always check that manually.

For an adapter, convert each provider's response to timed lines (`[00:42] Speaker: text`) or VTT/SRT. Keep the source text, stable pseudonymous speaker tags and original timestamps. Put any provider summary in the separate `summary` field. Save the object as JSON. Run `node cli.mjs check input.json` or open it with **Open review** in the local app. For reviewed data use the versioned archive produced by `pack`.

## How alignment works

1. Parse timestamps and retain inclusive, one-based line ranges. Add per-source offsets to obtain the common clock. Keep the original source strings and hash their UTF-8 text. The digest describes the imported text. Pasting or re-encoding may change it.
2. Process sources in input order. Use the first one to establish initial rows. For each subsequent stream, move forward through unused rows within the time tolerance. Rank candidates by token-set overlap and proximity. Require some overlap in the outer half of that window. Keep unmatched cues as additional rows. One source contributes at most one cue per row.
3. For each row compare all `n(n−1)/2` pairs with at least one cue. Both missing means no observation. One missing means a gap. For the rest, flag different negation terms, numeric tokens, selected modal words, question punctuation, speaker tags, unknown roles and remaining wording changes. One row can have several flags. These counts are not confidence scores.
4. The reviewer can choose one source and type a claim with a reason or leave an open question. A cited note records its source label, hash, original lines, time, text and speaker. The engine checks references. Humans check meaning. A summary is reviewed separately against a draft. A note edit invalidates the summary check.
5. Importing an archive recomputes the session revision, regenerates citations and compares the stored checksum. A revised input starts a new review. Prior revisions can be exported separately in the same tab. Memory searches the current case in the loaded set, with optional transcript matches. It performs case-insensitive substring matching with Unicode normalization and folds Russian ё to е.

## Boundaries

Alignment is greedy, order-sensitive and one-to-one. It can misalign repeated words, interruptions, split or merged cues, drifting clocks and duplicate speakers. The markers are bilingual heuristics. They can miss paraphrases, punctuation, signed quantities and nuanced intent. A green decision records a human choice, not independent confirmation. No transcript or combination of providers is ground truth. The separate summary check is manual.

Limits per session are 12 sources, 4,000 cues per source, 16,000 total cues, 10,000 characters per cue, 1.5 million UTF-16 units per source and 5 million across source texts. The first and last cue times describe observed coverage only. The model adapter limits its request data to 120,000 JSON characters. Imports have no background retries or automatic provider fallback.

## Как работает сверка

Браузер и командная строка используют одно ядро. Публичная версия начинается с готовых расшифровок. Её код написан отдельно. В закрытой системе остаются назначение встреч, автоматическое получение записей, частные подключения и доставка материалов.

1. На входе — код истории, идентификатор встречи, дата, заголовок и тексты с метками времени. При наличии идентификаторов в самих источниках программа проверяет их совместимость. Если идентификаторов нет, принадлежность материалов подтверждает человек.
2. Первый текст задаёт начальные строки. Для каждого следующего программа идёт по времени вперёд, учитывает поправку часов и ищет совпадения в пределах допуска. Среди кандидатов она учитывает близость времени и долю общих слов. Несопоставленная реплика остаётся отдельной строкой.
3. Для трёх расшифровок получается три пары, для четырёх — шесть, для двенадцати — 66. Если в паре отсутствует одна реплика, фиксируется пропуск. Если отсутствуют обе, пара в этом эпизоде не оценивается. Правила ищут отрицания, числа, вопросы, смену роли, отдельные маркеры намерений и другие отличия текста.
4. Выбор основания делает человек. С решением сохраняются формулировка, роль, точные строки, время, цитата и контрольная сумма текста. При сомнении можно оставить вопрос открытым. Сводка проверяется отдельно по конспекту. При правке конспекта её статус сбрасывается.
5. При загрузке архива программа повторно вычисляет версию источников и цитаты и проверяет контрольную сумму. Поиск ограничен выбранной историей среди загруженных встреч. Учитываются регистр, пробелы и варианты «е» и «ё» при нормализации.

Сопоставление зависит от порядка источников. У каждой реплики не больше одного соответствия в каждом тексте. При разной нарезке, повторах, перебиваниях и расползании временных меток нужна ручная сверка. Программа может пропускать переформулировки, знаки чисел и смысловые нюансы. Совпадение нескольких текстов не доказывает точность.

На встречу можно загрузить до 12 источников, до 4 000 реплик на источник, до 16 000 суммарно. Одна реплика вмещает до 10 000 знаков. Максимальный размер текста — 1,5 млн единиц UTF-16 на источник и 5 млн на все расшифровки. Объём данных для необязательной проверки через API ограничен 120 000 знаками JSON. [Инструкция и примеры](GUIDE.ru.md).
