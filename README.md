# Log Shuffler

A small static web app for shuffling dated plain-text log entries while preserving the header exactly by default.

## Run

```sh
python3 -m http.server 4173
```

Then open `http://localhost:4173`.

## Entry Detection

The app treats each line that starts with `[YYYY-MM-DD].` as a new entry. It also accepts `YYYY-MM-DD].` so a missing opening bracket does not merge that entry into the previous one.

## Output Options

- Entry markers can stay as original dates, become bullets, or become random-order numbers.
- The header note toggle appends a short note explaining that the entries have been randomly reordered.
