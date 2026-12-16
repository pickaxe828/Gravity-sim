# Gravity Simulator

An interactive teaching tool that shows how bodies move under their mutual gravitational attraction.

## Language

**Body**:
A single object in the simulation, with a mass, position and velocity, that attracts and is attracted by every other body.
_Avoid_: Entity, object, planet, particle

**Scene**:
The set of bodies currently in the simulation, with their present masses, positions and velocities.
_Avoid_: World, system, state

**Preset**:
A named starting scene that can be loaded; resetting returns to the start of the last loaded preset.
_Avoid_: Template, example, level, scenario

**Real-data preset**:
A preset built from measured masses, distances and orbital periods of real bodies, so its motion matches reality apart from enlarged body sizes.
_Avoid_: Real preset, accurate preset

**Illustrative preset**:
A preset with made-up values chosen to demonstrate an idea rather than to match real bodies.
_Avoid_: Fake preset, demo, example

**Scale**:
The correspondence between simulation quantities and real-world ones (distance, time and mass) that a real-data preset carries; illustrative presets have none.
_Avoid_: Units, conversion, ratio

**Modified scene**:
A scene that no longer matches the start of the preset it was loaded from, because a body was moved or edited.
_Avoid_: Custom scene, dirty scene
