# Blender renders

These scripts rebuild `img/galaxy-spiral.jpg`, `img/galaxy-barred.jpg` and `img/accretion-disc.jpg`
with Blender's Cycles renderer (tested with Blender 5.3 as the `bpy` Python module: `pip install bpy`).

    cd tools/blender
    python3 galaxy.py galaxy_spiral.png 2 0.45 0 1 2048   # arms, pitch, bar, seed, size
    python3 galaxy.py galaxy_barred.png 2 0.5 1 4 2048
    python3 disc.py accretion_disc.png 2048

Each script builds a shader-node network on a flat emission plane and renders it from above.
Convert the PNGs to JPG and copy them into `img/`.
