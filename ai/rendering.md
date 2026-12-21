# LabTools Studio · Editable Blender assembly and review views

## Organize the scene

- Keep the original plan in a locked, independently visible collection. Create one parent per physical station with the source IDs, original pose, function and part list. Store any mechanical offsets on children.
- Group hardware by support and moving assembly. Instance repeated static meshes while preserving independent transforms. Keep optic, mount, holder, base and fasteners individually selectable. Use physical pivots and travel limits.
- Separate optical guides, source overlay, unapproved alternatives, annotations, cameras and lighting. Give each operating state a clear name. Link beam visibility to moving components, or label guides static and regenerate them on changes.
- Preserve scale and mesh orientation. Check for duplicate faces, hidden hardware, inverted normals and lost details during STEP conversion. Separate flat faces from bore and chamfer shading so table holes do not create dents.

## Make the assembly reviewable

1. Render a labeled top view aligned with the source and a side view showing beam heights and support surfaces. Include a close-up of each unresolved fit and both endpoints of any questionable travel.
2. For presentation images preserve the physical arrangement, coating and sample materials. Keep beams subtle, label simulated colors for invisible wavelengths, and distinguish illustrative beam width from calculated clearance. Do not adjust the bench to improve composition.
3. Reopen the file in a clean session. Check for missing external assets, broken controls, visibility differences and mode-specific collisions. Package only assets that may be redistributed and document any remaining dependencies.
