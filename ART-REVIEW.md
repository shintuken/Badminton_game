# SHUTTLE LEGENDS V2.7 — Art & animation review

## Direction
Original elemental champions retain their existing splash designs. The default is hand-illustrated anime 2.5D character sprites in the existing 3D arena. Seven purposeful poses per side: ready, two running strides, overhead preparation, contact, low retrieval, follow-through. All use fixed right-hand badminton rackets, normalized ground anchors and consistent scale. Retain classic 3D fallback and existing game rules; 2.5D is an intentional interim choice, not an articulated 3D model.

BWF Coach Education Level 1 grip fundamentals guide the ready pose (racket in front, relaxed V-grip), preparation, contact and follow-through. Illustrated fingers, movement and racket/shuttle contact are stylized rather than biomechanically simulated.

## Cinematic
A successful ultimate only starts an original portrait/skill cut-in. Game simulation, including ball trajectory time, players, AI and cooldowns, holds for 0.68 presentation seconds and resumes on the following frame. No extra rage consumption or free shot. Cut-in can be disabled in Settings. Review mode holds the same overlay for inspection.

## Review gates
- All five heroes recognizable at live camera, front and rear.
- Full racket, hand, feet and silhouette preserved across poses. No dynamically mirrored handedness.
- Ready rage outline and HUD communicate availability.
- Model fallback if individual images are unavailable.
- Node test covers BO3, scores, set reset, five heroes, shot types, stamina, cooldown, AI/training, dash and service boundaries, freeze for both sides for every hero, AI ultimate, single spend, resume, pose selection.
- Browser review: cloud environment does not expose a WebGL context. Canvas 2D fallback is available and visually inspectable. GPU-specific rendering and frame rate require device QA before final acceptance.
