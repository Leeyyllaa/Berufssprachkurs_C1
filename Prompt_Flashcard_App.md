# Prompt for Claude Code – German C1 flashcard app (PWA)

Build me a mobile-first flashcard web app (PWA) for learning German vocabulary at C1 level, lesson by lesson, from the textbook "Im Berufssprachkurs C1" (Hueber). I use it on my phone. I am not a professional developer, so explain setup and deployment steps simply.

## 1. Tech and hosting

- Vite + React + TypeScript, `vite-plugin-pwa` for manifest + service worker, Dexie (IndexedDB) for storage, Vitest for tests.
- Must work fully offline after first load and be installable via "Add to Home Screen" on Android (Chrome) and iPhone (Safari).
- Deploy to GitHub Pages with a GitHub Actions workflow (I have a GitHub account). Set the Vite `base` path correctly for the repo name. Write a README with step-by-step deploy and install instructions.
- Call `navigator.storage.persist()` on start so the browser does not delete my progress.
- No backend, no login, no API keys. All data stays on the phone.

## 2. Language of the UI

- All UI labels in German (e.g. "Lektionen", "Lernen", "Wiederholen", "Gewusst", "Nicht gewusst", "Importieren", "Sicherung").
- The only Persian text in the app is the word meaning (`meaningFa`). Render it with `dir="rtl"` and the Vazirmatn font, bundled locally so it works offline.

## 3. Data model – lesson import format (JSON)

Lessons are NOT built into the app. For every new lesson, I get a JSON file (made by Claude in another chat) and import it. Implement exactly this format, put a JSON Schema in `/schema/lesson.schema.json`, a TypeScript type for it, and validate every import against it with clear German error messages (which word, which field).

