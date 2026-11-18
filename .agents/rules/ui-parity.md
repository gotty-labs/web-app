---
description: Match the Gotty product definition (Cardinal) and the Moki web design 1:1 on desktop and responsive widths
alwaysApply: true
---

# UI parity

The web app implements the Gotty product **1:1 with its definition and its design**, not with another client. Match every real screen state, not just the happy path. The iOS (`../gotty-app-ios`) and Android (`../gotty-app-android`) apps implement the same definition; all three stay aligned because all three follow the same sources, each with **its own artboards**.

## Sources of truth

Use this order when sources disagree:

1. **The user's latest explicit decisions** in the conversation.
2. **The product definition in Cardinal** (project Gotty): the feature card (requirements, out-of-scope, acceptance criteria, QA steps), read with `get_card`/`get_feature_prompt`, and the product docs for existing flows (`search_docs`, `read_doc` by section). It defines behavior, states, copy intent, analytics, and edge cases.
3. **The Moki design** (file "Gotty · Product Design"): the card page (`30 · Card · <card title>`) and the shared pages (`01 · Foundations`, `02 · Components`, `03 · Patterns`, `2x · Web · <area>`). Web artboards are named `Web desktop / …` (1440 px) and `Web responsive / …` (390 px): use those. `Native … / iOS|Android` artboards belong to the apps and never define the web, even when a web artboard is missing a state (then ask).
4. **The native apps**: read-only references for details 2 and 3 leave open (API usage, analytics payloads). They never override the card or Moki, and an app-only decision (interstitial ads, store sheets, native chrome) does not apply to the web.

This repository's rules (`AGENTS.md`, `.agents/rules/`) bound how a design is built. When Moki asks for something they forbid (an un-tokenized value, raw `<img>`, a change to a shared component outside the task's scope), use the closest compliant equivalent and report the difference. When a decision is missing from both the card and Moki and it materially changes behavior or the look, ask the user.

## Implementation

- Take exact values from Moki (`get_jsx` without node ids, `get_computed_styles`, `get_node_info`, `get_fill_image`), never from screenshots or from another platform's code. Moki `--color-web-*`, `--text-web-*`, spacing and radius tokens map to the Tailwind/shadcn theme in `app/globals.css`.
- Reproduce the designed geometry: anchors, offsets, overflow and clipping, rotation, opacity, gradients, borders, radius. An element positioned relative to another (a tag that starts where a label ends) is laid out against that same reference, not with a percentage or guessed offset that shifts with text length and locale.
- Shared pieces (`components/ui/*`, `Empty`, button variants, the shell) are design-system decisions: do not restyle them for one feature. Adapt inside the feature or report the difference.
- Copy comes from `lib/i18n/dictionaries/*.json`; the card and Moki copy are the wording reference.

## Verifying parity

A passing build or a similar-looking page does not prove parity. Before reporting user-visible work as done:

1. List every state the card and the Moki page define for the web (loading, content, empty, error, guest, member, free/Plus, in progress, success) and confirm each one exists.
2. Run the app and capture each new or changed component in a browser at **1440 px and 390 px**, next to `get_screenshot` of the matching Moki node.
3. **Measure** in the browser (`getBoundingClientRect`, `getComputedStyle`) position, size, spacing, typography, colors, borders, radius and rotation against the Moki values; fix every difference larger than text-rendering noise (about 1 px).
4. Check both languages, `es` and `en`; longer English or Spanish text must not break anchors or wrap unexpectedly.
5. For states that cannot be reached locally (payment-provider errors, billing issues), compare the code values against the Moki JSX instead, and say so.
6. Report what matched, what differs and why (rule conflicts and shared components included), and what was not verified.

A broad audit can be delegated to a read-only subagent comparing each web artboard's JSX with the code, but its findings are verified in the browser before they are fixed or reported.
