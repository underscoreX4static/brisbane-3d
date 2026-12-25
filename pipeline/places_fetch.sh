#!/bin/sh
# Downloads what places.py needs into data/. Run from the repository root (needs pyarrow and shapely).
set -e
export BBOX=153.0120,-27.4840,153.0450,-27.4520
mkdir -p data
for t in places/place buildings/building transportation/segment base/infrastructure; do python3 pipeline/ov.py $t; done
C=https://data.brisbane.qld.gov.au/api/explore/v2.1/catalog/datasets
for d in food-safety-permits public-art brisbane-bus-stops; do curl -sf "$C/$d/exports/json" -o data/$d.json; done
Q=https://spatial-gis.information.qld.gov.au/arcgis/rest/services/Structure/PhysicalInfrastructure/MapServer
for i in 20 30 60; do curl -sf "$Q/$i/query?where=1%3D1&geometry=$BBOX&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=*&f=geojson" -o data/qld_$i.json; done
