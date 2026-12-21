# Optical Table Layout

**[Use Optical Table Layout directly on labtools.studio](https://labtools.studio/optics-layout/)** — no installation or account required.

Plan an optical experiment on a 2D breadboard, trace beam paths and estimate the cost of the hardware. This is the standalone edition of the LabTools Studio editor. You can run, modify and self-host it for [noncommercial use](#license). The default build includes the component catalog and requires no API key or backend.

[Try the ten-part demo](https://labtools.studio/optics-layout/?pilot=1) · [Watch the tutorial (3:38)](https://youtu.be/0C6KkFrDM_g)

![Optical Table Layout showing a pump and probe on a breadboard with the component library and beam properties](public/images/optical-table-layout-screenshot.png)

The tutorial and screenshot use a simplified pump–probe example. The layout and parts list have not been validated for construction.

## Run locally

Use Node.js 24 with npm. From a terminal, run

```sh
git clone https://github.com/YSLAB-ai/optical-table-layout.git
cd optical-table-layout
npm ci
npm run dev
```

Open the local URL printed by Vite. Add `?pilot=1` to open the ten-part example. Its autosave is separate from your normal layout.

## Deploy your own copy

```sh
npm run build
npm run preview
```

Publish the **contents of `dist/`** to a static web host. For a host that builds from Git, use the repository root, the build command `npm ci && npm run build`, and the output directory `dist`. Relative paths work at the site root and in subdirectories such as `/optical-table-layout/`. Use HTTPS or localhost and open the directory URL with a trailing slash.

Keep the generated `catalog/` folder. The build compresses the catalog into a binary asset that the browser unpacks on demand. Serve the `.bin` file as ordinary binary data without setting a gzip content-encoding header. The source JSON remains editable.

### Optional live US prices

Static deployments use saved USD prices and user quotes. For on-demand price checks, run the included Node server from the repository after building the app.

```sh
npm run build
npm run start:prices
```

Open [localhost:3000](http://127.0.0.1:3000/). The server uses `HOST` and `PORT` if set. For a shared deployment, keep the project on the server, expose only the Node service behind an HTTPS reverse proxy at the site root, and apply access and request limits appropriate for your lab.

This mode checks eligible Thorlabs and Newport models as the bill of materials changes. The browser sends supplier names and part numbers to the local service. It queries the vendors and caches successful results for six hours. **Refresh prices** can recheck after five minutes. Locked quotes stay fixed. Failed requests retain the last known prices. See [catalog maintenance](docs/catalog.md) to update the saved prices on a static deployment.

## Plan an experiment

1. Set the table dimensions, hole spacing, margins and units under **Table**.
2. Find a part by model number or use **Import Product Link**. Drag the part onto a mounting hole. Use **Draw** for a custom footprint.
3. Place a holder, post and mirror mount on the same hole and convert the stack into an assembly. Existing assemblies can be combined with individual components or other assemblies.
4. Select **Beam**, click the path points and double-click to finish. Select the beam to edit its wavelength, line style, polarization and power.
5. Open **BOM** to check quantities, dated prices and unpriced items. Export parts and beams as CSV or the drawing as SVG or PNG.
6. Use **Save JSON** and **Load** to move a project between browsers or installations. Autosave stays in the current browser.

**Generate with AI** prepares a JSON file and a prompt for an external agent with Blender access. **Download AI package** bundles the layout, [engineering guides](ai/blender.md) and an optional Python checker. The editor creates the ZIP locally. Review your layout notes and custom parts before sharing it with an agent.

The copied prompt links to the public LabTools guide by default so an agent can read it even when the editor is running on localhost. To point it to your own published guide, set `VITE_BLENDER_GUIDE_URL` in `.env.local` before building. The ZIP always uses the local [guide files](ai).

This tool helps plan layouts. It does not simulate light propagation or certify mechanical fit. Check vendor drawings, mounting holes, clearances, beam heights, optical performance and laser safety before building. Confirm prices and availability with suppliers.

## Modify the editor

| Change | Start here |
| --- | --- |
| Table, placements and beam drawing | [src/canvas](src/canvas) |
| Toolbar, library, properties and BOM | [src/panels](src/panels) |
| State, JSON persistence and assemblies | [src/store](src/store), [src/types](src/types), [src/utils/assembly.ts](src/utils/assembly.ts) |
| Catalog data and footprint rules | [docs/catalog.md](docs/catalog.md), [scripts/vendor](scripts/vendor) |
| Blender prompt and package contents | [src/utils/aiExport.ts](src/utils/aiExport.ts), [ai](ai) |
| Site colors and typography | [public/theme.css](public/theme.css) |

Run `npm run lint`, `npm test` and `npm run build` before committing. Tests use simulated vendor responses. See [CONTRIBUTING.md](CONTRIBUTING.md) for the maintenance workflow.

## License

Copyright © 2026 Yiwen Song. Optical Table Layout is available under the [PolyForm Noncommercial License 1.0.0](LICENSE).

You may run, modify, self-host and share the software for permitted purposes. The license expressly allows use by educational institutions and public research organizations regardless of funding source. Include the license or its official URL when sharing copies. For commercial uses outside the license, obtain separate permission from the copyright holder.

Third-party components retain their own licenses. The production build includes `LICENSE.txt` for this project and `THIRD-PARTY-LICENSES.md` for bundled dependencies.
