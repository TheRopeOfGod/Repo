MUKHTAR AL-THAQAFI    /    THE NIGHT OF KUFA
A playable visual revision of the supplied browser game

Extract the entire archive. Windows users with Python 3.8 or later can
double-click Play.cmd. On macOS or Linux, run python3 Play.py in this
folder. Keep the launcher open during play. It serves only the game
on your own machine and needs no external packages or network access.
Opening index.html directly will prevent the game from loading.

Use a recent browser with graphics acceleration, WebGL 2 and
EXT_color_buffer_float. Try Settings > Picture quality > High on a gaming
PC. If movement stutters, choose Auto or Medium. Low reduces foliage
and shadow cost. Browser saves are tied to the address and port.

Begin story opens the city. Choose Chapters for the optional farm
prologue or to jump to a later scene. Starting another city chapter
can replace your last checkpoint. Gallery compares rendered frames
from the old and new builds. Drag the divider to compare them.

In the city
WASD moves. Shift runs. Click to capture the mouse. Scroll to zoom.
If the cursor stays visible, move to either edge to continue rotating.
Move toward the middle to stop turning.
E interacts or rides. C crouches. Space climbs a facing wall or rolls
in combat. Left click attacks. Right click guards. F strikes hard.
Use 1, 2 or 3 for dialogue. H hides the HUD. Esc opens the pause menu.

For editing
The web game lives in dist. All assets and the Three.js runtime are local.
Grove.blend contains the new tree skeletons, lantern, suspension wire and
clay jar. The web renderer adds moving foliage, vines and smaller plants.
The supplied game characters and city remain in their original game format.
Regenerate the prop data from this folder with Blender 4.3 by running
blender -b -P grove.py -- Grove.blend
This regenerates both the scene and dist/story/grove.json. Back up
any edits first. Edits inside the Blender file do not sync automatically.

This story is historical fiction. This edition preserves the original
dialogue and game structure. See the included credits and licenses.

Stone wells
Well.blend is the editable Blender model for the four wells. Rebuild
the shared mesh and Blender file with the following command.
blender -b -P well.py -- Well.blend
The game applies the lighting, materials and water in k/js/well.js
under dist/story. The Gallery includes a comparison at the market well.
The Renders folder includes frames from each of the four well sites.
The frame numbers identify the site, then the camera angle.
