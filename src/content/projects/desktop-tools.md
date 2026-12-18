---
title: Desktop Tools
tagline: Two always-on-top Windows apps, one to ship my projects and one to keep up with the news
company: Personal project
role: Author
start: "2026-12"
still: /images/desktop-tools-thumb.webp
thumb: /images/desktop-tools-thumb.webp
gallery:
  - /images/desktop-tools/both-at-work.webp
  - /images/desktop-tools/commit-menu.webp
  - /images/desktop-tools/commit-dialog.webp
  - /images/desktop-tools/launchwick-settings.webp
  - /images/desktop-tools/ribbonfeed-settings.webp
downloads:
  - label: Download LaunchWick
    href: https://github.com/AntreasKouloumis/LaunchWick/releases/latest/download/LaunchWick.exe
  - label: Download RibbonFeed
    href: https://github.com/AntreasKouloumis/RibbonFeed/releases/latest/download/RibbonFeed.exe
stack:
  - C#
  - .NET Framework 4.8
  - WinForms
  - Win32 and DWM
  - Git
  - Cloudflare Wrangler
  - RSS and Atom
highlights:
  - name: "LaunchWick"
    role: "Project panel, v0.3.1"
    challenge: "Shipping a dozen projects meant a folder of bats and a File Explorer window I kept going in and out of."
    solution: "One small panel that sorts every project folder by what it is, a suite, website, game, app or web app, and gives each kind its buttons: open in Unity or Unreal, commit, discard, publish, set site access and deploy. A dot turns amber when a repo has work that is not pushed yet."
    impact: "Every project I ship goes out from it, and it installs itself for anyone, with no admin rights needed."
  - name: "RibbonFeed"
    role: "News ribbon, v0.2.0"
    challenge: "Keeping up with the news meant leaving my work for a browser tab."
    solution: "A slim ribbon docked to the top or bottom of the screen that scrolls headlines from any RSS or Atom feed, deals the feeds out in turn so one busy feed never hides the rest, and keeps maximised windows clear of it."
    impact: "Four standard feeds plus your own, five text sizes and seven themes, in one 90 KB exe."
---

Two Windows apps from OpusGrade, written in plain C# on the .NET Framework that ships with Windows, so they need nothing else installed. Each is one exe that installs itself for the current user, with a Start Menu entry and an uninstaller.

Download them above. Windows may warn that the apps are not signed yet: click More info, then Run anyway. The source is on GitHub: [LaunchWick](https://github.com/AntreasKouloumis/LaunchWick) and [RibbonFeed](https://github.com/AntreasKouloumis/RibbonFeed).
