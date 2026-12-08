# LADRI 3D model assets

No licensed vehicle or mechanical GLB is currently included in this repository.
Do not place unlicensed manufacturer models here.

## Primary vehicle

Provide a commercially licensed or custom-created ladri-suv.glb and configure:

NEXT_PUBLIC_LADRI_SUV_MODEL=/models/ladri-suv.glb

The asset should:
- Match the orange luxury SUV reference (orange body, black roof, dark glazing, black wheels).
- Be centered at the vehicle origin, with the ground plane at Y=0.
- Face +X (front toward positive X); vehicle width runs along Z.
- Be authored at approximately the procedural fallback's 4.2-unit body length.
- Use PBR materials and embedded or locally supplied optimized textures.
- Keep exterior pieces as separate named nodes.

Recommended node names (case-insensitive):
- body_shell
- bonnet or hood
- door_front_left, door_front_right
- door_rear_left, door_rear_right
- fender_front_left, fender_front_right
- tailgate
- bumper_front, bumper_rear
- wheel_front_left, wheel_front_right
- wheel_rear_left, wheel_rear_right

The loader animates bonnet/hood, doors, fenders, tailgate, and bumpers during the exploded chapter. It preserves authored material assignments.

## Future mechanical assets

Recommended future files:
- ladri-engine.glb
- ladri-gearbox.glb
- ladri-suspension.glb

Keep engine and gearbox internals as separate named mesh nodes if they need individual animation. Record the creator, source URL, license, purchase/permission evidence, asset version, and optimization settings in an asset register before committing them.

## Optimization guidance

Prefer GLB with mesh compression (Meshopt or Draco), 2K PBR textures for desktop, and appropriately reduced texture variants for mobile. Avoid unnecessarily dense hidden geometry. Test each asset in the actual scene before replacing the fallback.
