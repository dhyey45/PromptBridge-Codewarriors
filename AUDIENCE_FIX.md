# Audience and stale prompt fix

The built-in example no longer sets a fixed first-year audience. An empty Audience field asks the downstream model to infer the output audience from the current source/task, or ask if unclear. A manually entered audience remains an explicit override. The old built-in sample default is cleared on restoring a workspace with the matching sample filename and value; this may also clear an identical manually entered value, so re-enter it if needed.

After changing source/topic/task, re-run Analyze Request & Build Brief. Copy, download, print, AI refine and generate are blocked while the analyzed input is stale. Review the new brief and any explicit audience before using the prompt. Local analysis is rule-based; it is not a general semantic AI model. Optional AI features require a configured provider and key. No guarantee of correct interpretation for every possible example.

Checks: Python unittest suite (46 passed), node tests/test_ui.cjs (including audience regression and JS syntax). No live provider, browser end-to-end or Docker test performed for this change.
