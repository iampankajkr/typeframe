# Contributing to Typeframe

Bug reports, ideas and pull requests are welcome.

## Report a problem

Open an issue with the steps to reproduce it, what you expected, and your browser and version. A screenshot helps with visual problems.

## Make a change

1. Fork the repository and create a branch.
2. Follow [Run locally](README.md#run-locally). The app has no npm dependencies.
3. Keep the change focused, and add or update a test when behavior changes.
4. Run `npm test` and `npm run build`.
5. Open a pull request that explains the change. Include before and after screenshots for visual changes.

For a new feature or font, please open an issue first so we can agree on the approach.

## Fonts

Fonts must be licensed under the SIL Open Font License. Include the original license notice in `public/licenses/` and record the source and file hashes in `docs/font-evidence.json`. Don't edit or subset the packaged font files.

## License

Code contributions are accepted under the project's [MIT license](LICENSE).
