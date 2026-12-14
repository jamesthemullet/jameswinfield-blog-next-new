# Train movement follows a Timetable worked out in advance

Trains share track on the Loop and pass through Junctions and Signals, so they must never meet. We
compute a Timetable ahead of time (which Train holds each stretch of track when, and what each
Signal shows) in a standalone, unit-tested module, and both the 2D map and the 3D layer only play it
back. We rejected live collision detection, where each Train reacts to the others frame by frame,
because it is hard to test, can deadlock or jam, and would behave differently in 2D and 3D.

## Consequences

Movement is deterministic: the same time gives the same scene, which makes it testable and lets a
paused or resumed Railway pick up exactly where it was. Adding a Line or Train means recomputing the
Timetable, and a Timetable that cannot be made collision-free must fail its tests rather than ship.
