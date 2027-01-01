---
title: Unity Builder Tools
tagline: A shared toolkit and a house style keeper for Unity projects
suite: OpusGrade
company: Personal project
role: Author
start: "2026-09"
still: /images/toolkit-thumb.webp
thumb: /images/toolkit-thumb.webp
stack:
  - Unity 6
  - C#
  - Unity Package Manager
  - UniTask
  - uGUI
  - Editor scripting
  - Agent Skills
highlights:
  - name: "DailyCarry"
    role: "Shared toolkit, v2.1.0"
    challenge: "I kept rewriting the same pooling, data loading, animation and logging code in every project, and the copies drifted apart."
    solution: "One git package: ScriptableObject collections and pooling, code-driven animation with no clips, a single DataProvider, world-space layout groups, Echo logging I switch per class from the phone, and a toolbar toggle that swaps the released package for a local clone."
    impact: "Cupball runs on it, pinned to a tagged release, and a fix made from inside the game becomes a release every project can take."
  - name: "MasonMark"
    role: "House style keeper, v0.3.0"
    challenge: "A studio's house style lives in people's heads, so every new project drifts a little further from it."
    solution: "An agent skill reads a project you trust and writes its folder layout, assembly rules, naming and banned patterns into one masonmark.json blueprint. The Unity package checks a project against it in an Editor window and in CI, scaffolds new projects from it and writes AGENTS.md, so coding agents follow the same rules as the team."
    impact: "Drift checks run in the Editor and in CI with a JUnit report and no AI in the loop, so the same project always gives the same findings. 20 EditMode tests. Next: a library of blueprints."
---

Two Unity packages for how a game gets built. DailyCarry collects the code I kept rewriting between projects and drops into any project as a git package. MasonMark captures a project's house style as a blueprint, so new projects start from it and drift shows up before it spreads.

Both are part of OpusGrade, with [Desk to Pocket](/projects/desktop-tools), my PC and phone apps, next to my [AI plugins for Unity](/projects/ai-plugins-for-unity). The source is public on GitHub: [DailyCarry](https://github.com/AntreasKouloumis/DailyCarry) and [MasonMark](https://github.com/AntreasKouloumis/MasonMark).