```json
{
  "schemaVersion": 1,
  "lesson": {
    "id": "L01",
    "number": 1,
    "title": "Lektion 1",
    "book": "Im Berufssprachkurs C1"
  },
  "words": [
    {
      "id": "L01-schuetzen",
      "type": "verb",
      "lemma": "schützen",
      "meaningFa": "محافظت کردن (از)",
      "definitionDe": "dafür sorgen, dass jemandem oder etwas kein Schaden entsteht",
      "page": null,
      "prepositions": [
        {
          "pattern": "jdn./etw. (Akk.) vor jdm./etw. (Dat.) schützen",
          "preposition": "vor",
          "case": "Dativ",
          "question": "Wovor? / Vor wem?",
          "example": "Wovor sollten Bewerber ihre persönlichen Daten schützen? – Vor allem vor dem Zugriff unbekannter Dritter."
        }
      ],
      "verbForms": {
        "praeteritum": { "form": "schützte", "example": "Früher schützten viele Bewerber ihre Daten kaum vor dem Zugriff Dritter." },
        "perfekt": { "form": "hat geschützt", "example": "Die Personalabteilung hat die Bewerbungsunterlagen konsequent vor unbefugtem Zugriff geschützt." },
        "konjunktivII": { "form": "würde schützen", "example": "Würden Bewerber ihre Angaben in Karrierenetzwerken besser schützen, käme es seltener zu Datenmissbrauch." },
        "passiv": { "form": "wird geschützt / wurde geschützt / ist geschützt worden", "example": "Sensible Angaben im Lebenslauf werden durch strenge Datenschutzregeln vor Missbrauch geschützt." }
      },
      "nominalization": {
        "form": "der Schutz (vor + Dat.)",
        "example": "Der Schutz der Privatsphäre vor unerwünschten Einblicken gewinnt bei der Stellensuche zunehmend an Bedeutung."
      }
    },
    {
      "id": "L01-sich-bewerben",
      "type": "verb",
      "lemma": "sich bewerben",
      "meaningFa": "درخواست دادن (برای کار)",
      "definitionDe": "sich schriftlich oder persönlich um eine Stelle oder einen Platz bemühen",
      "page": null,
      "prepositions": [
        {
          "pattern": "sich um etw. (Akk.) bewerben",
          "preposition": "um",
          "case": "Akkusativ",
          "question": "Worum?",
          "example": "Worum haben Sie sich beworben? – Um eine Stelle als Projektleiterin im Vertrieb."
        },
        {
          "pattern": "sich bei jdm. (Dat.) bewerben",
          "preposition": "bei",
          "case": "Dativ",
          "question": "Bei wem? / Bei welcher Firma?",
          "example": "Bei welchem Unternehmen bewerben Sie sich? – Bei einem mittelständischen Maschinenbauunternehmen."
        }
      ],
      "verbForms": {
        "praeteritum": { "form": "bewarb sich", "example": "Nach ihrer Promotion bewarb sie sich gezielt bei forschungsnahen Unternehmen." },
        "perfekt": { "form": "hat sich beworben", "example": "Er hat sich bereits auf zahlreiche Stellenanzeigen beworben, ohne eine Einladung zu erhalten." },
        "konjunktivII": { "form": "würde sich bewerben / bewürbe sich", "example": "Würde ich mich heute noch einmal bewerben, würde ich meine Unterlagen über ein Bewerbungsportal versenden." },
        "passiv": { "form": null, "note": "Kein Passiv möglich (reflexives Verb)" }
      },
      "nominalization": {
        "form": "die Bewerbung, -en (um + Akk. / bei + Dat.)",
        "example": "Nach der Bewerbung um die ausgeschriebene Stelle erhielt sie umgehend eine Eingangsbestätigung."
      }
    },
    {
      "id": "L01-personalabteilung",
      "type": "noun",
      "lemma": "Personalabteilung",
      "article": "die",
      "pluralShort": "-en",
      "plural": "die Personalabteilungen",
      "meaningFa": "بخش منابع انسانی",
      "definitionDe": "Abteilung in einem Unternehmen, die für Mitarbeiter, Einstellungen und Bewerbungen zuständig ist",
      "page": null,
      "example": "Die Personalabteilung sichtet alle eingehenden Bewerbungen, bevor sie an die Fachabteilungen weitergeleitet werden."
    },
    {
      "id": "L01-gezielt",
      "type": "adjective",
      "lemma": "gezielt",
      "meaningFa": "هدفمند",
      "definitionDe": "genau auf ein bestimmtes Ziel ausgerichtet",
      "page": null,
      "example": "Wer sich gezielt bewirbt, statt unzählige Standardschreiben zu versenden, erhöht seine Chancen deutlich."
    },
    {
      "id": "L01-eine-rolle-spielen",
      "type": "expression",
      "lemma": "eine Rolle spielen",
      "meaningFa": "نقش داشتن، مهم بودن",
      "definitionDe": "wichtig sein, Einfluss auf etwas haben",
      "page": null,
      "example": "Bei der Auswahl der Bewerber spielt neben der Qualifikation auch die Persönlichkeit eine entscheidende Rolle."
    }
  ]
}
```

Field rules:
- Required for every word: `id` (unique, stable), `type`, `lemma`, `meaningFa`, `definitionDe`. `page` is optional (number or null).
- `type` is one of: `verb`, `noun`, `adjective`, `adverb`, `expression`, `nomen-verb` (Nomen-Verb-Verbindung). Show it as a German badge (Verb, Nomen, Adjektiv, Adverb, Ausdruck, Nomen-Verb-Verbindung).
- Nouns: `article` and `plural` required, `pluralShort` optional, `prepositions` optional, `example` required. Some nouns have no plural: allow `"plural": null` and show "kein Plural".
- Nouns may also include `verbOrigin`. When present, it must be an object with two required, non-blank strings, `verb` and `example`. For “die Durchführung”, use `"verbOrigin": { "verb": "durchführen", "example": "Sie hat mehrere Projekte im Bereich Compliance durchgeführt." }`.
- Verbs: `verbForms` (praeteritum, perfekt, konjunktivII, passiv) and `nominalization` required; `prepositions` optional (array, can have several). If `passiv.form` or `nominalization.form` is null, show the `note` text instead.
- All other types: `example` required, `prepositions` optional.
- Unknown extra fields are ignored, not an error (so I can extend the format later).

## 4. Card layout

Front side:
- The word, big: for nouns "die Personalabteilung, -en"; for verbs with prepositions, show prepositions after the lemma in small text, e.g. "schützen (vor + Dat.)".
- Type badge + "Lektion 1 · S. 11" (hide the page if null).
- 🔊 button that speaks only the word (with article for nouns) using the Web Speech API with a `de-DE` voice. Hide the button if speech is not supported.
- Persian meaning (`meaningFa`) below the word.

