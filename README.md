# Negotiation Ledger

A local-only, zero-dependency web app for *Draw Steel* Directors to create, save, and run NPC negotiations at the table.

Live, fully-usable version at <https://tabatkins.github.io/ds-negotiation/> - no need to download or install anything yourself.

## Features

- **Interest & Patience Trackers** — Live 0–5 pip tracks with quick steppers, starting attitude presets (Hostile through Trusting), native-language Patience bonuses (`+0` / `+1` / `+2`), and automatic end-state detection (Hostile Breakdown at Interest 0, Best Final Offer at Interest 5, or Out of Patience at Patience 0).
- **Live Offer Preview** — Displays the NPC's current offer for their Interest level, using standard *Draw Steel* defaults or per-NPC custom offers for Interest 0–5.
- **Rules-Aware Argument Resolver** — Pick a Motivation, Pitfall, Neutral concept, Generic Argument, or *Read the NPC* to see the exact test, roll tiers (`≤11`, `12–16`, `17+`, `Nat 19–20`), modifiers (*Caught in a lie*, *Repeated generic argument*), and projected Interest/Patience before applying the result.
- **Trait & Renown Tracking** — Tracks Unused vs. Used Motivations, Hidden vs. Known traits (with a quick reveal prompt after a `17+` *Read the NPC* check), and Impression / Renown edge reminders.
- **Negotiation Log, Undo & Reset** — Logs every applied roll and manual adjustment, supports multi-step Undo, and lets you reset a run back to the NPC's starting values.
- **NPC Setup Editor & Live Notes** — Create, edit, duplicate, and delete NPC setups with custom notes on individual Motivations and Pitfalls, plus an auto-saving Misc Notes box during play.
- **Preset Packs** — Auto-loads preset packs registered in `presets/index.json` (includes 5 NPCs from *The Delian Tomb*), or load `.json` preset files directly from disk.
- **Local Storage & JSON Import/Export** — All saved negotiations persist in browser `localStorage` and can be exported or imported as JSON.
- **Light & Dark Themes** — Follows OS color-scheme preference with a manual light/dark toggle.

## Running Locally

The tool runs perfectly fine locally (over a `file://`) URL, but can't recognize the Presets index, and requires you to manually load any JSON files you want to use (via the **+ Load JSON** button in the Presets sidebar section).

If you run it with a server, then both of these work automatically in the tool. If you don't have access to a web server, you can run any static HTTP server locally:

```bash
python3 -m http.server 8000
```

(Or equivalent in your language of choice)

Then open `http://localhost:8000` in your browser.

## Custom Preset Packs

Preset packs live in `presets/` and are registered in `presets/index.json`:

```json
[
  "delian-tomb.json",
  "my-campaign.json"
]
```

Each preset pack file has a `title` and a `presets` array of NPC definitions:

```json
{
  "title": "My Campaign",
  "presets": [
    {
      "name": "Zola Honeycut",
      "subtitle": "Guildmaster of the Clock",
      "nativeLanguage": "Caelian",
      "impression": 2,
      "initialInterest": 2,
      "initialPatience": 3,
      "motivations": [
        { "id": "discovery", "note": "Fascinated by lost clockwork schematics." },
        { "id": "legacy", "note": "Wants the guild remembered for generations." }
      ],
      "pitfalls": [
        { "id": "greed", "note": "Offended by blatant bribes." }
      ],
      "notes": "Roleplay cues, special conditions, or Victory awards.",
      "customOffers": {
        "5": "Grants full access and gifts a rare schematic.",
        "4": "Grants full access on the heroes' terms.",
        "3": "Grants access in exchange for a favor.",
        "2": "Refuses access, but shares a partial map.",
        "1": "Refuses to help.",
        "0": "Orders the heroes removed from the guildhall."
      }
    }
  ]
}
```

Valid Motivation / Pitfall `id` values:
`benevolence`, `discovery`, `freedom`, `greed`, `higher_authority`, `justice`, `legacy`, `peace`, `power`, `protection`, `revelry`, `vengeance`.

### More Presets

Do you have a published adventure (with a compatible license so I can actually use it) and want your built-in negotiations as a preset? PR me, or at least open an issue with the details so I can add it for you!

## License

This project is licensed under the [MIT License](LICENSE).
