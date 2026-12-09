---
title: Sports Broadcasting
tagline: Live animated broadcasts with real commentators inside the game world
company: Beyond Sports
role: Unity Developer
start: "2024-01"
end: "2024-12"
reference:
  name: Giuseppe Anfuso
  title: Unity Team Lead at Beyond Sports
clients:
  - ESPN
  - Disney+
  - TNT Sports
stack:
  - Unity
  - C#
  - Sony partner tracking data
  - Custom data-merging engine
  - Oculus XR Plugin
  - Mock HMD
youtube: 50gmWlZLqVE
heroVideo: /video/sports-broadcasting.mp4
gallery:
  - /images/sports-broadcasting/commentator-in-vr.webp
  - /images/sports-broadcasting/broadcast-control-room.webp
  - /images/sports-broadcasting/simpsons-presenters.webp
  - /images/sports-broadcasting/big-city-greens-players.webp
  - /images/sports-broadcasting/commentator-on-set.webp
  - /images/sports-broadcasting/simpsons-skatepark.webp
  - /images/sports-broadcasting/goal-replay.webp
  - /images/sports-broadcasting/multiversus-nhl.webp
  - /images/sports-broadcasting/commentary-booth.webp
highlights:
  - name: "Commentator avatars"
    role: "Owner across all three broadcasts"
    challenge: "Operators fire actions by hand mid-broadcast, and every machine has to follow instantly."
    solution: "I built the operator input layer, where sender and receiver share a dictionary of input events so only an ID crosses the wire, and every message stays tiny."
    impact: "Real commentators walk beside the players and react live, the headline feature of all three broadcasts."
  - name: "Player and ball selection"
    role: "Owner across all three broadcasts"
    challenge: "The game world is rebuilt live from tracking data, and viewers still need to follow the play with no second take."
    solution: "Built player and ball selection, matching the ball to a player on first contact, and camera transitions that steer the eye to the play across two sports and three IPs."
    impact: "Aired in 145+ countries on ESPN, Disney+ and TNT."
---

Beyond Sports turns live player and ball tracking into animated 3D worlds using Disney and Warner Bros IP. In a 14-developer Unity team I worked on The Simpsons Funday Football (ESPN and Disney+), the second NHL Big City Greens Classic and MultiVersus NHL Face-Off (TNT Sports), and mentored 3 developers, 2 of them interns.
