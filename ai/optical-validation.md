# LabTools Studio · Optical validation

Check the assembled model against the supplied beam paths in every operating mode. Keep the original geometry available as a comparison overlay. Preserve steering pairs, adjustable spacing, return paths and alignment branches.

## Reconstruct the intended paths

1. Record each beam's ID, function, active modes, source, ordered waypoints, destination, wavelength, polarization and power when known. Treat color and dashed lines as display cues. Flag conflicting notes, repeated defaults and missing values.
2. Assign each waypoint to a physical port or interaction surface where the evidence supports it. A crossing in the plan can represent beams at different heights. Preserve vertical folds and repeated visits to a component.
3. Make a mode table listing active sources, inserted and parked parts, sample position, detector ports and beam terminations. A view showing all paths may combine mutually exclusive states.

## Trace each mode

- Start at the physical source aperture. At every interaction, compare the incoming ray, hit point and predicted outgoing direction with the intended path. For a planar mirror use `r = d − 2(d · n)n`, with incident direction `d` and unit surface normal `n`. Check that the ray actually hits the coated face within its clear aperture.
- Follow transmitted beams through the correct surfaces. Account for refraction and offsets in tilted plates. Verify the port assignments of splitters, filters and combiners for each wavelength, angle of incidence and polarization. Track waveplate orientation and pass count on return paths.
- Check beam size at the first and last station as well as intermediate optics. Include projected footprints, retaining rings, housings, parked parts, divergence and alignment allowance. If only a centerline is known, report the available aperture and leave full-beam clearance unverified.
- Check focus from documented lens reference planes, objective working distance, sample thickness, overlap and remaining focus travel. Identify any first-order assumptions.
- At a delay line, verify both ends of travel, intermediate positions, leg separation, return alignment and usable aperture. Derive optical path change from all traversals of the moving gap.
- At the receiver, verify the intended active area, signal and reference assignments, filter placement and unwanted light paths. Record missing inputs for checks of optical load, spectral response, pulse handling and modulation bandwidth.

## Report what was tested

Reopen the saved scene. Regenerate static beam guides after geometry changes. For each mode, record the largest deviation from the source, smallest clearance, limiting component and assumptions. Mark each check **pass**, **fail**, **unverified** or **not applicable**. Include an annotated view for unresolved paths.

Flag unaccounted reflections, rejected beams, missing stops and transitions that could expose a beam. Leave unresolved hazards for qualified review. A Blender model alone cannot establish laser safety or measured optical performance.