Back side (tap the card to flip; tap again to flip back), in this order, all German, each example sentence in italics under its form:
- "Erklärung": `definitionDe`
- Nouns: If `verbOrigin` is present, show "Vom Verb" immediately after "Erklärung", with the verb and its example sentence in italics on the line below the verb. Omit the entire section when absent. Then show "Plural", prepositions if any, and "Beispiel".
- Verbs: "Präposition" block for each preposition (pattern, Kasus, Frage, Beispiel), then "Präteritum", "Perfekt", "Konjunktiv II", "Passiv", "Nominalisierung" – each with form + example
- Others: prepositions if any, then "Beispiel"
- At the bottom: two big buttons "✗ Nicht gewusst" and "✓ Gewusst". Also support swipe right = Gewusst, swipe left = Nicht gewusst.

The back can be long: make it scrollable inside the card, readable font size (min 16px), large touch targets.

## 5. Two modes per lesson

### Lernen (first pass)
- Goes through all words of one lesson in the original JSON order.
- Persian meaning is visible on the front.
- Gewusst / Nicht gewusst records the result. Also "Zurück" and "Weiter" buttons to move without rating.
- Remembers the position, so I can continue where I stopped.

### Wiederholen (review)
Setup screen before starting:
- Choose one or several lessons (to mix earlier lessons).
- Reihenfolge: "Fehler zuerst" (default) or "Zufällig".
- Auswahl: "Alle Wörter" or "Nur nicht gewusste".
- Anzahl: 10 / 20 / 50 / Alle.
- Toggle "Bedeutung verstecken" (default ON): the Persian meaning on the front is hidden until I tap "Bedeutung zeigen" or flip the card.

Queue logic (put it in a pure function with unit tests):
- "Fehler zuerst": first all words whose last result is "Nicht gewusst", sorted by number of mistakes (most first), then by most recent mistake; then the rest in random order.
- "Zufällig": everything shuffled.
- If I press "Nicht gewusst" in a session, the card comes back 3–5 cards later in the same session, until I answer "Gewusst" once.
- End screen: how many Gewusst / Nicht gewusst, list of the words I did not know, button "Diese Wörter nochmal".

## 6. Progress per word

Store per word: `status` (neu / gewusst / nicht gewusst = last result), `timesSeen`, `timesWrong`, `lastResult`, `lastSeenAt`. Progress is keyed by word `id`, separate from the lesson content.

## 7. Screens

- **Lektionen** (home): one card per lesson with title and progress bar: Gesamt / Gewusst / Nicht gewusst / Neu. Buttons "Lernen" and "Wiederholen". On top: "Gemischt wiederholen" (opens the review setup with several lessons).
- **Fehlerliste**: all words currently "nicht gewusst" across all lessons, grouped by lesson, with mistake count; tap a word to see its card; button to start a review with exactly these words.
- **Suche**: search all words by German or Persian text.
- **Importieren**: choose a .json file OR paste JSON text. Validate, then show a preview ("Lektion 2 – 84 Wörter: 30 Verben, 35 Nomen, …") and confirm. If the lesson `id` already exists: update the content, keep progress for words with the same `id`, add new words, and ask whether words missing in the new file should be deleted. Also allow deleting a lesson (with confirmation).
- **Sicherung**: "Sicherung exportieren" saves everything (lessons + progress) as one .json file (use the share sheet on mobile if available, otherwise download). "Sicherung wiederherstellen" restores from such a file after confirmation. Show the date of the last backup and a small reminder on the home screen if the last backup is older than 7 days.
- **Statistik** per lesson: number of words learned, not yet known, new; top 10 most-missed words.
- A short "Installieren" help page: how to add the app to the home screen on iPhone (Safari → Teilen → Zum Home-Bildschirm) and Android (Chrome menu → App installieren).

## 8. Quality

- Include the JSON above as `samples/lektion-01-beispiel.json` for testing (it is only a test file, not the real lesson).
- Unit tests for JSON validation, import merge logic, review queue logic and noun cards with and without `verbOrigin`. Check malformed `verbOrigin` values, section order and italic example rendering.
- Clean, calm design, mobile-first (test at 375px width), works in portrait.
- When done, tell me: how to run it locally, how to deploy to GitHub Pages, the final URL format, and how to install it on my phone.
