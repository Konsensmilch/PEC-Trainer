<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: MIT
-->

@AGENTS.md

## Nur für Claude Code

- Regeln zu einzelnen Dateien laden sich beim Bearbeiten aus `.claude/rules/`, Abläufe liegen in `.claude/skills/`. Passt ein Ablauf zur Aufgabe, benutze ihn.
- Größere Änderungen im Planungsmodus beginnen. Der Plan nennt Dateien, Risiken für alte Fälle und die Tests, die am Ende laufen.
- `git push` und das Bearbeiten erzeugter Dateien sind in `.claude/settings.json` gesperrt. Das ist Absicht, also nicht auf anderem Weg versuchen.
- Wiederkehrendes gehört ins Repository, nicht in das eigene Gedächtnis: Gründe in `docs/Entscheidungen.md`, Abläufe als Skill, Regeln in `AGENTS.md`. Alles dort kurz halten.
