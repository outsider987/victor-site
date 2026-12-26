# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + TypeScript, no UI framework, static build deployed to GitHub Pages at `outsider987.github.io/victor-site` (existing URL and Actions deploy preserved). The page is prerendered HTML and CSS; the only script switches the language, plays the recording in view and starts two one-time drawings. On 2026-12-26 this replaced the three.js clay world, which the user found too showy.

## Users

Two audiences, weighted equally (confirmed by the user):

- **Hiring side:** recruiters and engineering managers evaluating Victor for remote or international senior full-stack, frontend, or backend roles. They skim many portfolios and need role, strengths, and proof within seconds, then a resume or a way to reach him.
- **Client side:** business owners (mostly Taiwan) looking for someone to build and run a website or system end to end, the way 3C換金所 and 天鳳宮 were built. They need to see shipped, live work and a direct way to start a conversation.

## Product Purpose

The personal portfolio of Victor Chang (Chang Yao Hsien). It lets a visitor quickly understand what he can do and what he has built, is memorable enough to be retold, and converts both audiences into contact: email, LinkedIn, resume download, or a visit to a live project.

## Positioning

A senior full-stack engineer (8+ years, since 2018) whose work spans real-time operations platforms (a live sportsbook back office on Go, NATS, WebSocket), regulated business workflows (insurance claims and clinic operations), edge-native client sites shipped on Cloudflare, and games. He works with AI agents through a documented, verifiable method rather than ad hoc prompting.

## Operating Context

- Visitors usually arrive from a resume link, LinkedIn, or the GitHub profile (`@outsider987`), on desktop or phone.
- The site follows the résumé PDF it links, `public/resume/Victor_Chang_Resume.pdf` (user, 2026-12-26); the three older variants beside it are only kept so old links work. That PDF is the user's own with the insurer client's name taken out: never publish the name, on the page or in a file.
- Public contact: `t7902195204@gmail.com`, `linkedin.com/in/yao-hsien-chang`, `github.com/outsider987`. Location Taiwan (UTC+8).

## Capabilities and Constraints

