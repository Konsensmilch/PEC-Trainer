<!--
SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
SPDX-License-Identifier: CC-BY-4.0
-->

# Veröffentlichen

Von den fertigen Dateien bis zur Live-Version. Beim ersten Mal von oben nach unten, danach genügt [Eine neue Version freigeben](#5-eine-neue-version-freigeben).

Die Beispiele verwenden das Konto `Konsensmilch` und den Repository-Namen `PEC-Trainer`. In einer eigenen Kopie stehen dort eigene Angaben.

- [1. Vorher klären](#1-vorher-klären)
- [2. Namen und Kontakt eintragen](#2-namen-und-kontakt-eintragen)
- [3. Repository anlegen](#3-repository-anlegen)
- [4. Live-Version einschalten](#4-live-version-einschalten)
- [5. Eine neue Version freigeben](#5-eine-neue-version-freigeben)
- [6. Repository einrichten](#6-repository-einrichten)
- [Impressum und Datenschutz](#impressum-und-datenschutz)
- [Eigenes Logo](#eigenes-logo)
- [Wenn etwas nicht klappt](#wenn-etwas-nicht-klappt)

## 1. Vorher klären

Ein öffentliches Repository lässt sich kopieren, sobald es sichtbar ist. Diese Punkte gehören deshalb vor das Hochladen:

- [ ] Alle Personen, die genannt werden, sind einverstanden.
- [ ] Alle, die mitgewirkt haben, sind mit den Lizenzen einverstanden: MIT für Code, CC BY 4.0 für Texte und Testfall.
- [ ] Der Hinweis „privates Projekt, nicht offiziell vom PEC“ ist auf der Startseite zu lesen, der zu den Preisen auf der Preisliste.
- [ ] Kein Universitätslogo in den Dateien, außer es liegt eine Freigabe vor.
- [ ] Keine echten Patientendaten, keine privaten Fälle, keine API-Schlüssel.
- [ ] Wer im [Impressum](#impressum-und-datenschutz) steht, weiß, dass die Anschrift öffentlich wird.

## 2. Namen und Kontakt eintragen

Alle Angaben stehen einmal in `projekt.json`. Für dieses Repository sind sie eingetragen. Für Änderungen und für eine eigene Kopie gibt es einen Befehl, der sie überall übernimmt:

```sh
npm run angaben -- --name "Vorname Nachname" --name "Zweite Person"
npm run angaben -- --repo https://github.com/konto/name
npm run angaben -- --verantwortlich "Vorname Nachname" --anschrift "Straße 1, 12345 Ort"
```

| Angabe         | Erscheint in                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------- |
| Namen          | Kopfzeile jeder Datei, `LICENSE`, `AUTHORS.md`, `CITATION.cff`, `package.json`, README, App unter „Hilfe“ |
| Repository     | Abzeichen und Links im README, Meldewege, `CITATION.cff`, App unter „Hilfe“                               |
| Verantwortlich | nur im Impressum der Live-Version, siehe [unten](#impressum-und-datenschutz)                              |
| Anschrift      | nur im Impressum der Live-Version                                                                         |
| Kontakt        | freiwillig, `--kontakt mail@example.org`: Meldewege und Impressum                                         |

`npm run angaben -- --pruefen` zeigt, was noch fehlt. `--name` ersetzt immer die ganze Liste. Kommt jemand dazu, also alle Namen noch einmal angeben.

Ohne Kontakt laufen Meldungen über GitHub: Fehler als Issue, Vertrauliches über das Formular aus [Schritt 6](#6-repository-einrichten). Eine E-Mail-Adresse wäre öffentlich. Wer eine angibt, nimmt besser eine eigene für das Projekt.

## 3. Repository anlegen

**Mit GitHub Desktop**, ohne Kommandozeile:

1. „File“, „Add Local Repository“ wählen und den Ordner `PEC-Trainer` angeben. Bietet das Programm an, dort ein Repository anzulegen, zustimmen. Als „Git Ignore“ und „License“ jeweils „None“ lassen, beides ist schon da.
2. „Publish repository“ anklicken, Name `PEC-Trainer`.
3. „Keep this code private“ abwählen. Die Live-Version braucht bei kostenlosen Konten ein öffentliches Repository.

**Mit Git:** auf GitHub ein leeres Repository `PEC-Trainer` anlegen, ohne README, `.gitignore` und Lizenz. Dann im Ordner `PEC-Trainer`:

```sh
git init -b main
git add .
git commit -m "PEC-App 1.1.2"
git remote add origin https://github.com/Konsensmilch/PEC-Trainer.git
git push -u origin main
```

Nicht über „Upload files“ im Browser hochladen: Dabei gehen leicht die Ordner `.github` und `.claude` verloren, weil sie auf dem Mac und unter Linux unsichtbar sind.

## 4. Live-Version einschalten

1. Im Repository „Settings“, dann „Pages“ öffnen.
2. Bei „Source“ „GitHub Actions“ wählen.
3. „Actions“ öffnen, links „Live-Version“ wählen, „Run workflow“ anklicken.
4. Nach etwa einer Minute ist die App unter <https://konsensmilch.github.io/PEC-Trainer/> erreichbar. Dort „Testfall spielen“ ausprobieren und „Impressum und Datenschutz“ lesen.

Ab jetzt aktualisiert sich die Live-Version bei jeder Änderung auf `main` von selbst.

## 5. Eine neue Version freigeben

1. Nummer in `src/01-core.js` erhöhen. In `CHANGELOG.md` den Abschnitt „Unveröffentlicht“ in Nummer und Datum umbenennen und darüber einen neuen leeren anlegen. Dann `npm run angaben`: Das überträgt beides und baut die App. Bei der allerersten Veröffentlichung stimmt schon alles.
2. `npm run test:alle`, alle Läufe müssen `ok` sein.
3. `npm run sichern`. Das legt App und Testfall für künftige Kompatibilitätstests ab. Danach an der App nichts mehr ändern.
4. `npm run pruefen`, dann alles committen und hochladen.
5. Die Version markieren:

   ```sh
   git tag v1.1.2
   git push origin v1.1.2
   ```

GitHub prüft daraufhin alles noch einmal und legt unter „Releases“ die Version an, mit der App, dem Testfall und den Druckvorlagen zum Herunterladen. Der Download-Link im README zeigt immer auf die neueste.

Mit Claude übernimmt `/neue-version` die Schritte 1 bis 4 bis auf das Hochladen, `/veroeffentlichen` begleitet den Rest.

## 6. Repository einrichten

Einmalig, alles auf der Seite des Repositorys:

| Wo                              | Was                                                                                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Zahnrad neben „About“           | Beschreibung: „Offline-Trainings-App zur Vorbereitung auf den Paul-Ehrlich-Contest. Privates Projekt, nicht offiziell vom PEC.“ Website: Adresse der Live-Version. Themen: `medical-education`, `quiz`, `offline`, `single-file`, `german` |
| „Settings“, „Social preview“    | [`docs/bilder/social-preview.png`](bilder/social-preview.png) hochladen. Das Bild erscheint, wenn jemand den Link teilt                                                                                                                    |
| „Settings“, „Advanced Security“ | „Private vulnerability reporting“ einschalten. Ohne diese Einstellung führen die vertraulichen Meldewege in [SECURITY.md](../SECURITY.md) und im [Verhaltenskodex](../CODE_OF_CONDUCT.md) ins Leere                                        |
| „Settings“, „Rules“             | Regel für `main`: Änderungen nur über Pull Request, „Prüfung“ muss grün sein. Lohnt sich, sobald mehrere mitarbeiten                                                                                                                       |

## Impressum und Datenschutz

Oben auf der Live-Version führt ein Link zu „Impressum und Datenschutz“. Die Seite nennt, dass die App ein privates Projekt ist, wer dafür verantwortlich ist, dass GitHub beim Aufruf die IP-Adresse speichert und dass Falldateien auf dem Gerät bleiben.

Webseiten brauchen in Deutschland ein Impressum mit Namen und Anschrift, wenn sie nicht nur persönlichen oder familiären Zwecken dienen ([§ 18 Medienstaatsvertrag](https://medienanstalt-mv.de/medienaufsicht/impressumspflicht)). Im Zweifel ist eines besser. Es erscheint, sobald eine Anschrift eingetragen ist, und nennt nur die verantwortliche Person:

```sh
npm run angaben -- --verantwortlich "Vorname Nachname" --anschrift "Straße 1, 12345 Ort"
```

- **Die Anschrift ist öffentlich.** Sie steht auf der Seite und in `projekt.json`. Nach einem Umzug bleibt die alte im Verlauf des Repositorys sichtbar. Suchmaschinen sollen die Seite nicht aufnehmen, das ist eine Bitte und kein Schutz.
- **Alternative:** die Anschrift einer Fachschaft oder Hochschule, wenn sie zustimmt.
- **Kopien:** Wer das Repository kopiert, bekommt die Angaben mit. GitHub baut dort erst eine Live-Version, wenn eigene eingetragen sind.

Das hier ist keine Rechtsberatung.

## Eigenes Logo

Das Logo einer Universität darf meist nicht öffentlich weiterverbreitet werden. Es bleibt deshalb im Ordner `privat/`, den Git übergeht:

```sh
npm run build -- --logo privat/logo.svg
```

Die Fassung mit Logo entsteht als `dist/PEC-App.html`. Sie ist für eure eigenen Übungsabende gedacht, die Live-Version bleibt ohne.

## Wenn etwas nicht klappt

| Was passiert                                 | Was hilft                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| „Live-Version“ ist beim ersten Mal rot       | Pages war noch nicht eingeschaltet. Schritt 4 ausführen, dann „Run workflow“                                                                                                                                                                                                                                  |
| „Prüfung“ meldet, die App sei veraltet       | `npm run build`, danach Quellcode und App zusammen committen                                                                                                                                                                                                                                                  |
| „Version“ ist rot                            | Das Protokoll nennt den Grund: Tag und App haben verschiedene Nummern, die Sicherung fehlt (`npm run sichern`), `CHANGELOG.md` hat keinen Eintrag oder ein Test ist gescheitert. Beheben, committen, hochladen, dann das Tag neu setzen: `git tag -d v1.1.2`, `git push --delete origin v1.1.2` und Schritt 5 |
| „Live-Version nicht gebaut“ in einer Kopie   | In `projekt.json` stehen noch die Angaben des ursprünglichen Repositorys. Eigene eintragen, siehe [Schritt 2](#2-namen-und-kontakt-eintragen)                                                                                                                                                                 |
| Ein Pull Request von „Dependabot“ taucht auf | Er aktualisiert Werkzeuge, nicht die App. Ist „Prüfung“ grün, übernehmen. Sonst schließen oder jemanden ansehen lassen                                                                                                                                                                                        |
| Download-Link im README führt ins Leere      | Es gibt noch kein Release. Schritt 5 ausführen                                                                                                                                                                                                                                                                |
| Die Live-Version zeigt noch die alte App     | Seite neu laden. GitHub Pages braucht bis zu zehn Minuten                                                                                                                                                                                                                                                     |
