# Forklar meg

Enkle forklaringer på lett norsk, for elever som er nye i Norge.
Siden er laget for mobil.

## Slik legger du til et nytt ord

Alle ord ligger i én fil: [`data/begreper.json`](data/begreper.json).

1. Åpne filen på GitHub og trykk på blyanten (✏️ «Edit this file»).
2. Kopier et ord som finnes fra før, fra `{` til `},` og lim det inn under.
3. Endre teksten. Hvert felt betyr:

| Felt | Hva du skriver |
|---|---|
| `id` | Kort navn uten mellomrom og uten æøå. Eksempel: `vitnemal` |
| `ord` | Ordet slik elevene ser det. Eksempel: `vitnemål` |
| `tema` | Et av temaene: `kroppen`, `geografi`, `historie`, `samfunn`, `skole`, `hverdag`, `arbeid` |
| `kort` | Én kort setning. Det viktigste. |
| `forklaring` | 2–4 korte setninger, hver i egne `" "` |
| `eksempel` | Én setning der ordet brukes |
| `se_ogsa` | `id` til andre ord som hører sammen (kan være tom: `[]`) |

4. Trykk **Commit changes**. Siden oppdateres etter et par minutter.

**Pass på:** Det må være komma mellom ordene, men ikke etter det siste ordet.
Hvis siden ikke virker etterpå, mangler det ofte et komma eller et `"`.

### Mal

```json
{
  "id": "eksempelord",
  "ord": "eksempelord",
  "tema": "hverdag",
  "kort": "Én kort forklaring.",
  "forklaring": [
    "Første korte setning.",
    "Andre korte setning."
  ],
  "eksempel": "En setning med ordet.",
  "se_ogsa": []
},
```

## Nytt tema

Legg til et tema øverst i `data/begreper.json`, under `"temaer"`:

```json
{ "id": "helse", "navn": "Helse", "ikon": "❤️", "kort": "Kropp og helse" },
```

## Skriveregler

- Korte setninger. Én ting per setning.
- Vanlige ord. Forklar vanskelige ord med et eget begrep.
- Skriv «du» til eleven.

## Teknisk

Ren HTML, CSS og JavaScript. Ingen byggesteg. Publiseres med GitHub Pages fra `main`.

Når du endrer `app.js` eller `style.css`: øk tallet i `?v=` i `index.html`, så får alle den nye versjonen.

## Bilder med merker

Bildene ligger i mappen `bilder/`. I `data/begreper.json`, under `"bilder"`, står hvor merkene skal være.

Hvert merke har:
- `ord`: ordet, for eksempel `nese`
- `form`: ordet med en/et, for eksempel `en nese`
- `id` (kan sløyfes): id-en til ordet som «Les mer» skal gå til, hvis teksten på merket ikke er det samme som ordet. Eksempel: merket `pumper blod` har `"id": "hjertet"`.
- `x` og `y`: hvor på bildet merket står, i prosent. `x: 0` er helt til venstre, `x: 100` helt til høyre. `y: 0` er øverst, `y: 100` nederst.

Tips: Prøv deg fram med `x` og `y`, og se på siden etterpå.

## Bilde på temaboksen

Et tema kan ha et bilde i stedet for ikon. Legg bildet i `bilder/` og skriv for eksempel `"bilde": "bilder/tema-kroppen.webp"` på temaet i `data/begreper.json`.

## Deler og grupper i et tema

Et tema kan deles opp, slik som «Kroppen min». Under temaet i `data/begreper.json` står `"deler"`. Hver del har `navn`, `kort` og enten `ord` (en liste med id-er) eller `grupper` (hver med `navn` og `ord`). En del kan også ha `bilder` (id-er fra `"bilder"`), da vises bildene og oppgavene i den delen. Et ord kan stå i flere grupper. Ord i temaet som ikke står i noen gruppe, vises under «Flere ord».

## Tidslinje

Et tema kan ha `"tidslinje"`: en liste med hendelser `{ "ar": 1814, "vis": "1814", "tekst": "Norge får Grunnloven.", "ord": "grunnloven" }`. `ar` brukes til å sortere, `vis` er det eleven ser. Da får temasiden «Se tidslinja» (`#/tidslinje/<tema>`) og oppgaven «Hva skjedde først?» (`#/tidsoppgave/<tema>`), der eleven setter 5 tilfeldige hendelser i riktig rekkefølge.
