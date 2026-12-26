# The trees are shown on a map from OpenFreeMap

The trees used to be drawn on a plain background, because any map service can tell roughly which area is being looked at, and roost locations are sensitive. Seeing the trees among real paths, woods and buildings turned out to be worth that, so the map is on by default, a note beside it says what the service can see, and Hide map turns it off and is remembered.

OpenFreeMap needs no key or account, sets no cookies, and says that its access logs hold no IP addresses or addresses of map squares. The app asks it for squares of map only, never sending a tree, an ID or a file. MapLibre draws the map, and our own plot still draws the trees, labels and cards on top, so everything else works the same without a map.

Positions are converted from the National Grid with a formula that is good to about 5 metres. The exact way needs a correction file of several megabytes, and the trees' own recorded positions are often no better than that. The spreadsheet doesn't use this conversion.

There is no satellite view. The free services that cover Britain closely enough need an account and a key, or don't allow use for work, and we chose not to register for one.
