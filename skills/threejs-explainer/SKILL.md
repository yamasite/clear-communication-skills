---
name: threejs-explainer
description: Build evidence-grounded interactive Three.js explanations. Use when the user asks to visualize, teach, or explore a concept in 3D. Do not use when static text or 2D is clearer.
---

# Three.js Explainer

Turn a learning question into an inspectable interactive explanation. Optimize for comprehension, not spectacle.

## Operating Contract

- Treat user-provided material and cited sources as evidence. Separate evidence, inference, and design choice.
- Never invent measurements, causal links, labels, or source claims to make a scene feel complete.
- Use Three.js only when position, scale, motion, occlusion, topology, or viewpoint carries meaning.
- Prefer a 2D or hybrid explanation when 3D adds navigation cost without explanatory value. State that decision plainly.
- Keep the human in control of factual disputes, value judgments, and meaning-changing simplifications.
- Do not claim that the learner understood something without an observable check.

## Workflow

### 1. Frame the Learning Problem

Record:

- the learner and assumed prior knowledge;
- one learning goal phrased as an observable capability;
- the likely misconception or difficult relationship;
- available evidence and unresolved factual gaps;
- device, accessibility, and delivery constraints.

Ask one focused question only when a missing answer could materially change the explanation. Otherwise proceed with explicit assumptions.

### 2. Pass the Representation Gate

Classify the explanatory relationship using [scene grammar](references/scene-grammar.md):

- spatial structure;
- process and causality;
- scale and proportion;
- system behavior;
- abstract state space.

Choose `3d`, `2d`, or `hybrid`. For `3d`, name the exact spatial affordance that improves understanding. Reject decorative depth, forced perspective, and camera motion that does not encode information.

### 3. Build an Evidence-Grounded Concept Brief

Before implementation, produce a compact brief containing:

1. learning goal;
2. key concepts and relations;
3. claim-to-evidence ledger;
4. chosen visual encoding and rejected alternatives;
5. interaction hypothesis;
6. one prediction, comparison, reconstruction, or transfer check.

Follow [evidence and learning rules](references/evidence-and-learning.md). If sources conflict, preserve the conflict and request human judgment rather than silently merging claims.

### 4. Create and Validate the Scene Spec

Copy [the scene specification template](assets/scene-spec.template.json), replace every placeholder, and keep it beside the implementation as `scene-spec.json`.

Run:

```bash
node <skill-dir>/scripts/validate-scene-spec.mjs <path-to-scene-spec.json>
```

Do not start scene implementation until validation passes. The validator checks structural completeness and traceability; it does not establish factual truth.

Request approval before implementation only when the spec contains a meaning-changing simplification, unresolved source conflict, safety-sensitive claim, or costly external action. For ordinary reversible local work, proceed and list assumptions.

### 5. Implement the Explanation

Follow [Three.js implementation rules](references/threejs-implementation.md).

- Respect the target repository's framework, package manager, Three.js version, and component conventions.
- Use Three.js or its official addons for scene, camera, controls, loading, and rendering. Do not hand-roll an engine.
- Make the explanatory scene the primary, full-bleed experience rather than a preview inside a decorative card.
- Map every object, color, animation, and interaction to a declared concept or relation in `scene-spec.json`.
- Use progressive disclosure. Present the base model first, then allow comparison, decomposition, or time progression.
- Provide reset, pause when animation exists, deterministic initial state, and labels for unfamiliar controls.
- Keep explanatory UI quiet and task-focused. Use icons for familiar commands and text for semantic choices.
- Provide a non-canvas equivalent for the core explanation, such as a concise text model, ordered relationships, or data table.

### 6. Verify Behavior and Understanding

Apply [verification rules](references/verification.md).

At minimum:

- run the repository's existing checks;
- open the experience in a real browser;
- inspect desktop and mobile screenshots;
- verify that the canvas contains non-background pixels;
- exercise every control and the reset path;
- check resize behavior, loading, console errors, and reduced motion;
- confirm that labels and controls do not overlap;
- execute the declared understanding check.

Do not treat a rendered canvas as proof that the explanation works. Record observed results and remaining uncertainty.

## Deliverables

Return:

- the runnable implementation;
- `scene-spec.json`;
- source links or an evidence ledger;
- verification results, including viewport sizes and tested interactions;
- assumptions, unresolved questions, and known limits.

If the result is a standalone web experience, start its local server and provide the URL. If plain HTML is sufficient, provide the file path instead.

## Stop Conditions

Stop and ask for human direction when:

- authoritative sources materially disagree;
- the requested simplification would make a true claim misleading;
- a safety-sensitive simulation could be mistaken for operational guidance;
- the user requests realism that available evidence cannot support.
