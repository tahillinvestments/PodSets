# Studio 05 Character Models (`.glb`)

Drop rigged `.glb` character assets here to automatically upgrade the studio avatars from procedural fallback rigs to full stylized semi-real low-poly 3D meshes:

- `hv.glb` → **HV** (`troy`)
- `ac.glb` → **AC** (`ac`)

When `hv.glb` or `ac.glb` is present at `/models/<id>.glb`, `character.js` loads it with `GLTFLoader` + `DRACOLoader`, normalizes scale to `~1.74m` grounded at `y = 0`, and auto-maps standard **Mixamo**, **Blender/Rigify**, or custom `rigMap` bone names. If a `.glb` file is not present yet, the studio falls back cleanly to the procedural rig.

## Recommended Export Specs (for Image 2 Quality + 60–120 FPS)
- **Format**: Binary `.glb` (glTF 2.0), **Draco** mesh compression enabled.
- **Triangle Budget**: `8,000 – 15,000` triangles total (`≤ 15,000` recommended).
- **Textures**: `1024×1024` max PBR atlas (BaseColor, Normal, Roughness, AO). Keep skin smooth-shaded and outfit/cloth faceted or normal-mapped.
- **Orientation & Scale**: Facing `+Z`, feet resting on `y = 0`, standing height `~1.70m – 1.80m` (auto-normalized on load).
- **Skeleton**: Standard Mixamo (`mixamorigHips`, `mixamorigSpine`, `mixamorigSpine2`, `mixamorigNeck`, `mixamorigHead`, `mixamorigLeftArm`, `mixamorigLeftForeArm`, `mixamorigLeftHand`, `mixamorigRightArm`, `mixamorigRightForeArm`, `mixamorigRightHand`, `mixamorigLeftUpLeg`, `mixamorigLeftLeg`, `mixamorigLeftFoot`, `mixamorigRightUpLeg`, `mixamorigRightLeg`, `mixamorigRightFoot`) or custom `rigMap`.
