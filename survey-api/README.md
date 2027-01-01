# survey-api

Receives the answers to the survey on this site and stores them in a private database.
It is a small Cloudflare Worker with a D1 database. The site itself is static and cannot store anything.

**No answers, no email addresses and no keys belong in this repository.** The code is open, so anyone can check what is stored.

## What is stored

| Table | What | When it is deleted |
|---|---|---|
| `responses` | a random ID, the version of the questions, start and finish time | when the person asks |
| `answers` | the chosen options, saved the moment they are given | when the person asks |
| `ips` | the IP address, used only to find spam | 30 days after the survey closes, or when the person asks |
| `deletions` | how many people deleted their answers on each day, and nothing else | never |
| `emails` | addresses of people who asked for the report, with nothing that links them to answers | after the report is sent, by hand |

Free text is refused, so nobody can send a name or a company by mistake.
Cloudflare keeps restore points of the database, for up to 30 days depending on the plan. Deleted rows stay in those restore points until they expire.

## Requests

All are `POST` with JSON, and answer `204` with no content. There is no request that returns answers.

| Path | Body |
|---|---|
| `/answer` | `{ "id": "<random UUID made in the browser>", "version": "v1", "question": "stage", "value": "by-hand" }` |
| `/finish` | `{ "id": "..." }` |
| `/delete` | `{ "id": "..." }`, works after the survey closes too |
| `/email` | `{ "email": "..." }` |

`value` is an option code, a number from 1 to 5, a list of codes, or pairs of codes such as `{ "bug-fixes": "already" }`. `null` clears an answer.

## Test it and run it locally

Needs Node 22.13 or newer. No Cloudflare account is needed.

```
npm install
npm test
npm run dev
```

## Deploy

For the maintainer only. It is done by hand, so this public repository holds no Cloudflare key.

1. Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
2. Put the real `database_id` in `wrangler.jsonc`, and check `SURVEY_CLOSES`.
3. `npx wrangler d1 migrations apply survey --remote`
4. `npx wrangler deploy`

## Get the data

```
npm run export -- --out ~/survey-export
```

This writes `responses.csv`, `answers.csv` and `emails.csv`: everything, exactly as it was stored. `same_ip` in `responses.csv` says how many people shared one address, so repeated answers are easy to find. Add `--ips` to also get the addresses, and delete that file when the check is done. The tool refuses to write inside this repository.

To know which channel people came from, share links such as `/survey/?from=linkedin` (small letters, digits and hyphens, up to 24). The name is in `answers.csv` as the question `source`. No row means a link without a name.

## See the results

```
npm run results -- --out ~/survey-results.html
```

This builds one page with findings, groups and every question. It holds counts and averages only. Keep it private until the report is out: a small group can still point to a person.

## Connect the site

The survey page reads the address of this service from `PUBLIC_SURVEY_API` when the site is built. Set it as a repository variable. It is a public address, not a secret. While it is empty, the page says that the survey opens soon, so nobody can answer when nothing can be saved.

The questions are in [`src/survey/questions.js`](../src/survey/questions.js), and the score is in [`src/survey/score.js`](../src/survey/score.js).
