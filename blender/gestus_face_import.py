# Gestus – face CSV importer for Blender (3.0+)
# Install: Edit → Preferences → Add-ons → Install… → choose this file → enable "Gestus Face CSV".
# Use: select your mesh with ARKit-style shape keys (eyeBlinkLeft, jawOpen …),
#      File → Import → Gestus Face CSV (.csv)
#
# Gestus – Expressive motion capture in your pocket · Fabler & Fakta Studio

bl_info = {
    "name": "Gestus Face CSV",
    "author": "Fabler & Fakta Studio",
    "version": (1, 0, 0),
    "blender": (3, 0, 0),
    "location": "File > Import > Gestus Face CSV (.csv)",
    "description": "Keyframe ARKit-style shape keys from a Gestus face recording",
    "category": "Import-Export",
}

import csv
import math
import re

import bpy
from bpy.props import BoolProperty, IntProperty, StringProperty
from bpy_extras.io_utils import ImportHelper


def _norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


def _matches(shape_key, arkit):
    b, a = _norm(shape_key), _norm(arkit)
    if b == a or b.endswith(a):
        return True
    # eyeBlinkLeft -> eyeBlink_L style
    short = None
    if arkit.endswith("Left"):
        short = _norm(arkit[:-4]) + "l"
    elif arkit.endswith("Right"):
        short = _norm(arkit[:-5]) + "r"
    return short is not None and (b == short or b.endswith(short))


class GESTUS_OT_import_face_csv(bpy.types.Operator, ImportHelper):
    """Keyframe shape keys on the selected mesh from a Gestus face CSV"""
    bl_idname = "gestus.import_face_csv"
    bl_label = "Import Gestus Face CSV"
    bl_options = {"REGISTER", "UNDO"}

    filename_ext = ".csv"
    filter_glob: StringProperty(default="*.csv", options={"HIDDEN"})
    start_frame: IntProperty(name="Start frame", default=1)
    head_rotation: BoolProperty(
        name="Rotate head bone",
        description="Also key yaw/pitch/roll on a bone named 'head' in the mesh's armature (if found)",
        default=False,
    )

    def execute(self, context):
        obj = context.active_object
        if obj is None or obj.type != "MESH" or obj.data.shape_keys is None:
            self.report({"ERROR"}, "Select a mesh that has shape keys (e.g. eyeBlinkLeft, jawOpen).")
            return {"CANCELLED"}

        with open(self.filepath, newline="", encoding="utf-8") as fh:
            rows = list(csv.reader(fh))
        if len(rows) < 2 or rows[0][0] != "time":
            self.report({"ERROR"}, "This does not look like a Gestus face CSV.")
            return {"CANCELLED"}

        header = rows[0]
        data = [[float(x) for x in r] for r in rows[1:] if r]
        fps = context.scene.render.fps / context.scene.render.fps_base
        keys = obj.data.shape_keys.key_blocks

        # which CSV column drives which shape key(s)
        expr_cols = [i for i, h in enumerate(header) if i > 0 and not h.startswith("head")]
        links = []
        used = set()
        for kb in keys:
            if kb.name == "Basis" or kb == obj.data.shape_keys.reference_key:
                continue
            for i in expr_cols:
                if _matches(kb.name, header[i]):
                    links.append((kb, i))
                    used.add(header[i])
                    break
        if not links:
            self.report({"ERROR"}, "No ARKit-style shape keys found on the mesh (eyeBlinkLeft, jawOpen …).")
            return {"CANCELLED"}

        last_frame = self.start_frame
        for row in data:
            frame = self.start_frame + row[0] * fps
            last_frame = max(last_frame, frame)
            for kb, i in links:
                kb.value = max(0.0, min(1.0, row[i]))
                kb.keyframe_insert("value", frame=frame)

        if self.head_rotation and "headYaw" in header:
            arm = obj.find_armature()
            bone = None
            if arm:
                for b in arm.pose.bones:
                    if b.name.lower() in ("head", "j_bip_c_head", "mixamorig:head"):
                        bone = b
                        break
            if bone:
                iy, ip, ir = header.index("headYaw"), header.index("headPitch"), header.index("headRoll")
                bone.rotation_mode = "XYZ"
                for row in data:
                    frame = self.start_frame + row[0] * fps
                    bone.rotation_euler = (math.radians(-row[ip]), math.radians(row[iy]), math.radians(-row[ir]))
                    bone.keyframe_insert("rotation_euler", frame=frame)
            else:
                self.report({"WARNING"}, "No head bone found – head rotation skipped.")

        context.scene.frame_end = max(context.scene.frame_end, int(math.ceil(last_frame)))
        self.report({"INFO"}, f"Gestus: {len(used)} expressions → {len(links)} shape keys, {len(data)} frames.")
        return {"FINISHED"}


def _menu(self, context):
    self.layout.operator(GESTUS_OT_import_face_csv.bl_idname, text="Gestus Face CSV (.csv)")


def register():
    bpy.utils.register_class(GESTUS_OT_import_face_csv)
    bpy.types.TOPBAR_MT_file_import.append(_menu)


def unregister():
    bpy.types.TOPBAR_MT_file_import.remove(_menu)
    bpy.utils.unregister_class(GESTUS_OT_import_face_csv)


if __name__ == "__main__":
    register()
