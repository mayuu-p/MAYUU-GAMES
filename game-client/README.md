# MAYUU BATTLE — Solo Survival Prototype

Godot 4 project for Android-first solo survival prototyping.

## Current scope
- Lightweight Compatibility renderer
- Third-person capsule player and follow camera
- Keyboard/mouse controls for desktop testing
- Basic touch movement/look input
- On-screen FIRE and RELOAD buttons
- 30-round magazine with reserve ammunition and reload delay
- Six simple AI enemies that approach and attack at close range
- Player health, enemy health, kill counter and survival timer
- Restart control
- Low-poly training arena with cover

## Run locally
1. Install Godot 4.x standard edition.
2. Open this folder's `project.godot`.
3. Run the main scene (F6/F5).

For the Lenovo 4 GB RAM laptop, close heavy applications and use the Compatibility renderer. This prototype uses placeholder shapes, not realistic final assets.

## Android export
Install Godot export templates, Android SDK and a compatible JDK. Configure their paths in Godot Editor Settings > Export > Android, add an Android preset, export a debug APK, and test on the Samsung Galaxy Tab A9+.

No APK has been built or device-tested yet.

## Not included yet
Online multiplayer, backend/API, Neon database, authentication, pathfinding, loot, shrinking safe zone, animations, audio, finished character/weapon models, anti-cheat or production matchmaking.

This is a gameplay prototype, not a finished battle royale.
