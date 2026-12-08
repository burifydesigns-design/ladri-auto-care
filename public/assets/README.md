# LADRI real automotive asset library

All published photographs are locally stored under public/assets/, registered in
manifest.json, and credited in ASSET-LICENSES.md. The website does not hotlink
to third-party image hosts.

## Current chapter coverage

| Chapter | Acquired assets | Notes |
|---|---|---|
| Arrival | Orange Range Rover Velar; orange Land Rover Discovery 5 | Genuine Commons photographs; the Discovery is not represented as a Range Rover |
| Disassembly | Orange Discovery 5; engine and gearbox cutaway | Real photographs of an SUV and a museum cutaway; not an exploded 3D model |
| Engine | Engine/gearbox cutaway; BMW M10 engine; Flathead Ford cutaway | Genuine engine photography; these are reference examples, not LADRI-specific vehicle components |
| Gearbox | Engine/gearbox cutaway; manual transmission structure; Porsche gearbox cutaway | Authentic cutaway photography and a public-domain technical illustration |
| Repair | Brake-disc comparison; cooling fan removed during repair | Genuine automotive component photographs |
| Completed | Orange Range Rover Velar; orange Land Rover Discovery 5 | Genuine vehicle photography |

## Add another file

Download an image or GLB from its source page only after confirming the licence permits
commercial website use. Then register it:

~~~bash
npm run asset:add -- --file ~/Downloads/photo.jpg --slot arrival \
  --category vehicles/range-rover --title "Short title" --alt "What the image shows" \
  --creator "Creator name" --source "https://source-page" --license "CC BY 4.0"
npm run asset:check -- --require-all
~~~

Slots: arrival, disassembly, engine, gearbox, repair, completed.
Separate several slots with commas. Photos are resized to 2400 px WebP. The chapter
gallery lets visitors switch between registered images.

Models must be GLB, under 15 MB, with Meshopt compression (not Draco). To prepare one:

~~~bash
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp
~~~

Verify every converted model in the browser. Optional manifest fields include rotationY,
paint (only where permitted by the licence), and explode offsets for verified node names.
Do not configure an exploded view unless the model actually contains separately named parts.

## Accuracy and limitations

- No production GLB vehicle, engine, or gearbox model has been acquired yet.
- The orange Range Rover Velar photograph is a real vehicle reference, not a photograph of
  the exact orange full-size Range Rover in the supplied reference.
- The orange Discovery 5 images depict a Discovery 5, not a Range Rover.
- The engine, gearbox, brake and cooling images are illustrative reference imagery. They do
  not establish the exact components installed in any particular customer's vehicle.
- No image is labelled as LADRI's own workshop or work.
- Pexels returned an access challenge from the asset workspace; no Pexels file was copied.
- The supplied social-media reference image was not copied because it contains another
  account's watermark.

## Licence notes

The generated ASSET-LICENSES.md records each source page, creator, licence and local path.
CC BY and CC BY-SA assets retain attribution in the on-site credits. CC BY-SA adaptations
must remain available under the same compatible licence. The repository does not imply
manufacturer endorsement or ownership of Land Rover / Range Rover trademarks.


## Acquired GLB models (Mint, CC0 1.0 Universal)

Nine standalone GLB models were downloaded from their individual Mint model pages and
registered locally. Each is a single mesh with embedded image textures, Meshopt-compressed geometry and
1024px WebP textures, not a multi-part vehicle rig. They are suitable for close-up 3D component views, but do not support true
component-by-component explosion or part motion without a separately authored assembly.

- Four-cylinder car engine — `four-cylinder-car-engine` (engine chapter)
- Engine piston and connecting rod — `engine-piston-assembly` (engine chapter)
- Radiator — `car-radiator` (engine chapter)
- Turbocharger — `car-turbocharger` (engine chapter)
- Gearbox transmission — `car-gearbox-transmission` (gearbox chapter)
- Differential gear — `car-differential-gear` (gearbox chapter)
- Front suspension with brake and coilover — `car-suspension-assembly` (disassembly chapter)
- Wheel and tyre — `car-wheel-and-tire` (disassembly chapter)
- Brake disc and caliper — `brake-disc-and-caliper` (repair chapter)

The chapter media selector lets visitors switch between each available photograph and GLB.
Reduced-motion or no-WebGL environments continue to use the locally stored photographs.
No Range Rover-specific 3D vehicle model was found in this acquisition batch. The nine optimized GLBs total approximately 3.1 MB.
