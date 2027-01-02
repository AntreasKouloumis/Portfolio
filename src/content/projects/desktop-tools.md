---
title: Desk to Pocket
tagline: Two apps that stay in sync between my PC and phone, and a news ribbon for the desktop
suite: OpusGrade
company: Personal project
role: Author
start: "2026-12"
still: /images/desktop-tools-thumb.webp
thumb: /images/desktop-tools-thumb.webp
# Gallery: every image in public/images/desktop-tools/, in name order (01, 02, ...)
downloads:
  - label: Download LaunchWick
    href: https://github.com/AntreasKouloumis/LaunchWick/releases/latest/download/LaunchWick.exe
  - label: Download RibbonFeed
    href: https://github.com/AntreasKouloumis/RibbonFeed/releases/latest/download/RibbonFeed.exe
  - label: Download SleeveAce
    href: https://github.com/AntreasKouloumis/SleeveAce/releases/latest/download/SleeveAce.exe
stack:
  - C#
  - .NET Framework 4.8
  - .NET 9
  - WinForms
  - Win32 and DWM
  - WebView2
  - Kotlin
  - Git
  - Cloudflare Wrangler
  - RSS and Atom
highlights:
  - name: "LaunchWick"
    role: "Project panel, v0.3.22"
    challenge: "Shipping a dozen projects meant a folder of bats and a File Explorer window I kept going in and out of."
    solution: "One small panel on the PC, with the same projects and buttons in an Android app. It sorts every project folder by what it is, a suite, website, game, app or web app, and gives each kind its buttons: open, run, build, install, commit, discard, publish, set site access and deploy. Open picks the right program by itself: Unity, Unreal, Android Studio or a code editor. A dot turns amber when a repo has work that is not pushed yet."
    impact: "Every project I ship goes out from it. From my phone I can commit, publish and build on the PC, and install the finished app on the phone without a cable, over an encrypted link."
  - name: "RibbonFeed"
    role: "News ribbon, v0.2.6"
    challenge: "Keeping up with the news meant leaving my work for a browser tab."
    solution: "A slim ribbon docked to the top or bottom of the screen that scrolls headlines from any RSS or Atom feed, deals the feeds out in turn so one busy feed never hides the rest, and keeps maximised windows clear of it."
    impact: "Four standard feeds plus your own, five text sizes and seven themes, in one 216 KB exe."
  - name: "SleeveAce"
    role: "Cards with QR codes, v0.1.1"
    challenge: "Showing someone my work meant digging for the right file or link while they waited."
    solution: "The same hand of up to five cards on PC and phone, each a PDF, a picture or a website. It is a small tab on Windows and a bubble on Android. A card with a web address turns over to its QR code, ready for someone to scan."
    impact: "A card changed on one device changes on the other, over an encrypted link, and both keep working without internet."
---

Three apps from OpusGrade. LaunchWick and SleeveAce each pair a Windows app in C# with an Android app in Kotlin. You pair the two with a QR code, and they stay in sync over an encrypted link. RibbonFeed stays on the desktop.

On Windows, LaunchWick and RibbonFeed run on the .NET Framework that ships with Windows, so they need nothing else installed. Each is one exe that installs itself for the current user, with a Start Menu entry and an uninstaller.

SleeveAce is one exe that runs without installing. It needs the [.NET 9 desktop runtime](https://dotnet.microsoft.com/download/dotnet/9.0) or newer, and WebView2, which is part of Windows 11.

Download the Windows apps above. Windows may warn that the apps are not signed yet: click More info, then Run anyway. The source is on GitHub: [LaunchWick](https://github.com/AntreasKouloumis/LaunchWick), [RibbonFeed](https://github.com/AntreasKouloumis/RibbonFeed) and [SleeveAce](https://github.com/AntreasKouloumis/SleeveAce).
