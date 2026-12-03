# Composition research and application

Museum collection and education sources consulted December 2, 2026. These are compositional studies, not claims that there is one objectively best composition or attempts to reproduce the artworks.

## Lessons from the sources

- **Connected color areas:** MoMA describes how Matisse's *The Red Studio* unifies the room through red, allowing individual artworks to retain their color and detail. Our application is to establish a dominant room/table color while keeping focal objects legible. [MoMA](https://www.moma.org/collection/works/78389)
- **Color architecture and nested openings:** *Open Window, Collioure* sets contrasting colored walls and inward-opening doors around a smaller view of boats and water. Our application uses the window, shelf, doorway, or tank edge as a substantial pictorial mass. [National Gallery of Art](https://www.nga.gov/artworks/106384-open-window-collioure)
- **Empty space as an active shape:** Philadelphia's discussion of Degas's *The Ballet Class* identifies the large empty diagonal separating two groups. Our application leaves a broad floor, aisle, or stretch of water between unequal clusters. [Philadelphia Museum of Art](https://legacyweb.philamuseum.org/doc_downloads/education/object_resources/104465.pdf)
- **Deliberate cropping and depth:** The NGA's Caillebotte catalogue discusses severe cropping, a dividing lamppost, and perspective lines carrying the eye into *Paris Street, Rainy Day*. Our application brings major furniture close to an edge and turns it across a receding space. [NGA, page 5](https://www.nga.gov/sites/default/files/2025-06/caillebotte-brochure.pdf#page=5)
- **Light as a large shape:** The Art Institute describes Hopper's simplification and the illuminated glass wedge in *Nighthawks*. Our application concentrates bright forms within connected dark interiors. [Art Institute of Chicago](https://archive.artic.edu/hopper/artwork/111628)
- **Near/far scale contrast:** The Met explains how Hokusai makes Mount Fuji small within the wave. This print is a supplementary composition reference: large enclosing forms can give a tiny distant subject significance. [The Metropolitan Museum of Art](https://www.metmuseum.org/art/collection/search/45434)

## Authored arrangements

The following are our design interpretations of those principles. The changes happen to the actual models in `painting-layouts.js`, before pigment assignment. They are not a camera-only treatment or projected artwork. Existing animation coordinates remain inside fixed outer arrangement groups.

| Place | Main arrangement |
| --- | --- |
| Home | Enlarged blue window against coral walls; cropped red table and overlapping flowers |
| Paris | Turned cafe/street, unequal near chairs, turquoise table entering from the right |
| Train | Tall close seat, diagonal table, enlarged window extending beyond the edge |
| Cabin | Enlarged offset hearth opposing a cropped red armchair |
| Seaside | Large striped chair and cropped table against open water and a small sail |
| Bookstore | Close angled dark bookcase; diagonal turquoise table and pale open book |
| Greenhouse | Enlarged foliage bank and a tapering ochre aisle |
| Jazz | Closer piano/player, larger amber bass, cropped table, near curtain |
| Rooftop | Enlarged slanting clothesline, offset radio table and small roof strip |
| Ferry | Close oblique railing and vermilion ring against a distant lighthouse |
| Kitchen | Enlarged turquoise still life and offset midnight window in connected blue shadow |
| Laundromat | Three enlarged washer circles receding diagonally toward the rear |
| Cinema | Rotated seat bank beside a broad empty golden aisle and offset stage |
| Picnic | Elevated view over an enlarged diagonal blanket; cropped tree and open meadow |
| Pottery | Enlarged near wheel, forward shelf and opposing blue vessels |
| Porch | Wide oblique turquoise swing, long suspension lines and flower bank |
| Kyoto | Dark shoji edge, enlarged low table and scarlet maple beyond quiet tatami |
| Marrakech | Near portal and tea table, enlarged offset fountain and diagonal tile field |
| Oaxaca | Large turned turquoise lunch table against a shifted door and magenta vine |
| Hanoi | Oblique street viewed below a cropped balcony post and displaced tea tray |
| Kenya | Enlarged veranda tea table and near acacia against broad terraces |
| Reykjavik | Dark diagonal stone bank enclosing a broad turquoise pool |
| Mumbai | Enlarged angled chai counter and packets under a saffron canopy |
| Buenos Aires | Close enlarged bandoneon/table beside a broad empty parquet diagonal |
| Lisbon | Turned golden counter and enlarged offset pigeonholes |
| Havana | Enlarged oblique coral rocker, cropped domino table and broad light diagonal |
| Berlin | Close speaker mass, offset booth and cyan floor wedge |
| Car | Enlarged/cropped dashboard and heavy windshield pillar around the distant road |
| Lookout | Enlarged offset compass and sunlit floor diagonal opening to mountain layers |
| Aquarium | Close dark tank edge, one large warm jellyfish and smaller distant echoes |
| Darkroom | Enlarged descending pale prints above an angled dark workbench |
| Observatory | Large brass telescope crossing the star slit diagonally, enlarged chart desk |
| Bakery | Broad turned bread table against a close tall rack and cool dawn opening |
| Hammam | Enlarged turquoise basin, cropped marble ledge and pale floor diagonal |
| Airport | Opposing seat-bank diagonals, open illuminated floor and smaller far aircraft |
| Gallery | Enlarged diagonal vermilion bench and smaller painting displaced to the right |
| Lake | Oblique ochre bow, enlarged lotus bank and open water between them |

Desktop and portrait contact sheets were reviewed for all 37 scenes. Narrow canvases use limited authored gaze adjustments where the principal subject otherwise falls outside the crop. Still and Movement share the same arrangement; resetting the view returns to its authored composition.


## Spatial audit after the painting conversion — December 3, 2026

Reviewed all 37 scenes at the authored view, looking left and right, and looking down. The earlier mass rearrangements sometimes detached a subject from its support. The corrected layouts preserve complete assemblies and attachment points:

- Paris includes neighboring facades, a continuous pavement and the curb in the same transformed street group. The cyclist retains its event schedule.
- Train benches face across a supported table within one window bay; seat bases reach the floor and leave clearance around the table.
- Greenhouse pots retain their supporting benches, which now have legs. Pottery shelves stay against their wall and have vertical brackets.
- Rooftop laundry moves with its poles, pegs and drying line. The porch swing has a beam and supporting posts at its relocated suspension points. Darkroom prints meet their replacement drying cord.
- Washers form a connected row clear of the foreground bench. The basket stays on that bench. Cinema rows and aisle share the stage axis.
- Piano and stool remain on the jazz stage. Picnic canopy stays with its trunk. The Marrakech visiting pigeon follows the relocated fountain.
- Oaxaca doorway and vine stay against the wall. Hanoi tray stays on the balcony rail. Mumbai counter, canopy, packets, cords and poles move together.
- Pool bench legs reach the tabletop. The Buenos Aires instrument and adjacent chair travel with the table. Lisbon pigeonholes retain contact with their wall.
- Berlin DJ, booth and riser stay aligned. Car dashboard, gauges, wipers, wheel and pillars retain their shared frame. Observatory telescope points toward the slit. Gallery artwork, label and barrier move together; the umbrella follows the bench.

The sky is now a surrounding sphere rather than a finite plane, so turning the camera cannot expose rectangular backdrop edges. Other reviewed arrangements retained their existing geometry. Geometry regressions cover train clearance/support, the Paris block, drying-line attachment and sky coverage; the GPU interaction fixture checks camera history independently of the layouts.
