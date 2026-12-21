# LabTools Studio · Mounting and mechanical fit

Preserve the approved layout. Solve for the hardware that supports each optic at its intended position. If a fit would move an optic, change a specified part or require machining, show the proposal separately and wait for approval before applying it.

## Register the table

1. Keep the original placement ID, XY, rotation and optional hole indices. Record what the anchor represents. An icon alone cannot establish where a screw goes.
2. Use millimeters for fields ending in `Mm`. In the regular LabTools grid, the first hole lies at `borderMarginMm` on each axis. With zero-based indices, compute `x = borderMarginMm + holeCol × holeSpacingMm` and `y = borderMarginMm + holeRow × holeSpacingMm`. Check the index ranges and compare the grid with the actual table drawing. Exclude cutouts, missing taps and occupied holes.
3. For a centered Blender table with the top at Z = 0, convert the top-left, Y-down plan to `X = x − widthMm/2`, `Y = heightMm/2 − y`. Apply scene scale once. Check several distant holes and the orientation of an asymmetric part.
4. Use the local hole pattern of the supporting surface. A carriage can move over the table while its attached parts remain fixed to the carriage.

## Fit each station

- Locate the active optical surface or port and orient it to the intended rays. Transform the vendor model's seating faces, post axis and bolt pattern into the support frame. Keep these coordinates separate from the CAD origin and schematic anchor.
- For a direct stud, require a matching tap at the stud axis. For a slotted base, test the bolts against the usable slots. The supported post may sit between table holes.
- When support hardware is unspecified, try a compatible post-centered mount, slotted base, clamp or stock bracket. Try a diagonal base where useful. Preserve the user's adjustment direction. A lens intended for focusing needs usable travel along its optical axis.
- Measure travel remaining in both directions. Check the bolt shank, head, washer, slot ends, edge clearance, resistance to rotation and tool access.
- Compute the vertical stack from the local deck through the base, holder, exposed post and mount to the optical axis. Check insertion below the clamp, cross-hole position, bottom clearance above inserts and fasteners, screw engagement and blind-hole depth.

## Check the installation

Trace every part to its support. Check for floating parts, unseated optics and interference both within and between assemblies. Identify individual intended contacts. Keep the rest of each assembly in collision checks.

Test the parked, working and extreme positions around the actual pivots and slides. Check the full sweep where possible. Include connectors, cable bends, adjustment knobs, ventilation, sample exchange and access for installation tools. Record any required installation order.

For each constraint report **pass**, **fail**, **unverified** or **not applicable**. Include the station ID, exact support, fastening coordinates, height, limiting clearance, travel and evidence. For sampled motion, report the sampling interval and any untested regions. Show conflicts in a dimensioned view.
