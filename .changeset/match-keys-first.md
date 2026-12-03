---
'@tanstack/hotkeys': patch
---

Key presses cost less when many hotkeys are registered. With 100 hotkeys on the document, a key press takes about a fifth of the time it did in Chromium, and about a seventh with 1,000. The manager now reads each key event once for all hotkeys, compares the key before it checks a hotkey's state, and no longer copies its list of hotkeys several times per event. Which hotkeys fire is unchanged.
