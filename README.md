# Sant Frank

En originell, webbaserad 3D-actionprototyp i en stor öppen stad.

## Starta

```bash
python3 -m http.server 8080
```

Öppna sedan <http://localhost:8080>.

## Kontroller

- **WASD**: gå
- **Vänster musknapp + musrörelse**: sväng kameran
- **Shift**: springa
- **E**: (kommer till spelmekaniken)
- **R**: (kommer till vapensystemet)

## Kartans status

Den första versionen innehåller en 520 × 520 meter stor stad med:

- 7 × 7-centrerat gatunät
- park och träd
- bostads- och affärskvarter
- hamn och brygga
- rörlig tredjepersonskamera
- minikarta
- gula uppdragsmarkörer

## Tekniskt

Three.js laddas via CDN. Projektet behöver ingen lokal byggprocess.
