# Adding real assets

The site shows only registered, licensed files. A chapter with no asset shows a plain
backdrop. No stand-in artwork is generated.

## Add a file

Download it from the source page yourself, then:

```bash
npm run asset:add -- --file ~/Downloads/photo.jpg --slot arrival \
  --category vehicles/range-rover --title "Short title" --alt "What the picture shows" \
  --creator "Photographer name" --source "https://source-page" --license "Pexels License"
npm run asset:check
```

Slots: `arrival`, `disassembly`, `engine`, `gearbox`, `repair`, `completed`
(comma-separate to reuse a file). Photos are resized to 2400 px WebP. Several photos in one
chapter become a set of inspection views, labelled by title.

Models must be GLB, under 15 MB, with Meshopt (not Draco) compression. To prepare one:

```bash
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp
```

Very dense scans also need `--simplify-ratio`. Check the result by eye.

Optional model settings, added by hand in `manifest.json`: `rotationY` (degrees),
`paint` (`{"material": "name", "color": "#e8901c"}`), and `explode`
(`[{"node": "Hood", "offset": [0, 0.3, 0]}]`, using node names that exist in the file).
Exploding runs only in the disassembly and gearbox chapters.

A model replaces the photo in its chapter. Keep a photo there too: it is what visitors see
without WebGL or with reduced motion turned on.

## Candidates found on 2026-12-08 (none downloaded)

Check the licence on the page again at the time of download.

| Chapter | Page | Creator | Licence seen | Notes |
|---|---|---|---|---|
| arrival | https://www.pexels.com/photo/sleek-range-rover-suv-on-urban-street-36646945/ | Critical Smith | Pexels License | 3283x4104. Page does not state colour or generation; check by eye |
| engine, repair | https://www.pexels.com/photo/mechanic-working-with-car-engine-10490611/ | Fatih Erden | Pexels License | Mechanic inspecting an engine |
| repair | https://www.pexels.com/photo/mechanic-inspecting-car-in-gladbeck-workshop-29965631/ | Jadan Cut | Pexels License | Workshop in Gladbeck, Germany |
| gearbox | https://sketchfab.com/3d-models/transmission-034c29fff408424ea6365bd7dcc954bb | Artec 3D | CC BY 4.0 | Laser scan, 9.1M triangles; must be heavily simplified. Static: no explode |
| arrival, completed | https://sketchfab.com/3d-models/land-rover-range-rover-bffa210f3e454d8e9665ca23b9d7f38b | Nieve5677 | CC BY 4.0 | 1.5M triangles. No stated origin, generation or part separation: confirm provenance before use |

Rejected because the licence is NonCommercial:

- https://sketchfab.com/3d-models/v8-engine-internals-f8d41716b0a641dda9151c84c7159a24
- https://sketchfab.com/3d-models/manual-transmission-gear-box-811ce409dda746099924ac0b39d34140

Seen in search results, licence not verified (the pages could not be opened):

- https://commons.wikimedia.org/wiki/Category:Land_Rover_Range_Rover_(5th_generation)
- https://commons.wikimedia.org/wiki/Category:Cutaways_of_automobile_engines
- https://commons.wikimedia.org/wiki/File:Porsche-gearbox-cutaway.jpg
- https://commons.wikimedia.org/wiki/File:Brembo_Disc_brake.jpg

## Brand caution

A licence on a photo or model does not clear the Land Rover / Range Rover trademarks.
Some marketplaces restrict branded models to editorial use, which would not cover this
commercial site (https://www.turbosquid.com/help/en/articles/9937426-associated-brands-information).
Read the product page before buying.
