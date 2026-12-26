# Spec: Roost Match

Status: agreed 2026-12-26. Terms are defined in [GLOSSARY.md](../GLOSSARY.md).

## Flow

1. **Select tree data** and **Select PRF data** (.xlsx or .csv).
2. Columns are recognised, and any that aren't can be picked by hand.
3. Review: totals, flags, preview table and tree map.
4. **Select output folder**, choose Excel or CSV, then save. If the browser blocks folder access, the file is downloaded instead.

A **cross** after a loaded file's name removes that file, any columns picked by hand in it, and the results. The other file stays loaded.

**Start again**, in plain text beside the Files heading once a file is loaded, does the same for both files at once.

Both keep the output folder, the format and the Hide map choice, and neither touches files on the computer.

Target browsers: Chrome and Edge on a computer.

## Reading the files

- Headings match regardless of case, spaces, punctuation and the trailing ` *` GIS adds.
- The headings can be below title rows: the first 20 filled-in rows are searched. The app says which row was used when it isn't the first.
- If two columns fit one field, an empty one is ignored. If both are filled and differ, the best match is used, the app names both, and the other can be picked. The two coordinate pairs have their own rule, below.
- Easting: `Easting`, `East`, `E`. Northing: `Northing`, `North`, `N`.
- X: `X`, `X coord`, `X cord`, `Xcoordinates`, `X coordinate`, `POINT_X` and similar. Y likewise.
- Easting/Northing is used when the file has both columns, otherwise X/Y. The app says which pair it used.
- A tree with a blank Easting or Northing uses its X/Y instead. The row is not flagged.
- If no pair is recognised, the app stops, lists the headings it found, and offers the column picker.
- Columns that aren't recognised can be picked from a list of the file's columns, each with a few sample values. GlobalID, GlobalIDLinkSite and the coordinate pair have to be picked before anything can be exported. The rest can be left blank.
- The tree's own rating and the date a PRF was recorded can be picked too. Without them, the app says what is switched off: comparing the ratings and rating trees with no linked PRF, or re-lettering by date.
- Picked coordinates get the same checks as recognised ones. Picks are forgotten when that file is replaced. The tree file's own `GlobalIDLinkSite` is never offered.
- If the values look like latitude/longitude, the app stops and says British National Grid is needed. That takes more than half of the trees; fewer are flagged one by one as outside GB.
- 0, 0 counts as no coordinates.
- A tree whose Easting/Northing and X/Y are more than 100 m apart is flagged with the distance. Smaller differences are normal. They are only compared when X/Y is inside the National Grid area, because it is sometimes in another system.
- Coordinates can be numbers or text, with spaces or with commas between thousands. A tree whose coordinates can't be read as numbers is flagged with what was typed.

**Several sheets.** Hidden sheets are ignored. If one sheet has the needed headings, it is used, and the app names it if other sheets hold data. If several do, the app stops, names them and asks for one sheet per file. If none does, columns are picked from the sheet with the most known headings, or else the first with data.

**Rows that are left out.** Blank rows, including ones with only spaces, are skipped. Rows of the tree file with neither a GlobalID nor anything typed for coordinates, such as totals and notes, are not trees. The app gives their row numbers.

**CSV files.**
- UTF-8, UTF-16 and Windows-1252 are read. A few bytes that aren't UTF-8 don't affect the rest of the file.
- The app stops, and names the row, at a quotation mark that isn't closed or is out of place, and at a row with filled cells past the last heading. Either would put values in the wrong columns.

**Excel errors.** A cell with an error such as `#N/A` keeps that text and is flagged. As a GlobalID it never matches anything, and as a Feature Reference it is replaced by a letter.

## Matching

- Tree `GlobalID` = PRF `GlobalIDLinkSite` (also `GlobalIDLinks`), ignoring case and braces.
- The tree file has its own `GlobalIDLinkSite`. It links to something else and is never used.
- PRFs that match no tree are left out, with the count shown on screen. Usually they belong to other projects. PRFs with a blank `GlobalIDLinkSite` are also listed by row number.
- A tree with a blank GlobalID is kept and flagged, because no PRF can be matched to it.
- Two PRFs with the same GlobalID of their own are both kept, and flagged as possible duplicates.
- The app says so when the trees are from more than one project, or some have no project.
- Two trees with the same GlobalID stop the export.

## Rows

One row per PRF, tree details repeated. Ordered by Tree ID, or by OBJECTID when Tree IDs are TBC, then by Feature Reference. Trees with no usable position go last.

**Tree ID.** Used only if every tree has a unique number from 1 up, with an optional prefix (`1`, `T1`, `T01`) that is the same on every tree. Capitals and spaces in the prefix don't matter. Gaps are allowed and reported on screen. Any blank, 0, repeat or `?` turns the whole column to `TBC`.

**Proposed Tree ID.** Northing descending, then easting ascending, then OBJECTID. Two-digit padding: T01 … T99, T100.

**Feature Reference.** If a tree has repeated letters, its PRFs are re-lettered a, b, c… in order of current letter, then date recorded. Each changed row is flagged with its original letter.

- A PRF without a letter gets the first free one, or comes last when the tree is re-lettered.
- Dates can be written with numbers or month names, with two-digit years, time zones or AM/PM, or as Excel serial numbers. 02/03/2026 is read in the order that suits more of the file's dates. If both suit equally, it's month first where times have AM or PM, and otherwise day first.
- If a date that is needed is missing or can't be read, OBJECTID decides, or file order without one, and the rows are flagged with that.

