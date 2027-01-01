---
layout: ../layouts/Base.astro
title: Privacy
description: What this site measures, what it does not, and what changes if you accept cookies.
draft: false
---

This site counts visits and a few game events. Google Analytics is added only if you accept it.

## Always, without cookies

- Which page was opened, and which page you came from.
- Your screen size, time zone and browser type.
- In Lights Out: that a game started, which optimizations were installed, that the lights went out (day, grade, early spend, incidents), that "My factory" was used, and that a report was copied.
- That a link to Marshal, Runlease, Breakwater, GitHub or LinkedIn was followed.

This is counted with PostHog in its cookieless mode, which gives each visitor an anonymous identifier that changes every day. Nothing is stored in your browser. The whole of it is one short file, [analytics.js](/analytics.js).

## Only if you accept

On your first visit a bar asks once whether Google Analytics may be used. Your answer is remembered in this browser, so you are not asked again.

- If you accept, Google Tag Manager and Google Analytics are loaded. Google sets cookies and receives the pages you view here and the same game events listed above.
- If you decline, nothing from Google is loaded.

You can change your answer at any time with "Cookie settings" at the bottom of every page. The code is in [consent.js](/consent.js).

## The survey

The [survey](/survey/) is separate from everything above. Its pages have no analytics at all. It is run by Ofir Makmal, who started this site and is the founder of Marshal, Runlease and Breakwater. It is not commercial, and the results are published for everyone.

- **Your answers** are sent and stored as soon as you give them, even if you stop in the middle. We do not ask for your name or your company, and there is no free text.
- **The link you came from.** Links to the survey can carry the name of a channel, for example `?from=linkedin`. We store that name with your answers, to see if one channel has too much weight in the results. It is the same for everyone who uses that link.
- **Your IP address** is stored with a random number, only to find spam and attempts to push the results. We delete it 30 days after the survey closes. We do not use it to find out who you are.
- **Your email address**, if you ask for the industry report, is stored apart from your answers, with nothing that connects the two. We use it once, to send the report.
- **In your browser** we keep your answers, so you can continue later. "Start over" on the first page of the survey and "Delete my answers" at the end of your report remove them from your browser and from our database. We keep only a count of how many people did that.
- **The link to your report** holds your scores, not your answers. Anyone who has the link can see the scores. The scores are in the part of the address after the `#`, which browsers do not send to any server.
- **Backups.** The database is on Cloudflare, which keeps restore points for up to 30 days. Deleted data disappears from them after that.
- **Results** are published only for groups of 30 people or more.

The code that stores the answers is [open](https://github.com/marshal-org/the-software-factory/tree/main/survey-api).

## Never

- No account and no name. No email, unless you ask for the survey report.
- The numbers you type into "My factory" never leave your browser.
- A link can fill in "My factory" for you, as the report from [factorymeter](https://github.com/marshal-org/factorymeter) does. Those numbers sit after the `#` in the link, a part of the address that browsers do not send to any server. The page reads them and then removes them from the address bar.
- No advertising.

Turning on "Do Not Track" or "Global Privacy Control" in your browser switches off all measurement, and you will not be asked about cookies.