- **Language:** English primary with a Traditional Chinese toggle.
- **Featured works (user-selected):** CypherLab, Mediconcen, 開票所 (vote), 3C換金所 (3ccash.com), 天鳳宮 / 勇氣媽祖 (courage-mazu.com), 西遊傳奇 (xiyou-demo, replaced Sandstorm God on 2026-12-26), BetCorgi.
- **Not featured:** the comics site (scrapes copyrighted content). Matchbook and HoldBook were offered and not selected this round.
- **Little text (user, 2026-12-26):** don't put every fact on the screen; that is what makes a page smell of AI. Show the product, a drawing or a logo instead. Nothing showy.
- **Each work answers three things (user, 2026-12-26):** what it is for, what Victor did on it, and the tech, as logos. One or two plain sentences, no more.
- **He explains the works too (user, 2026-12-26):** the page says what a work is; what Victor made of it he says in a bubble, left of him on the picture, one line per stretch of scrolling, and the recording goes to the part he talks about (`tells` in `src/site.ts`). Small windows, phones and reduced motion have the same lines as text.
- **The little man tells the story of each job (user, 2026-12-26):** in wide windows the experience section holds still and he tells one job per stretch of scrolling; small windows and reduced motion have the stories as text. Stories are in Victor's voice and say only what the résumé says. The first job is the army: military academy graduate, career soldier, armor, tank commander (戰車車長), discharged as Corporal (下士). That is all he has said; no years, unit or crew size until he gives them. Each drawing belongs to its job and stands on that job's bar.
- **CypherLab and Mediconcen are drawn animations (user, 2026-12-26):** `tools/capture/scenes`, made-up data, only what the public résumé already says. No screenshots of either product on the page.
- **BetCorgi was a team project:** by its git log Victor did the screens of several games (Blackjack, Stairs, Space Dice, Ring, Tower, Cryptos) and the deposit dialogs. Never say he made all of it. The line says only that he worked on some of the games: no list of games, no Go server (user, 2026-12-26).
- **AI collaboration section (user's explicit request):** how Victor runs projects with AI agents must be on the site.
- **His own drawings (user, 2026-12-26):** `public/ui/me-smile.svg` and the favicon are traced from Victor's line drawings of himself. The full figures in `public/ui/me/` were drawn by Codex in that style, at his request, because cut-outs of the originals looked cropped; the footer says so. Each one stands on an edge and means something where it is. One of them is jointed and goes through the whole page with the reader (user, 2026-12-26): he keeps to the right edge and pulls the page up by a rope as fast as it is scrolled; as soon as a work's picture comes in, without waiting for the page to stop, he leaps onto its middle, rides it up and does that work's job; between works he is back at the rope, or leaps straight to the next picture when the page moves fast. He must stay smooth: one figure, never two, no cuts. When he walks he is seen from the side and his feet do not slide. Phones have no edge, so there he leaps in from the side; with reduced motion the still figures stand in. The sheets and the script that cuts them are in `tools/figures/`. The other person in the originals is a private person and stays out.
- **西遊傳奇:** the line names what Victor made: the art, the math and the Go server. Nothing more (user, 2026-12-26).
- **No generated demo videos:** the three old MP4s in git history were AI-made, with garbled interface text. Recordings come from the real products (`tools/capture/clips.py`).
- **Confidentiality:** CypherLab and Mediconcen are shown only through sanitized or already-approved screenshots and videos. No tenant or operator identities, wager or exposure data, pricing or settlement logic, patient or claim data, internal hosts, or production topology.
- **Resilience:** everything reads without JavaScript or motion.
- **Undecided:** a personal domain does not exist yet; deploy stays on GitHub Pages.

## Brand Commitments

- Name as "Victor Chang"; formal form "Chang Yao Hsien (Victor)" as on the resumes. No Chinese-character name is on record; do not invent one.

## Evidence on Hand

- **Resumes:** `C:\Users\outsider\Documents\Victor_Chang_{FE_Resume_v11,FullStack_Resume,Backed}.pdf`. Roles: CypherLab (Feb–Aug 2026), Mediconcen (Feb 2022–Jan 2026), Paradromix (Jul 2021–Feb 2022), ULIC TEK (Jan 2018–Jul 2021); BSc Chemistry, Chia Nan University (2017).
- **Live sites:** `3ccash.com`, `admin.3ccash.com`, `courage-mazu.com`, `xiyou-demo.outsider987.workers.dev`, `casino-ail.pages.dev`.
- **Screens and video:** prior portfolio assets in `~/github/victor_resume/public/projects/` (CypherLab markets board and audit, Mediconcen OCR claims workbench and clinic portal) and `public/projects/*/*.mp4` in the old site (CypherLab market and odds demos, Mediconcen workflow demo); fresh captures of the live sites.
- **Election project:** `~/github/vote` contains the 3D results site, 2022 replay data, the poller and Cloudflare publishing scripts; `vote.outsider987.workers.dev/?source=replay` is the public replay. The 2026 count has not happened yet.
- **Project facts:** thunder-court-xiyou README (art, TypeScript math engine, Go server); BetCorgi README (Nuxt + Go Socket.IO, 20 games, server-authoritative settlement, virtual points only); 3ccash AGENTS.md (Nuxt SSR in Durable Objects, D1, Pages admin, LINE webhook); temple AGENTS.md (Nuxt 4 on Workers, D1, R2, LINE Login, shop, fund, calendar, admin).
- **AI method evidence:** `~/cypherlab/sportsbook-skills` (one skill set installable into Claude, Codex, or any agent), `~/cypherlab/backoffice-e2e-agent-harness` (Claude Code + MCP Playwright against a live environment, human-gated tickets), `~/cypherlab/backoffice-specs` (spec → plan → tasks gates), workspace `CLAUDE.md` operating rules, `AGENTS.md` project maps in client repos.
- **Absent, never fabricate:** testimonials, client quotes, traffic or revenue figures, user counts, performance claims beyond what READMEs state.

## Product Principles

1. **Prove, don't claim.** Every capability points at something shipped: a live link, a real screen, a video, a repo.
2. **Two audiences, one story.** Engineering depth for hiring managers and shipped outcomes for clients, both reachable from the first screen.
3. **Respect confidentiality.** Professional work is shown the way its owners would allow, never with proprietary detail.
4. **Plain.** White page, black type; colour comes from the products.
5. **Legible in seconds.**
