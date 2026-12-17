// Repack a small, public OpenFreeMap extract into WebKit Path2D data.
// Local x runs east, y runs south, in meters from Bedford Ave and N 7th St.
const fs = require('node:fs');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');
const { VectorTile } = require('@mapbox/vector-tile');
const Pbf = require('pbf');
const { cos, PI, asinh, tan, round, hypot, atan2 } = Math;
const lat = (40.7179 * PI) / 180,
  lon = -73.9574,
  scale = 8192;
const originX = ((lon + 180) / 360) * scale,
  originY = ((1 - asinh(tan(lat)) / PI) / 2) * scale;
const meters = (40075016.686 * cos(lat)) / scale;
const tiles = [],
  streetNames = [],
  anchors = new Map();

function roadLabel(name, kind, line) {
  if (!name || line.length < 2) return;
  const [x, y] = line[0],
    [a, b] = line.at(-1);
  const length = round(hypot(a - x, b - y));
  if (length < 120) return;
  const angle = (atan2(b - y, a - x) * 180) / PI;
  const text = name.replace(
    /\b(Avenue|Street|Boulevard|Place|Drive|Road|Parkway|Expressway)\b/g,
    (word) =>
      ({
        Avenue: 'Ave',
        Street: 'St',
        Boulevard: 'Blvd',
        Place: 'Pl',
        Drive: 'Dr',
        Road: 'Rd',
        Parkway: 'Pkwy',
        Expressway: 'Expy',
      })[word]
  );
  streetNames.push([
    text,
    round((x + a) / 2),
    round((y + b) / 2),
    round(angle > 90 ? angle - 180 : angle < -90 ? angle + 180 : angle),
    length,
    kind !== 'minor' ? 1 : 0,
  ]);
}
function drawKey(layer, kind, type) {
  if (layer === 'water' && !['swimming_pool', 'pond'].includes(kind)) return 'water';
  if (
    layer === 'park' ||
    layer === 'landcover' ||
    ['park', 'cemetery', 'pitch', 'playground', 'recreation_ground', 'grass'].includes(kind)
  )
    return 'parks';
  if (layer === 'building') return 'buildings';
  if (layer !== 'transportation') return null;
  if (type === 3) return ['bridge', 'pier'].includes(kind) ? 'piers' : null;
  if (['motorway', 'trunk'].includes(kind)) return 'highways';
  if (['tertiary', 'secondary', 'primary'].includes(kind)) return 'arteries';
  if (kind === 'minor') return 'streets';
  if (['rail', 'transit'].includes(kind)) return 'tracks';
  if (['service', 'path'].includes(kind)) return 'paths';
}
for (let x = 2410; x <= 2415; x++)
  for (let y = 3077; y <= 3082; y++) {
    const raw = fs.readFileSync(path.join(process.argv[2], x + '-' + y + '.pbf'));
    const { layers } = new VectorTile(new Pbf(raw[0] === 31 ? gunzipSync(raw) : raw));
    const tile = { x: round((x - originX) * meters), y: round((y - originY) * meters) };
    for (const layerName of [
      'water',
      'park',
      'landcover',
      'landuse',
      'building',
      'transportation',
      'transportation_name',
    ]) {
      const layer = layers[layerName];
      if (!layer) continue;
      for (let i = 0; i < layer.length; i++) {
        const f = layer.feature(i),
          kind = f.properties.class,
          key = drawKey(layerName, kind, f.type);
        if (!key && layerName !== 'transportation_name') continue;
        const rings = f
          .loadGeometry()
          .map((points) =>
            points.map((pt) => [
              round((x - originX + pt.x / layer.extent) * meters),
              round((y - originY + pt.y / layer.extent) * meters),
            ])
          );
        for (const ring of rings) {
          if (layerName === 'transportation_name') {
            roadLabel(f.properties.name, kind, ring);
            continue;
          }
          if (ring.length < 2) continue;
          if (key === 'buildings' && (Math.abs(ring[0][0]) > 3100 || Math.abs(ring[0][1]) > 3600))
            continue;
          if (key === 'streets' || key === 'arteries')
            for (const [a, b] of ring) {
              if (Math.abs(a) > 8600 || Math.abs(b) > 9000) continue;
              const cell = round(a / 65) + ',' + round(b / 65);
              if (!anchors.has(cell)) anchors.set(cell, [a, b]);
            }
          tile[key] =
            (tile[key] || '') +
            'M' +
            ring.map((pair) => pair.join(' ')).join(' ') +
            (f.type === 3 ? 'Z' : '');
        }
      }
    }
    tiles.push(tile);
  }
const data = {
  size: Math.ceil(meters),
  tiles,
  streetNames: streetNames.sort((a, b) => b[5] - a[5] || b[4] - a[4]),
  anchors: [...anchors.values()],
};
const copyright =
  '// OpenFreeMap · © OpenMapTiles · Data © OpenStreetMap contributors (ODbL 1.0). See docs/Assets.md.';
fs.writeFileSync(
  path.join(__dirname, '../Web/data/nyc.js'),
  copyright + '\nwindow.NYC=' + JSON.stringify(data) + ';\n'
);
console.log(
  tiles.length,
  'tiles,',
  streetNames.length,
  'street labels,',
  anchors.size,
  'street locations'
);
