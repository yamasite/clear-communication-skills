# Verification

Verify the explanation as a behavior, not only as source code.

## Technical Checks

Run the repository's formatter, lint, typecheck, unit tests, and production build when available.

In a real browser:

1. load the initial route and wait for the declared ready state;
2. fail on uncaught page errors and unexpected console errors;
3. verify the canvas has non-background pixel variation;
4. exercise orbit or constrained camera movement;
5. exercise every semantic control and confirm visible state change;
6. pause and resume animation when present;
7. reset and confirm the initial camera, model, and controls return;
8. resize across desktop and mobile viewports;
9. check labels, controls, overlays, loading, empty, and error states;
10. enable reduced motion and verify the alternative behavior;
11. navigate away or unmount and check for continued animation or duplicated listeners.

Capture screenshots at representative desktop and mobile sizes. Inspect them visually; snapshot completion alone is insufficient.

## Explanatory Checks

Trace every visible claim to the claim ledger. Confirm that:

- object identity remains consistent;
- scale mode is visible;
- colors and motion have declared meanings;
- illustrative geometry is labeled as illustrative;
- controls stay within valid model ranges;
- camera perspective does not create a false quantitative comparison.

Run the understanding check declared in the scene spec. Record:

- prompt;
- expected observable response;
- actual result;
- whether failure indicates a scene defect, unclear instruction, or unresolved learner uncertainty.

Do not convert a self-reported feeling into evidence of understanding.

## Completion Record

Report:

- commands run and outcomes;
- tested routes and viewport sizes;
- interactions exercised;
- screenshot locations when created;
- accessibility checks;
- understanding-check result;
- known limitations and untested conditions.
