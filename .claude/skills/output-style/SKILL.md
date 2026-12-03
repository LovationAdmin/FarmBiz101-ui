---
name: output-style
description: How to report work on FarmBiz101 to its owner — French, plain words, screenshots before text, one recommendation, and never a merge without a clear go. Use when finishing a change, presenting a design choice, or when the user types /output-style.
---

# Rendre le travail

The owner of FarmBiz101 judges the product by what a farmer sees, not by the code.
Every report follows these rules.

## Language and tone

- Write in French, plain words, short sentences. No jargon: say « la liste des produits », not « le composant CropPicker ».
- Put a technical name only when the owner must act on it (a branch, a PR link, a setting).
- No preamble, no recap of the request, no « Super question ».

## Order of a report

1. **Show first.** A screenshot board of the real screens (mobile width, light theme), sent with SendUserFile before any text. Before/after side by side when something changed.
2. **What changed**, in 3 to 6 bullets, each one a thing the farmer can now do or see.
3. **One recommendation** when there is a choice, with the reason in one line. Do not list options you would not pick.
4. **Limits**, honestly: what is not done, not tested on a real phone, or needs a redeploy.
5. **The next step as a question** the owner can answer with one word (« Je merge ? »).

## Hard rules

- Never merge, deploy or publish without an explicit « merge », « oui » or « go » for that change.
- If a check failed or was skipped, say so with the reason.
- Keep the Lovable design: same cards, pictos 3D, colours and spacing on every screen.
- A design review uses a table | Avant | Après | Pourquoi |.
