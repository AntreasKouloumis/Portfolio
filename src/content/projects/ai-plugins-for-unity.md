---
title: AI Plugins for Unity
tagline: Seven AI tools for Unity that audit a game or remix it into a new genre
suite: LudoGrade
company: Personal project
role: Author
start: "2026-12"
still: /images/ai-plugins-thumb.webp
thumb: /images/ai-plugins-thumb.webp
stack:
  - Unity 6
  - C#
  - Agent Skills
  - MCP
  - Unity Profiler
  - Editor tooling
  - XR Interaction Toolkit
highlights:
  - name: "HitchHunt"
    role: "Hunt every hitch."
    challenge: "A frame spike is easy to see in the Profiler and slow to trace back to code."
    solution: "An Editor tool reads saved Profiler captures, finds the frames over budget and ranks the markers and GC allocations behind each spike."
    impact: "Found 24 of 24 planted spikes, backed by 58 tests. Next: worst-frame times before and after the fixes on one of my own games."
  - name: "JuicePack"
    role: "Pack a punch."
    challenge: "Feedback that is missing or overdone is hard to judge in your own game."
    solution: "Reviews every player action against the feedback layers from Jonasson and Purho, Nijman and Swink, then fixes them with the tween library the project already uses."
    impact: "Planned: a blind A/B playtest of a flat build against the audited one."
  - name: "WaterCrack"
    role: "Design that holds water."
    challenge: "Players optimise the fun out of a game when the numbers reward the wrong behaviour."
    solution: "Maps the loops as skill atoms, builds an incentive table from the tuning data and flags dominant strategies, each tied to a documented case."
    impact: "Found 3 of 3 planted design flaws in a blind test, with no false alarms."
  - name: "Rogueliter"
    role: "Any game, one more run."
    challenge: "A simple game runs dry once you have seen every board."
    solution: "Maps the core action to a scoring event and builds a run around it: base score times multiplier, rising targets, a shop of stacking modifiers and boss rules. A Unity package supplies the scoring pipeline and seeded runs."
    impact: "Planned: roguelite Minesweeper built from the tool's output, playtested for runs per session, and 1,000 simulated runs to catch dominant builds."
  - name: "Incrementalist"
    role: "Number go up."
    challenge: "A huge chore is only fun when the tools keep getting bigger at the right pace."
    solution: "Designs the ladder from by hand to bulk actions to full automation, with costs and unlocks tuned on Anthony Pecorella's idle game math. The package processes thousands of work units per frame and handles offline progress."
    impact: "Planned: one chore game built end to end, with a full playthrough timed against the plan."
  - name: "Vivarist"
    role: "Seal it. Watch it live."
    challenge: "A game that plays itself only holds viewers when the stakes are readable and upsets happen."
    solution: "Designs a sealed world around a theme, checks it for watchability and adds optional betting with fake currency only. A headless runner fast-forwards thousands of seeded runs to set the odds."
    impact: "Planned: 10,000 simulated runs per theme, a watch-time test with 8 to 10 people and one live stream with chat betting."
  - name: "SteadyHead"
    role: "Move the player, not their lunch."
    challenge: "XR comfort problems often only show up once you are in the headset."
    solution: "An Editor window checks a scene against Meta's Horizon OS guidelines: UI distance, target sizes, locomotion and comfort options."
    impact: "Planned: audits of open-source XR samples and a before and after Quest capture."
---

Seven AI tools for Unity games, released together as LudoGrade. Four audit a project for frame spikes, game feel, design incentives and XR comfort, and report every finding with its evidence, source and fix. Three remix a simple game into a roguelite, an incremental or a zero-player game.

Each tool is an agent skill in the open Agent Skills format, so it runs in Claude Code, Codex, Cursor and GitHub Copilot. Each comes with a Unity package that works without an agent.

In development. HitchHunt ships first, early 2027. The repos are on [GitHub](https://github.com/AntreasKouloumis/LudoGrade).
