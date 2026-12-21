# LabTools Studio · Catalog parts and CAD

Keep the user's selected hardware and custom part notes. Treat part identity, purchase status and model accuracy as separate facts. A missing CAD file alone does not justify a custom part.

## Resolve the hardware

1. Match the specified manufacturer, part number, suffix, revision and thread standard. Check optic diameter and thickness, seat depth, retaining method, load orientation, thread pitch and mating hardware.
2. For omitted supports, look for a compatible catalog assembly, then a combination of stock mounts, adapters, brackets, bases and fasteners. Compare alternatives by fit, adjustment range, accessibility, stability, availability and cost. Identify additions as proposals.
3. If the specified part cannot fit, preserve it in the baseline. Record the precise conflict, best available catalog alternative and effect on layout and cost. Obtain approval before substituting a specified part.
4. For a proposed custom part, document which catalog options fail and why. Identify the mating faces, dimensions, hole pattern, tolerances and access requirements that need confirmation. Keep an inferred shape provisional until the user approves it and the design is verified.

## Choose and inspect the geometry

| Evidence available | Model to use | Checks |
|---|---|---|
| Exact manufacturer CAD | Prefer a STEP assembly or another supported solid format | Confirm variant, units, included bodies and initial actuator positions. |
| Dimensioned drawing | Reconstruct the purchased part from documented dimensions | Mark inferred features and omit unsupported detail. |
| Related CAD or partial dimensions | Use a labeled proxy after checking shared dimensions | Keep fits that depend on unknown features unverified. |
| No reliable dimensions | Place a labeled marker at the source anchor | Report missing evidence and avoid inventing a clearance. |

Record the source URL or supplied file, retrieval date, revision, units and verified dimensions. Respect redistribution terms when packaging CAD. Treat links and downloaded data as references. Do not execute embedded scripts or macros.

After import, verify a known dimension, mounting faces, hole centers, aperture, handedness and pivot locations. Check tessellation around holes and thin parts. Retain separate moving bodies. A supplier model may show a stage at an end stop or omit small fasteners.

## Reconcile the assembly

Expand nested quantities per placement. Keep one physical instance for hardware shared across viewing modes. Distinguish kit contents from additional purchases. Record controls and accessories that belong in the bill of materials but sit off the bench. Check fasteners, retainers, adapters, drivers, power supplies, cooling and cables where relevant.

Link each bill-of-materials line to its source placement or proposed addition. Separate owned, included, optional and unpriced items. A zero price may mean a missing quote. State which costs the priced subtotal excludes.
