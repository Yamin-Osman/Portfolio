"""Convert a binary STL into the .mesh.json format the site's 3D viewer loads.

Usage:  python tools/stl_to_mesh.py path/to/part.stl assets/<project>/stl/
Needs:  pip install numpy
"""
import base64, json, os, struct, sys
import numpy as np

src, out_dir = sys.argv[1], sys.argv[2]
data = open(src, "rb").read()
n = struct.unpack("<I", data[80:84])[0]
if len(data) != 84 + n * 50:
    sys.exit("Not a binary STL. Re-export it from Inventor as binary.")
tri = np.frombuffer(data[84:], dtype=np.dtype([("n", "<f4", 3), ("v", "<f4", 9), ("a", "<u2")]), count=n)
positions = tri["v"].astype("<f4").reshape(-1)
name = os.path.splitext(os.path.basename(src))[0].lower()
out = os.path.join(out_dir, name + ".mesh.json")
with open(out, "w") as f:
    json.dump({"format": "float32-le positions, base64", "triangles": int(n),
               "positions": base64.b64encode(positions.tobytes()).decode()}, f)
print("wrote", out, n, "triangles")
