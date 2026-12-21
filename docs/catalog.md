# Component catalog

The standalone editor includes a snapshot of 43,332 records dated December 18, 2026. Search and product-link import load the full index on demand. The default static build works without vendor requests.

## Understand the data

- **Price checked** gives the date of a matched US list price. **Catalog** marks an older estimate. Enter a price when importing a product to lock a manual quote.
- **Unpriced** entries stay visible. CSV amounts are blank for missing prices. The priced subtotal excludes those items, shipping and taxes.
- **CAD estimate** describes the specific pose recorded in the dimension note. **Nominal** and **Spec** come from product titles and specifications. **Face only** omits the holder. **Size unverified** indicates a schematic footprint.
- In the layout format, `widthMm` and `heightMm` are the two plan dimensions. `verticalMm` is the out-of-plane dimension when known. A bounding box cannot determine the mounting-hole location, beam height or full adjustment range.

Supplier names and part numbers identify products for layout planning. Verify details with the manufacturer before ordering.

## Change a component

For a single lab project, use **Draw** or **Import Product Link**, then save the layout JSON. To change the shared catalog, edit [the source index](../public/catalog/vendorCatalogIndex.json) or the relevant resolver in [scripts/vendor](../scripts/vendor). Keep existing component IDs and supplier/model pairs stable. Record the source and pose of any measured footprint. The `coverage` field reports how many parts have checked prices and verified or estimated dimensions by supplier.

Run the following from the repository root after installing dependencies.

```sh
npm run catalog:populate -- --dry-run
npm run catalog:populate
npm test
npm run build
```

The offline rebuild merges any saved discoveries, applies cached prices and refreshes the small startup catalog and demo in `src/data/generated/`. Review the diff and publish the rebuilt `dist/`. Changes to the source catalog require restarting the optional price server.

## Refresh from vendors

These optional commands make network requests. Only use sources you are authorized to query and respect vendor limits. The app installs no scheduler.

| Command | Purpose |
| --- | --- |
| `npm run sync:pilot` | Check the ten demo models at Thorlabs and update the catalogs if all ten match. |
| `npm run catalog:prices` | Check Thorlabs in batches and selected or missing Newport prices, then rebuild the local catalog. |
| `node scripts/check-newport-prices.mjs --all` | Check Newport models individually. Run the offline rebuild afterwards. |
| `npm run sync:catalog:discover` | Discover additional models and stage them in `.catalog-cache/discovered.json`. Requires an authorized `ALGOLIA_SEARCH_API_KEY` environment variable for Thorlabs. |
| `npm run sync:vendors:snapshot` | Rebuild the small parser fixture snapshot. This does not replace the full catalog. |

`npm run sync:catalog:weekly` is an alias for `npm run catalog:prices`. The checkers cache recent attempts under `.catalog-cache/`. Keep credentials and caches out of Git. The full catalog, starter shelf and demo are the files to review and commit after an update.