**Indicative Tree PRF.** FAR > PRF > PRF-M > PRF-I > NONE across the tree's features. If the rating typed on the tree differs, the row is flagged with it.

- Capitals, spaces, long dashes and a missing hyphen don't matter: `PRF–M` and `PRF M` rank as PRF-M. Feature PRF still shows what was typed.
- If a feature's rating is blank or not recognised, every row of the tree is flagged, because the Indicative Tree PRF may be too low. A tree rated FAR isn't, because nothing ranks higher.

**Trees with no linked PRF.** One row: Feature Reference `a`, Feature PRF from the tree's own rating, tree description copied to GLTA Notes, `See GLTA Notes` in the other feature columns, flagged.

**No usable position.** Proposed Tree ID is `TBC`. X, Y and OSGR say `N/A - tree outside of GB` or `N/A - missing coordinates`. PRFs are kept and the row is flagged.

- "Outside GB" means outside the National Grid area (0–700,000 E, 0–1,300,000 N). This is a rectangle, so points at sea inside it are not caught.
- A tree more than 50 km from the middle of the project is flagged as a possible recording fault, but still numbered. The middle is the median easting and northing, so one faulty position can't move it.

**`<Null>`** is kept as exported.

## Output

One sheet, `All GLTA`, in a file named `All GLTA - <Project> - <date>`, saved as `.xlsx` (default) or `.csv`. Both hold the same rows and columns, apart from the apostrophes described below. Existing files are never overwritten; a number is added.

Project, Tree ID, Proposed Tree ID, OBJECTID, Tree Species, Tree Description, DBH_cm, Tree_safety_comment, Indicative Tree PRF, Feature Reference, Feature Description, Feature Height, Feature Orientation, Feature PRF, GLTA Hibernation, GLTA Feature Location, GLTA Possible to Climb, GLTA Evidence, GLTA Limitations, GLTA Notes, X, Y, OSGR, Missing information

- X and Y hold the coordinate pair that was used, with any decimals.
- OSGR names the 1 m square the tree is in, so decimals are cut off, not rounded.
- `Missing information` lists every flag for the row in plain words. Meaning is never carried by formatting: no highlighting, so Excel and CSV say the same thing.
- On screen the flags are grouped by type under **Things to check**, because many of them are changes or mismatches rather than gaps. Each type is explained in a line, and opens to show its trees. The column keeps its name.
- Also flagged: missing species, DBH, feature type, height, orientation or rating, a DBH of 0, and a DBH or height below 0. A height of 0 is allowed, because a feature can be at ground level.
- A date in Feature Height or DBH is kept and flagged: Excel probably turned a range such as 2-3 into it.
- Text over 32,767 characters doesn't fit in an Excel cell, so it is cut there and the cell says so. A CSV keeps all of it.
- CSV is UTF-8 with a byte order mark, so Excel opens accents and symbols correctly.
- In a CSV, text that starts with `=`, `+`, `-` or `@` gets an apostrophe in front, which Excel shows. Without it Excel would treat the text as a formula: `- ivy` becomes `#NAME?`. A lone `-` gets one too, because nothing published says it is safe.
- Values are plain values, not formulas, so nothing breaks when files move.

## Tree map

Each tree with a usable position is drawn on a map, with its Proposed Tree ID and a mark for its Indicative Tree PRF. It is for checking odd positions and the numbering, and isn't part of the saved file.

- PRF-M is a red triangle, PRF-I an orange one and PRF a yellow one. FAR is a purple diamond, NONE a grey cross, and a tree with no recognised rating a white circle.
- The map is on by default. Hide map leaves the trees on a plain background and asks no other site for anything. The choice is remembered.
- A note says that OpenFreeMap can tell roughly which area is being looked at. It is never sent a file, a tree or an ID.
- If the map can't be loaded, the app says so and shows the trees on the plain background.
- Trees can be about 5 m out on the map. The spreadsheet's positions are not affected.

## Look

"Dusk survey": deep blue-green sky, moon, tree silhouettes, and bats that fly out of a knot-hole when the file is ready. Tables sit on a light panel. Animation is off for people who have reduced motion turned on.

- The bats sleep until they are clicked, which opens their eyes. Awake, they blink, sniff, flick an ear, tilt their heads and look at each other, and one yawns. Nothing else on the page wakes them. Left alone, they go back to sleep after 20 seconds. Clicking them again sends them out, and about 10 seconds later they are back and settled. Saving sends the whole colony out: the two that live in the hole come back, and a few stay hunting by the moon until the files change.
- An owl crosses the sky now and then. While it is about, the bats hide with only their ears and the tops of their eyes showing, and look around. Their ears stay the same size whatever they are doing.
- A small pine marten trots through the undergrowth now and then. Clicked, it stops and looks at you for a few seconds, then trots on.
- None of this moves for people who have reduced motion turned on, or while the page is in a background tab.

It can be installed on a laptop or phone, where it is called Roost Match and has its own icon: a bat in front of the moon.

## Build

- TypeScript, React, Tailwind CSS and Vite, with an npm library for Excel files.
- Reading, matching and numbering are plain functions, separate from the screens.
- Public GitHub repo, published to GitHub Pages.
- Test files are entirely made up: invented trees, sites, names and `@example.com` emails. `.gitignore` blocks spreadsheets. Real files are only used for a local check.

## Testing

One seam: give the app's processing function two made-up files and check the finished rows, flags and errors, plus the bytes of the saved file. Internal steps are not tested separately. Screens are checked in the browser.
