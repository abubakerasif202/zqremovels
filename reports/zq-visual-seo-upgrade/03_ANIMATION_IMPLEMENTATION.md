# Motion
Added: a five-step journey under "Five steps to move day." A small inline SVG truck crosses the track once when the section is fully in view, with a "Replay the truck animation" button. It animates `transform` only.

- Reduced motion: no animation and no button; the truck rests at the delivery end.
- Without JavaScript: the truck is static and the button is hidden.
- It is decorative (`aria-hidden`) and implies no live tracking.

Already on `main`: scroll reveals, the road truck and the one-off / scroll-driven ticker. The ticker has no pause control (an earlier version of this file said it did).
