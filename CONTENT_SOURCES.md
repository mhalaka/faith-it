# Content sources and review

The [source registry](content/sources.json) records publication, rights holder, URL, edition, language, license, channel permissions, attribution, evidence, verification date and status. A `verified` entry is scoped to its exact edition and listed uses. `candidate` and `restricted` entries grant no distribution rights. A candidate can be researched and registered before its rights have been confirmed.

## Research and release gates

| Resource | Evidence and action before publication |
| --- | --- |
| Coptic Reader | The official directory and product catalog identify Coptic, English and Arabic resources for the Book of Hours, Katameros, Synaxarion, Holy Psalmody and seasonal praises, Antiphonary/Difnar, the Divine Liturgies, Pascha and sacramental rites. Use the catalog to plan coverage. Obtain edition- and channel-specific permission and a permitted delivery method for Faith It before ingesting app content. The Metropolis website's general permission is for personal or internal noncommercial use. [Official apps directory](https://suscopts.org/diocese/apps) · [Coptic Reader content catalog and contact](https://www.copticreader.org/) · [Metropolis terms](https://www.suscopts.org/terms) |
| Agpeya, Divine Liturgies and calendar | The Metropolis provides an English Agpeya reference, public liturgy references and an official calendar. The three liturgies are documented by the Metropolis and the Diocese of New York and New England. Use them for edition discovery and date verification. Confirm reproduction rights, authoritative languages and the exact editions for St. Basil, St. Gregory and St. Cyril. [Agpeya](https://cdn.suscopts.org/files/mightyarrows/agpeya.html) · [Divine Liturgies](https://www.suscopts.org/coptic-orthodox/church/liturgy) · [Calendar](https://suscopts.org/coptic-orthodox/church/calendar) · [Diocesan liturgy overview](https://nynecopts.org/new-to-orthodoxy) |
| Full Coptic Orthodox canon | Diocesan sources establish the inclusion of deuterocanonical books and discuss edition differences. Have a designated Coptic Orthodox reviewer approve the full book list, additions, ordering and versification. Map coverage book by book for each edition. Use only reviewed alternate editions with explicit labels where a requested translation has a gap. [Canonical books reference](https://www.suscopts.org/mightyarrows/vol7_no1/omittedcanonicalbooks.pdf) · [Diocesan canon and edition guidance](https://qa.suscopts.org/index.php?catid=188&qid=999) |
| English NKJV | Thomas Nelson's publisher provides a formal route for app and full-translation rights. Request the exact use and edition, including offline storage, sharing, audio and AI separately. Full NKJV app use is restricted until written clearance. The independently labeled World English Bible Classic is a public-domain candidate for approved gaps. Confirm book-level fit and preserve its trademark and edition notices. [Publisher permissions](https://www.harpercollinschristian.com/sales-and-rights/permissions/) · [World English Bible Classic](https://www.ebible.org/find/details.php?id=eng-web) |
| French and Arabic Scripture | eBible.org identifies the Louis Segond 1910 `fraLSG` and standard Arabic Van Dyck `arb-vd` digital texts as public domain. The registry grants display, offline text and sharing for those exact text editions. Canon coverage, the selected release packages, versification and theology still require review before publication. Audio and AI retrieval remain separate gates. [Louis Segond 1910](https://ebible.org/fraLSG/copyright.htm) · [Van Dyck](https://ebible.org/arb-vd/copyright.htm) |
| Katameros, Synaxarium, Holy Psalmody, Tasbeha, Difnar, Pascha and sacraments | Investigate the exact Coptic Reader or independent Church edition for each resource and language, including approved readings, liturgical responses, saints' icons and translations. Confirm machine-readable access, reuse scope and an authorized delivery channel. The Coptic Reader catalog is a coverage reference. [Coptic Reader](https://www.copticreader.org/) · [Diocesan liturgy and hymn references](https://nynecopts.org/new-to-orthodoxy) |
| Coptic text and transliteration | Coptic Scriptorium offers public corpus releases whose licenses differ by file. Review the exact corpus license and dialect, including the more limited Sahidica terms. Treat transliteration, translation and embedded recordings as distinct contributions or assets. [Coptic Scriptorium corpora](https://github.com/CopticScriptorium/corpora) |
| Church Fathers, hymns and media | CCEL lists historical Church Fathers editions, including volumes with public-domain text. Verify the exact translation and transcription, then review Orthodox use and AI eligibility. Alhan has a seasonal hymn catalog for asset discovery. Confirm performer, publisher, lyrics, translation and offline playback rights separately for recordings. [CCEL](https://www.ccel.org/fathers) · [Example CCEL rights record](https://www.ccel.org/s/schaff/ecf/index.html) · [Alhan](https://alhan.org/) |

Phase 1 registers source metadata and uses internal test fixtures to verify the workflow. A published edition is a separate release decision requiring rights evidence and theological approval. Keep restricted source files and evidence in approved storage. Never copy Coptic Reader code, proprietary design or protected assets, or bypass delivery restrictions.

## Protected operations

Use a dedicated operator connection from a trusted terminal. Registry changes, approved provenance and format definitions belong in version control where the materials and evidence may lawfully be stored. Assign review and publication to authorized people and retain the written rights reference and reviewer identity in the private workflow.

```sh
npm run content -- register content/sources.json
npm run content -- import /approved-inbox/draft.json
npm run content -- import /approved-inbox/batch.csv
npm run content -- transition "$VERSION_ID" theological_review "$REVIEWER" "$REVIEW_REFERENCE"
npm run content -- transition "$VERSION_ID" approved "$APPROVER" "$APPROVAL_REFERENCE"
npm run content -- transition "$VERSION_ID" published "$PUBLISHER" "$RELEASE_REFERENCE"
npm run content -- revoke "$SOURCE_KEY"
```

JSON accepts a single draft or an array. CSV accepts the exact named columns below in any order and supports quoted UTF-8 text with commas and newlines. Each batch requires 1–500 records, uses a 4 MiB file limit, and succeeds or rolls back together. `kind` uses the catalog's defined values, `language` one of `en`, `fr`, `ar`, `cop`, and `version` a positive integer. `sourceLocator` identifies the original passage, page, section or approved asset. `body` is plain data and must be rendered as text or passed through an explicit later renderer.

```text
kind,slug,language,version,sourceKey,sourceLocator,title,body
```

Source keys and revision numbers are immutable. An identical retry reuses the existing revision. A correction needs a new revision and a changed rights record needs a new source key. Advance a draft through theological review and approval before publishing. PostgreSQL records the event, claimed reviewer, database login and evidence reference. The operator role cannot edit or delete the history. Revoking a source disables reads of current publications based on it without silently falling back to an older revision. Reads check `display`, `offline`, `share`, `audio` and `ai_retrieval` independently. [Database](DATABASE.md) · [Maintenance](MAINTENANCE.md)

## Daily dashboard records

Submit a separate reviewed catalog item for each display language and Gregorian civil date. Use `bible/daily-verse-YYYY-MM-DD`, `calendar/daily-observance-YYYY-MM-DD`, or `saint/saint-of-the-day-YYYY-MM-DD` as the kind and slug. The title, body, source locator, edition and attribution come from the current publication and its registered source. The established import, theological review, approval and publication workflow applies. A record appears only while the source has current display rights. Missing translations and missing or revoked records produce an unavailable state. Production still needs approved dated material.
