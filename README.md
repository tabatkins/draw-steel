# Draw Steel Director Tools

A collection of local-only, zero-dependency web apps for *Draw Steel* Directors, live at <https://tabatkins.github.io/draw-steel/>. Each tool runs directly in your browser (no installation required), saves state locally in `localStorage` with a shared campaign switcher and JSON import/export, includes undo and activity logging, supports light and dark themes, and includes presets for *The Delian Tomb*.

## Tools

### Encounter Ledger ([`encounters/`](encounters/))

Live app: <https://tabatkins.github.io/draw-steel/encounters/>

Set up your adventuring party and run *Draw Steel* combat encounters at the table.

- **Party & Encounter Management:** Maintain a reusable Party Roster, create or edit saved encounters (organized into optional folders), merge encounters pre-battle or mid-combat, and track multiple running encounters at once.
- **Combat Runner:** Tracks alternating initiative, rounds, Malice generation and spending (basic and custom encounter moves), Stamina/Winded status, conditions, and reactions.
- **Monster Rules Support:** Handles Minion shared Stamina pools and area damage, attached Captains, Solos with multiple turns and Villain Actions, group splitting, and Reinforcements.
- **Presets:** Ships with 34 encounters and 9 level-1 pregen heroes from *The Delian Tomb*, plus support for loading custom JSON preset packs.

### Negotiation Ledger ([`negotiations/`](negotiations/))

Live app: <https://tabatkins.github.io/draw-steel/negotiations/>

Create, save, and run *Draw Steel* NPC negotiations with live rules previews.

- **Interest & Patience Tracking:** 0–5 pip tracks with starting attitude presets, native-language Patience bonuses, live offer previews (default or custom per-NPC), and automatic end-state detection.
- **Argument Resolver:** Pick Motivations, Pitfalls, Neutral/Generic arguments, or *Read the NPC* to preview tests, roll tiers, modifiers (lies, repeated arguments), and projected Interest/Patience before applying.
- **Traits & Notes:** Tracks Hidden vs. Known and Unused vs. Used traits, Impression/Renown edge reminders, and auto-saving notes during play.
- **Presets:** Ships with 5 NPCs from *The Delian Tomb*, plus support for loading custom JSON preset packs.

### Respite Clocks ([`clocks/`](clocks/))

Live app: <https://tabatkins.github.io/draw-steel/clocks/>

Create, track, and synchronize respite-based campaign countdown clocks.

- **Global & Manual Ticking:** Advance all active clocks together with `+1 Respite`, click visual dial wedges to adjust individual clocks, and pause or resolve clocks as events play out.
- **Escalations & Completion Notes:** Attach per-tick foreshadowing/escalation reminders and completion notes that surface automatically in an alert banner when triggered.
- **Presets:** Ships with 5 clocks from *The Delian Tomb*, plus support for loading custom JSON preset packs.

## Running Locally

All three tools work directly over a `file://` URL. Because they auto-discover their preset packs via `presets/index.json` (which browsers restrict on `file://`), either load `.json` files manually from the Presets sidebar or serve the repo locally:

```bash
python3 -m http.server 8000
# or equivalent using your tool of choice
```

Then open `http://localhost:8000/encounters/`, `http://localhost:8000/negotiations/`, or `http://localhost:8000/clocks/`.

## Contributing Presets

Have a published *Draw Steel* adventure with a compatible license and want its encounters, negotiations, or clocks included as presets? Open a PR or issue with the details.

## License

This project is licensed under the [MIT License](LICENSE).
