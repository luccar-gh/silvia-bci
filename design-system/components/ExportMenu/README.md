# ExportMenu

A menu that opens under a HeaderButton (or a small Button in a card): `surface` panel, `raised` border, `radius-xl`, the one shadow (`shadow-menu`), 380px wide.

- Each item: a title (15px medium `bone`), the format on the right in mono `pulse`, one line on what's inside (14px `muted`). An item not built yet is disabled at 60% with “Coming later.” first.
- A footer line says what to know about every file (“Simulated data: …”).
- Closes on a click outside or Escape. After a download the button reads “Downloaded CSV” with a check for 2.5 s.

Hand-written from `components/prototype/Export.tsx`.
