---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

Scope: the whole FarmBiz app shell (sign-in, onboarding, home, entry sheet, history, farm). Visitor mode: Operate.
Audience: farmers in Africa, Asia, Latin America, low-end Android, outdoors, intermittent network. Task: note a sale or expense in under 10 s; know what is left this month.

## Direction contract

seed: 27c31d795d5dbe82d91279ecc618bacb (assigned index 4: market price board)

THESIS: The month's money is read like prices on a market stall's slate board: one big figure, chalk-plain, at a glance. Refuses the fintech dashboard of cards, donut charts and hero metrics.

OWN-WORLD: Slate-green board panel (deep green-black) carrying chalk-white condensed numerals (Barlow Condensed 700, digits only, self-hosted) and harvest-yellow chalk for the one thing that matters now. Working area on a light, faintly green-tinted ground for sunlight. Colour has fixed meaning everywhere: green = earned, terracotta = spent, yellow = this month / current. System sans for all words. Icons: lucide, one stroke.

STORY: Open the app, see "Il vous reste" on the board, tap one of two big buttons at the bottom, pick an icon, type an amount, done. History reads month by month, where money comes from and goes.

FIRST VIEWPORT: Board panel at top (farm name, sync state, month, net figure, earned/spent), tally marks under it (one stroke per entry, bundled in fives, green and terracotta), recent entries list, two thumb-sized action buttons fixed above the bottom nav.

SIGNATURE: Tally marks: each entry of the month adds one chalk stroke; every fifth crosses the four before it. A new entry draws its stroke in.

RAISES: from the vertical feed, the entry sheet owns the whole screen, one task. From the orienteering map, colours mean exactly one thing. From the emission rail, state is carried by form as well as hue: unsent entries have a dashed outline and a cloud-off icon.
