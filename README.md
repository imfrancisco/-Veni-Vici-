# 🐶 Veni Vici! — Discover Dogs

A React + Vite app that fetches dogs from [The Dog API](https://thedogapi.com/)
and lets you build a **ban list** to filter out attributes you don't want to see.

## ⚠️ Free API key required

The Dog API only returns breed attributes (breed, temperament, group, etc.) for
**authenticated** requests — the keyless endpoint returns bare images with no
data. Getting a key is free and takes ~30 seconds:

1. Sign up at <https://thedogapi.com/> — the key arrives by email.
2. Copy `.env.example` to `.env` in the project root.
3. Set `VITE_DOG_API_KEY=your_key_here`.

The app shows in-page setup instructions until a key is configured.

## Features

- **Discover button** — each click fetches a fresh image for a randomly chosen
  breed and shows one dog at a time.
- **Consistent attributes** — every result shows Breed, Breed Group, Bred For,
  Origin, Life Span, and Temperament traits, always matching the image.
- **Ban list** — click any highlighted attribute (or temperament chip) to ban it.
  Banned values are excluded from future results. Click a banned item to remove it.
- **Random results** — breeds are chosen at random from ~170+ breeds; repeats are
  uncommon.

## How it maps to the requirements

| Requirement | Where |
| --- | --- |
| Static API call with `async/await` saved to state | `fetchAllBreeds()` on mount → `setBreeds(...)` in [src/App.jsx](src/App.jsx) |
| New API fetch on each Discover click | `fetchBreedImage()` per click in [src/App.jsx](src/App.jsx) |
| Add/edit query parameters | `URLSearchParams` in `fetchBreedImage()` ([src/api.js](src/api.js)) |
| Parse JSON from an unfamiliar API | `normalizeBreed()` in [src/api.js](src/api.js) |
| Ban list filtering | `breedIsBanned()` filter in [src/App.jsx](src/App.jsx) |

When attributes are banned, the breed pool is filtered before a random pick, so
banned dogs never appear.

## Run it

```bash
npm install
npm run dev
```

Then open the printed `http://localhost:5173` URL.
