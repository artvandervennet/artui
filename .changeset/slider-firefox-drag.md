---
'@artui/registry': patch
---

Slider: in Firefox a thumb dragged into the other one stopped just past it. Firefox ends its own drag when a script sets the dragged input's value, which the hand-over does. From the first hand-over to the release the pointer now moves the thumb, so a range can be dragged through itself in Firefox as in Chrome and Safari.
