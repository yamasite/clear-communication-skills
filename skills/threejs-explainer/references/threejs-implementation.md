# Three.js Implementation

## Repository Fit

Inspect the target repository before choosing files or dependencies. Reuse its package manager, build tool, component model, lint rules, and installed Three.js version. Keep imports from `three` and `three/addons` compatible with the same installed distribution.

For a new standalone project, choose the smallest maintained web setup that supports ES modules and automated browser checks. Do not hardcode a package version in the Skill; resolve a current compatible version during implementation and record it in the project lockfile.

## Scene Architecture

Separate:

- semantic scene data;
- Three.js object construction;
- animation and state transitions;
- input handling;
- labels and explanatory UI;
- rendering lifecycle and cleanup.

Maintain an explicit mapping from every `scene-spec.json` object id to its rendered object. Store factual metadata separately from mesh material and geometry settings.

## Camera and Navigation

- Frame the initial subject deterministically.
- Constrain orbit, pan, and zoom to the learning task.
- Preserve a reset view.
- Avoid automatic camera motion unless it explains a transition.
- Keep near/far planes tight enough for useful depth precision.
- On mobile, prevent gestures from trapping page navigation unless the scene is the primary interaction.

## Geometry and Labels

- Use real geometry when shape matters; use simple primitives when relationships matter.
- Declare normalized, exaggerated, or schematic dimensions.
- Prefer HTML overlays for prose and controls. Use 3D text only when its location in the world is meaningful.
- Resolve label overlap at expected viewports. Hide lower-priority labels deliberately rather than allowing collisions.
- Use arrows, traces, grids, or section planes only when defined in the scene spec.

## Color, Light, and Motion

- Use a restrained neutral palette plus one focus color by default.
- Add semantic colors only when their meaning is labeled.
- Use lighting that reveals form without changing the apparent data encoding.
- Keep animation deterministic and time-based.
- Stop animation when paused, hidden, unmounted, or outside the viewport when the framework supports it.
- Respect `prefers-reduced-motion`; replace continuous motion with stepping or static states.

## Performance and Lifecycle

- Cap device pixel ratio according to measured need.
- Reuse geometries and materials; use instancing for repeated objects.
- Load only assets needed for the current stage.
- Show a real loading state and a recoverable error state.
- Dispose geometries, materials, textures, controls, observers, and animation frames on teardown.
- Resize from the actual container, not only `window.innerWidth`.

## Accessibility

- Give the canvas an accessible name.
- Keep controls keyboard-operable with visible focus.
- Do not rely on color, depth, or motion alone.
- Provide a structured non-canvas explanation of the same essential relationships.
- Announce state changes that are necessary to follow the explanation.
- Keep controls and labels readable at narrow widths and browser zoom.
