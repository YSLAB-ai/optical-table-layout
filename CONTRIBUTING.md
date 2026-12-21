# Contributing

Issues and pull requests are welcome. This standalone project receives periodic updates from the LabTools Studio editor. Changes here do not automatically deploy to the hosted site.

Please review the [PolyForm Noncommercial License](LICENSE) before contributing.

Fork the repository, follow the [local setup](README.md#run-locally) and create a branch for your changes. Keep the static build usable without server credentials or any other repository.

Run these checks from the repository root before opening a pull request.

```sh
npm run lint
npm test
npm run build
```

For editor changes, try a saved layout and the `?pilot=1` demo. For catalog changes, include the supplier, model, date and source of new measurements or prices. See [catalog maintenance](docs/catalog.md).
