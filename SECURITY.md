# Privacy and data handling

Use fictional data first. Only process recordings and text you have the right to use. Review consent, storage, retention and access requirements for your own environment. Separate case codes are a search filter, not access control. This is a personal review tool. It does not authenticate users, provide field encryption, anonymize input, diagnose, give treatment advice or determine who is telling the truth.

- The hosted demo contains invented examples only. The local browser app reads files selected by the user. No analytics, remote fonts or remote scripts are included. It does not initiate API requests. External links open third-party sites.
- Work lives in tab memory until export. Browser and operating system features, extensions and synced download folders may retain information. Audio is played from a local object URL. Close the tab when finished.
- A review archive includes the source texts and notes. Markdown includes quotations. Neither is encrypted. Use private storage, limit access and review backups. Never commit working files or attach them to an issue. Keep them outside the project directory.
- **AI prompt** prepares an editable copy of up to three turns across all sources. Copying to a chat can disclose that text, including through clipboard history. Keep the output of `preview` private too. [Check the payload and options](AI.md).
- Only the optional CLI `proposals` command with `--send-text` sends transcript content to the endpoint you configure. Text or speaker labels can identify people even without the case ID. Check the endpoint and review provider policies yourself. Keep credentials private. Treat every reply as untrusted.
- Checksums help detect changes. They are not signatures or proof of authenticity. Transcripts may be wrong together. Check the recording, speaker, context, offsets and any disputed claims. Record uncertainties explicitly.

For a security concern, contact the maintainer privately through the contact route on the [author's public profile](https://www.threads.com/@helpmegreywolf). Share only minimal synthetic reproduction steps. Never send records, keys, audio or identifiable screenshots.

## По-русски

Начните с вымышленных данных. Работайте только с материалами, которые вы вправе обрабатывать. Проверьте согласие, доступ, сроки хранения и условия работы в своём окружении. Код истории ограничивает поиск, но не разграничивает права пользователей. Это личный инструмент проверки записей. В нём нет авторизации, встроенного шифрования файлов или автоматического обезличивания. Он не ставит диагнозов, не даёт рекомендаций по лечению и не определяет достоверность слов участников.

- На сайте размещены учебные примеры. Локальная программа читает выбранные вами файлы. В ней нет аналитики, внешних шрифтов и удалённых скриптов. Браузерная версия не вызывает API. Внешние ссылки ведут на сторонние сайты.
- До экспорта работа хранится в памяти вкладки. Учитывайте историю загрузок, расширения, синхронизацию браузера, системы и папок. Аудио открывается локально. Завершив работу, закройте вкладку.
- JSON включает исходные расшифровки и записи, Markdown содержит цитаты. Файлы не зашифрованы. Храните их отдельно от кода и ограничьте доступ, включая резервные копии. Никогда не публикуйте рабочие файлы в Git или обсуждениях.
- «Запрос для ИИ» готовит редактируемую копию до трёх реплик во всех источниках. При копировании текст может попасть в историю буфера обмена и сторонний чат. Вывод `preview` также содержит текст. [Проверьте состав запроса](AI.ru.md).
- Только отдельная команда `proposals` с явным параметром `--send-text` передаёт текст выбранному вами API. Текст и роли могут содержать личные данные даже без кода истории. Проверьте адрес и правила провайдера. Храните ключи приватно. Любые ответы требуют проверки.
- Контрольные суммы позволяют заметить изменения. Они не доказывают подлинность записи. Сверяйте говорящего, время, контекст, аудио и спорные выводы. Сохраняйте неясности явно.

О проблеме безопасности сообщите автору лично через [публичный профиль](https://www.threads.com/@helpmegreywolf). Используйте вымышленные примеры без реальных записей, ключей и личных данных.
