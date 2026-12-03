# Scene Grammar

Choose a scene pattern from the relationship the learner must understand. Do not choose from visual style.

## Spatial Structure

Use when shape, adjacency, containment, orientation, or viewpoint is the concept.

Examples: anatomy, molecular geometry, mechanical assemblies, architecture, terrain.

Encoding:

- objects represent physical or spatial entities;
- position, scale, rotation, section cuts, and exploded views carry meaning;
- orbit or constrained camera controls expose hidden structure;
- labels remain screen-readable and avoid occluding the subject.

Understanding check: identify a part from a new viewpoint, reconstruct an assembly, or predict what a section cut reveals.

## Process and Causality

Use when state changes or influence travels through a system.

Examples: engine cycles, network propagation, ecological feedback, manufacturing.

Encoding:

- time is controlled by a scrubber, stepper, or play/pause control;
- paths and transitions show direction;
- state changes use motion and limited semantic color;
- simultaneous events remain synchronized.

Understanding check: predict the next state, explain a dependency, or change one input and forecast the result.

Prefer a 2D sequence diagram when depth does not distinguish paths, layers, or simultaneous processes.

## Scale and Proportion

Use when orders of magnitude or relative size are the central difficulty.

Examples: cells to organs, planets, geological time, data-center capacity.

Encoding:

- declare whether scale is literal, normalized, logarithmic, or illustrative;
- keep a visible reference object or ruler;
- never mix incompatible scales without a labeled transition;
- prevent perspective from masquerading as quantitative comparison.

Understanding check: rank sizes, estimate a ratio, or place an object on the correct scale band.

## System Behavior

Use when interacting components produce an emergent outcome.

Examples: orbital mechanics, queues, epidemics, supply networks, control systems.

Encoding:

- controls represent model parameters, not arbitrary animation settings;
- show inputs, state, and outputs separately;
- distinguish measured data from simulation;
- expose assumptions and valid ranges beside controls.

Understanding check: make a prediction before changing a parameter, then compare prediction and result.

## Abstract State Space

Use when proximity, path, basin, dimension, or transformation clarifies a nonphysical concept.

Examples: optimization landscapes, vector spaces, decision boundaries, search.

Encoding:

- disclose that geometry is a model or projection;
- label axes and transformations;
- do not imply metric precision when layout is illustrative;
- provide a 2D projection or structured textual equivalent.

Understanding check: classify a new point, trace a transition, or explain what distance means in the model.

## Representation Decision

Choose:

- `3d` when depth or viewpoint carries indispensable information;
- `hybrid` when 3D provides context but 2D labels, plots, or timelines provide precision;
- `2d` when relationships are categorical, linear, tabular, or easier to compare without camera navigation.

Record the rejected option and the concrete reason. "More engaging" is not sufficient evidence for 3D.
