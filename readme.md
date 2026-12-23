<p align="center">
  <img src="cover.png" alt="Grand Theft Vibecode — a side-scrolling crime RPG set in New Carthage" width="640">
</p>

<h1 align="center">Grand Theft Vibecode</h1>

<p align="center">
  <em>It compiled. Mostly.</em><br>
  A fully vibecoded side-scrolling crime RPG. No image packs, no audio files —<br>
  every sprite, car, building, puddle and gunshot is drawn or synthesized in vanilla JavaScript.
</p>

---

New Carthage is not a city. It is one long street with opinions, and every door on it knows your name before you have earned one.

You start as a nobody in a starter tee with a face you built in a chair that has seen worse. V, a fixer in a coat older than your hustle, points at a corner and tells you not to make a speech. Everything after that is your problem.

---

## What's in the box

- **A face, not a class.** A salon creator with a dozen premades, then hair, skin, eyes and mouth. A wardrobe of hundreds of pieces across separate male and female cut lines: chains that hang by weight and finish (curb, rope, cuban, figaro, box, medal, dog tags, rosary), watches with subdials, iced grills, work boots, evening gowns, holsters, and about nine ways to wear a necktie. Try it on before you buy it.
- **A city that moves.** many shops, fronts, gates and rooms, a live 24-hour clock, rain that lands in real puddles, and seven weekly events that quietly move prices and purses. The ward from level 1, Downtown at level 10, and Downtown does not hold your hand.
- **Turn-based alley combat.** Mark a target, guard, draw a different gun mid-fight, throw frags and molotovs, patch yourself with bandages, slam adrenaline for a double swing, or take something worse and hope the overdose roll belongs to somebody else today. Bullets, blades and blunt objects each sound different and leave different mess.
- **Two dozen minigames, none the same.** Grill dogs. Fish the harbor at night. Keep the beat at the Velvet Room. Real-physics eight-ball with a called pocket on the eight. Strip a car for Rico. Drive the hook in the dockyard. Run Edie's paper route. Shake a tail through traffic. Hustle Dizzy's corner. And at The Royale: slots, blackjack, video poker, a European wheel and a photo finish.
- **A crew that talks back.** Seven hireable companions pulled out of a bad crew and then given their own closets, guns, vests, mods, meds and opinions. Put one on a front to skim your income, or bring them along and watch them spend their own pockets in the alley.
- **A city you can own.** Buy seven fronts from the safehouse computer, take eight blocks off whoever holds them, crack seven scores from a convenience-store register to a mansion vault, and collect the dawn cut when you sleep.
- **Cars with opinions.** Eight Lot 9 vehicles plus Lowline Customs: body kits, wings that change grip on the line, tint, neon, hoods and engines that actually change street pace and race results.
- **Levelling that isn't just a number.** 40 levels, five attributes, ability points, combat perks and lifestyle perks at levels 5, 10, 15 and 20 — spent at the Iron Gym, where Vega watches you work the bag and offers no comfort.
- **Two dozen story missions.** From a corner boy with a chain to Don Salvatore in a dark room, with a few knives in the middle and a confession near the end. V pays, V lies, V points, and the game is honest about which one is which.
- **Sound made with oscillators.** 25 area scores, footsteps per surface, gunshots per weapon class, impacts, a motor that climbs with speed, and a track that swaps when the fight starts.

No frameworks. No build step. No assets folder full of PNGs and WAVs. Every pixel, puddle and scream is generated at runtime.

---

## Running it

The game is static files plus a tiny Node save server that writes your progress to a text file.

```bash
node save-server.js
```

Then open the served page on `127.0.0.1:8765`. Saves go to `localStorage` and are posted to the local server, so you can back up or hand-edit the save file — it lands as `save-with-10-coke.txt`, which is exactly the kind of name this city gives things.

No dependencies. Node and a browser is the whole stack.

---

## Controls

| | |
|---|---|
| Walk | `←` `→` or `A` `D`, or click the street |
| Enter / talk | `↑` or `E` |
| Car | `F` to get in and out |
| Character | `G` |
| Closet | `I` (at the wardrobe) |
| Computer | `C` (at the desk) |
| Follower | `Q` |
| Close | `Esc` |
| Help | `?` |
| Title menu | `F2` |

**Combat:** `1`–`9` to mark a foe, `Z` strike, `X` guard, `C` item, `V` throw, `B` run.
**Minigames** list their own keys on screen, usually `1` to `5`.

A fight or a street stop stays up until you choose. `F2` and `Esc` will not dismiss it.

---

## Content

**Adults only.** All characters portrayed are 18 years of age or older. Mature content includes strong language, drug use, graphic violence and gore. Do not play it at work, and do not play it with your mother reading over your shoulder.

---

## License

MIT. Fork it, sell it, ship it, ship it badly, ship it well — just leave the notice in the files. Code and the generated art and audio are covered by the same license.

See [LICENSE](LICENSE).
