# Overlap

**Live: https://mkeflr.github.io/overlap-time/**

See the time in the cities where your people live, and find the hours that overlap with yours.

- One card per city, listing the people there, with a sky that matches the local time of day
- "Asleep / at work / free" status from each city's usual hours
- Slider to preview any time up to two days ahead or behind
- **Best time to call**: highlights the hours when every city is awake (optionally outside work hours)
- Daylight-saving warnings two weeks ahead, in both hemispheres
- Search about 7,300 cities and towns, offline
- Share your board with a link; the recipient picks their own home city
- Installable on phone and desktop (PWA), works offline. Data stays on your device.

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests
npm run build    # production build in dist/
```

`npm run icons` regenerates the app icons; `npm run cities` rebuilds `src/data/world-cities.json` from the
[`city-timezones`](https://github.com/kevinroberts/city-timezones) dataset (MIT).

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.
