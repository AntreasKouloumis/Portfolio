---
title: Conversational Character
tagline: A virtual human you talk to, on an Android phone and as an Unreal MetaHuman
company: Personal project
role: Developer
start: "2026-09"
youtube: zARcK09s9cc
stack:
  - Unity
  - C#
  - Android
  - OpenAI API
  - uLipSync
  - Unreal Engine 5.8
  - MetaHuman
  - Sequencer
  - Control Rig
heroVideo: /video/conversational-character.mp4
gallery:
  - /images/conversational-character/metahuman-speaking.webp
  - /images/conversational-character/metahuman-listening.webp
  - /images/conversational-character/metahuman-mid-sentence.webp
highlights:
  - name: "Unity on Android"
    role: "Developer"
    challenge: "A spoken conversation feels broken when the character waits for the whole reply before it starts talking."
    solution: "Streamed gpt-4o-mini over SSE with tool calling and retrieval, split the reply into sentences and voiced them in parallel with OpenAI TTS, while uLipSync drives the mouth in real time."
    impact: "First audio dropped from 4.6 s to 2.9 s, running live on an Android phone."
  - name: "MetaHuman in Unreal Engine 5.8"
    role: "Developer"
    challenge: "Bring the same conversation to a photoreal face."
    solution: "Connected a MetaHuman Creator character to the same OpenAI chat, speech-to-text and text-to-speech loop, written in C++. Solved one reply offline with MetaHuman Animator and shot it in Sequencer, eyes held to camera with a baked Control Rig eye aim."
    impact: "The same conversation code drives the phone character and the MetaHuman."
---

A voice-driven virtual human: you hold to talk, it listens, thinks and answers out loud with its lips in sync.

The Unity build runs on Android. The Unreal build puts the same conversation on a MetaHuman. The Unity project is public on [GitHub](https://github.com/AntreasKouloumis/ConversationalCharacter).
