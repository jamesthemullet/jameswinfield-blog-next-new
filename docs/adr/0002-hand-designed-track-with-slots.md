# The Railway's track is hand-designed, with fixed Slots for Stops

Each Line's route is drawn by hand with a fixed set of Slots; content fills the next free Slot in
its Zone, and content beyond a Line's Slots is simply not on the Railway (it stays reachable through
the site's ordinary pages). We chose this over generating the layout from data because generated
layouts read as diagrams, not model railways, and because content changes often while Lines change
rarely, so the common case (new project, newly Featured post) needs no layout work.

## Consequences

Adding a Line means designing a new route by hand, not just adding a config entry for its content
source. A Line that runs out of Slots silently stops showing new content until more Slots are drawn,
so the build should warn when a Line is full.
