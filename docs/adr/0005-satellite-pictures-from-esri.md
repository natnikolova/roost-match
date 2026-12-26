# Satellite pictures come from Esri, and only when asked for

OpenFreeMap has no satellite pictures, so the Satellite button uses Esri's World Imagery. It shows canopies that a map can't, and covers the whole of Britain closely enough to see single trees. Esri can then tell roughly which area is being looked at, as OpenFreeMap can (see [0004](0004-a-map-from-openfreemap.md)). So it is never the starting view, the choice isn't remembered, and other trees go back to the map.

A free ArcGIS Location Platform account may be used for work and in public apps, and includes 2 million squares a month. Without pay-as-you-go turned on, going over that stops the pictures until the next month instead of costing anything. The free plans of MapTiler and Stadia don't allow commercial use, and the Environment Agency's aerial photos only cover parts of England.

It needs a key, which anyone can read in the page. The key is therefore limited to this site's address and to basemaps, and is kept out of the repository. It lasts a year at most, after which Satellite stops working until there is a new one.
