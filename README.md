# Typer

A small touch-typing trainer that runs entirely in the browser. No build step, no dependencies.

## Run

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Features

- Step-by-step course: two new keys per stage, starting on the home row
- Lessons per stage: new keys, mixed drill, real words; later capitals, sentences and numbers
- On-screen keyboard with next-key highlight, finger colours and Shift hint
- Optional hand guide drawn over the keyboard; the finger for the next key reaches to it
- Live WPM, accuracy and time; up to three stars per lesson (80 / 90 / 96 % accuracy)
- QWERTZ (German) and QWERTY (US) layouts with matching word lists
- Progress is stored in `localStorage`

## Structure

- `js/layouts.js` – keyboard layouts, finger mapping, key order of the course
- `js/words.js` – word and sentence pools
- `js/lessons.js` – deterministic lesson generator
- `js/app.js` – UI, typing engine, progress storage
