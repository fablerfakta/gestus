// Gestus importer for Unity – turns a .gestus.json take into a Humanoid .anim clip.
// Put this file in a folder named "Editor" in your project, e.g. Assets/Gestus/Editor/GestusImporter.cs
// Then open: Tools → Gestus → Import motion.
//
// Gestus – Expressive motion capture in your pocket · Fabler & Fakta Studio
#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEngine;

namespace FablerFakta.Gestus
{
    [Serializable]
    public class GestusTake
    {
        public string format;
        public int version;
        public string mode;       // "body", "upper" or "hands"
        public float[] hands;     // frameCount * 126: left hand 21*3 then right hand 21*3 (MediaPipe world coords)
        public string name;
        public float fps;
        public int frameCount;
        public float[] landmarks; // frameCount * 33 * 3, MediaPipe world coords (x right, y down, z away from camera)
        public float[] root;      // frameCount * 3, same coords, relative to first frame
        // face takes (format "gestus-face")
        public string[] names;    // ARKit blendshape names
        public float[] values;    // frameCount * names.Length, 0..1
        public float[] headYawPitchRoll;
    }

    public class GestusImporterWindow : EditorWindow
    {
        TextAsset takeFile;
        GameObject model;
        bool rootXZ = true;
        bool rootY = true;
        bool loop = false;

        [MenuItem("Tools/Gestus/Import motion (Importera rörelse)")]
        static void Open() { GetWindow<GestusImporterWindow>("Gestus"); }

        void OnGUI()
        {
            EditorGUILayout.Space();
            EditorGUILayout.LabelField("Gestus – Expressive motion capture", EditorStyles.boldLabel);
            EditorGUILayout.Space();
            takeFile = (TextAsset)EditorGUILayout.ObjectField("Take (.gestus.json)", takeFile, typeof(TextAsset), false);
            model = (GameObject)EditorGUILayout.ObjectField("Character", model, typeof(GameObject), true);
            rootXZ = EditorGUILayout.Toggle("Sideways travel", rootXZ);
            rootY = EditorGUILayout.Toggle("Up/down (jumps, crouching)", rootY);
            loop = EditorGUILayout.Toggle("Loop", loop);
            EditorGUILayout.Space();
            using (new EditorGUI.DisabledScope(takeFile == null || model == null))
            {
                if (GUILayout.Button("Create animation (Skapa animation)", GUILayout.Height(32)))
                {
                    try
                    {
                        string path = GestusConverter.CreateClip(takeFile, model, rootXZ, rootY, loop);
                        var clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(path);
                        EditorGUIUtility.PingObject(clip);
                        Selection.activeObject = clip;
                        Debug.Log("Gestus: created " + path);
                    }
                    catch (Exception e)
                    {
                        Debug.LogException(e);
                        EditorUtility.DisplayDialog("Gestus", e.Message, "OK");
                    }
                }
            }
            EditorGUILayout.Space();
            EditorGUILayout.HelpBox(
                "Body takes: the character must use a Humanoid rig (Rig → Animation Type: Humanoid). The clip works on any Humanoid character.\n" +
                "Face takes: the character needs blendshapes with ARKit names (eyeBlinkLeft, jawOpen …). Use the clip on a separate Animator layer for the face.\n" +
                "The new .anim is saved next to the take.\n\n" +
                "Kropp: Humanoid-rigg krävs. Ansikte: blendshapes med ARKit-namn krävs. Den nya .anim-filen sparas bredvid tagningen.",
                MessageType.Info);
        }
    }

    public static class GestusConverter
    {
        public static string CreateClip(TextAsset file, GameObject model, bool rootXZ, bool rootY, bool loop)
        {
            var take = JsonUtility.FromJson<GestusTake>(file.text);
            if (take != null && take.format == "gestus-face") return CreateFaceClip(file, take, model, loop);
            if (take == null || take.format != "gestus")
                throw new Exception("This file is not a Gestus take. / Filen är ingen Gestus-tagning.");
            int n = take.frameCount;
            string mode = string.IsNullOrEmpty(take.mode) ? "body" : take.mode;
            bool handsOnly = mode == "hands", upper = mode == "upper";
            bool hasHands = take.hands != null && take.hands.Length >= n * 126;
            if (n < 2 || take.fps <= 0 || (handsOnly ? !hasHands : (take.landmarks == null || take.landmarks.Length < n * 99)))
                throw new Exception("The take is empty or damaged. / Tagningen är tom eller skadad.");

            var inst = UnityEngine.Object.Instantiate(model);
            inst.hideFlags = HideFlags.HideAndDontSave;
            HumanPoseHandler handler = null;
            try
            {
                inst.transform.position = Vector3.zero;
                inst.transform.rotation = Quaternion.identity;
                var anim = inst.GetComponentInChildren<Animator>();
                if (anim == null || anim.avatar == null || !anim.avatar.isHuman)
                    throw new Exception("The character needs an Animator with a Humanoid avatar (Rig → Animation Type: Humanoid).\n" +
                                        "Figuren behöver en Animator med en Humanoid-avatar.");

                var rig = new GestusRig(anim);
                handler = new HumanPoseHandler(anim.avatar, anim.transform);
                var pose = new HumanPose();

                // scale person -> character by leg length
                Vector3[][] frames = null;
                float scale = 1f;
                if (!handsOnly)
                {
                    frames = new Vector3[n][];
                    for (int f = 0; f < n; f++) frames[f] = Points(take.landmarks, f);
                    float personLeg = Median(frames, P => ((P[23] - P[25]).magnitude + (P[25] - P[27]).magnitude +
                                                           (P[24] - P[26]).magnitude + (P[26] - P[28]).magnitude) * 0.5f);
                    scale = personLeg > 0.05f ? rig.RestLegLength / personLeg : 1f;
                }

                int mc = HumanTrait.MuscleCount;
                var muscles = new AnimationCurve[mc];
                for (int i = 0; i < mc; i++) muscles[i] = new AnimationCurve();
                var rootT = new[] { new AnimationCurve(), new AnimationCurve(), new AnimationCurve() };
                var rootQ = new[] { new AnimationCurve(), new AnimationCurve(), new AnimationCurve(), new AnimationCurve() };
                Quaternion prev = Quaternion.identity;

                for (int f = 0; f < n; f++)
                {
                    Vector3 r = Vector3.zero;
                    if (take.root != null && take.root.Length >= (f + 1) * 3)
                        r = ToUnity(take.root[f * 3], take.root[f * 3 + 1], take.root[f * 3 + 2]);
                    if (!rootXZ) { r.x = 0; r.z = 0; }
                    if (!rootY) r.y = 0;

                    if (handsOnly) rig.ResetPose();
                    else rig.Apply(frames[f], upper ? Vector3.zero : r * scale, upper);
                    if (hasHands)
                    {
                        rig.ApplyHand(0, HandPoints(take.hands, f, 0), !handsOnly);
                        rig.ApplyHand(1, HandPoints(take.hands, f, 1), !handsOnly);
                    }
                    handler.GetHumanPose(ref pose);

                    float time = f / take.fps;
                    for (int i = 0; i < mc; i++) muscles[i].AddKey(new Keyframe(time, pose.muscles[i]));
                    var bq = pose.bodyRotation;
                    if (f > 0 && Quaternion.Dot(prev, bq) < 0) bq = new Quaternion(-bq.x, -bq.y, -bq.z, -bq.w);
                    prev = bq;
                    rootT[0].AddKey(time, pose.bodyPosition.x);
                    rootT[1].AddKey(time, pose.bodyPosition.y);
                    rootT[2].AddKey(time, pose.bodyPosition.z);
                    rootQ[0].AddKey(time, bq.x);
                    rootQ[1].AddKey(time, bq.y);
                    rootQ[2].AddKey(time, bq.z);
                    rootQ[3].AddKey(time, bq.w);
                }

                var clip = new AnimationClip { frameRate = take.fps };
                for (int i = 0; i < mc; i++)
                {
                    string m = HumanTrait.MuscleName[i];
                    bool finger = IsFinger(m), leg = m.Contains("Leg") || m.Contains("Foot") || m.Contains("Toes");
                    if (handsOnly && !finger) continue;     // Hand Mode: fingers only
                    if (upper && leg) continue;              // Upper Body Mode: no legs
                    clip.SetCurve("", typeof(Animator), PropertyName(m), muscles[i]);
                }
                if (mode == "body")
                {
                    clip.SetCurve("", typeof(Animator), "RootT.x", rootT[0]);
                    clip.SetCurve("", typeof(Animator), "RootT.y", rootT[1]);
                    clip.SetCurve("", typeof(Animator), "RootT.z", rootT[2]);
                    clip.SetCurve("", typeof(Animator), "RootQ.x", rootQ[0]);
                    clip.SetCurve("", typeof(Animator), "RootQ.y", rootQ[1]);
                    clip.SetCurve("", typeof(Animator), "RootQ.z", rootQ[2]);
                    clip.SetCurve("", typeof(Animator), "RootQ.w", rootQ[3]);
                }

                var settings = AnimationUtility.GetAnimationClipSettings(clip);
                settings.loopTime = loop;
                AnimationUtility.SetAnimationClipSettings(clip, settings);
                return SaveClip(clip, file);
            }
            finally
            {
                handler?.Dispose();
                UnityEngine.Object.DestroyImmediate(inst);
            }
        }

        static string SaveClip(AnimationClip clip, TextAsset file)
        {
            string dir = Path.GetDirectoryName(AssetDatabase.GetAssetPath(file));
            string baseName = file.name.EndsWith(".gestus") ? file.name.Substring(0, file.name.Length - 7) : file.name;
            string path = AssetDatabase.GenerateUniqueAssetPath((dir + "/" + baseName + ".anim").Replace('\\', '/'));
            AssetDatabase.CreateAsset(clip, path);
            AssetDatabase.SaveAssets();
            return path;
        }

        // ---------- face: ARKit blendshapes -> SkinnedMeshRenderer blendShape curves ----------
        static string Norm(string s)
        {
            var sb = new System.Text.StringBuilder(s.Length);
            foreach (char c in s) if (char.IsLetterOrDigit(c)) sb.Append(char.ToLowerInvariant(c));
            return sb.ToString();
        }

        static bool Matches(string blendShape, string arkit)
        {
            string b = Norm(blendShape), a = Norm(arkit);
            if (b == a || b.EndsWith(a)) return true;
            // eyeBlinkLeft -> eyeBlink_L style
            string shortForm = arkit.EndsWith("Left") ? Norm(arkit.Substring(0, arkit.Length - 4)) + "l"
                             : arkit.EndsWith("Right") ? Norm(arkit.Substring(0, arkit.Length - 5)) + "r" : null;
            return shortForm != null && (b == shortForm || b.EndsWith(shortForm));
        }

        public static string CreateFaceClip(TextAsset file, GestusTake take, GameObject model, bool loop)
        {
            int n = take.frameCount, k = take.names?.Length ?? 0;
            if (n < 2 || k == 0 || take.values == null || take.values.Length < n * k || take.fps <= 0)
                throw new Exception("The face take is empty or damaged. / Ansiktstagningen är tom eller skadad.");

            var anim = model.GetComponentInChildren<Animator>();
            Transform root = anim != null ? anim.transform : model.transform;
            var clip = new AnimationClip { frameRate = take.fps };
            int matched = 0;
            var used = new HashSet<string>();
            foreach (var smr in model.GetComponentsInChildren<SkinnedMeshRenderer>(true))
            {
                var mesh = smr.sharedMesh;
                if (mesh == null || mesh.blendShapeCount == 0) continue;
                string path = AnimationUtility.CalculateTransformPath(smr.transform, root);
                for (int s = 0; s < mesh.blendShapeCount; s++)
                {
                    string bs = mesh.GetBlendShapeName(s);
                    int src = -1;
                    for (int j = 0; j < k; j++) if (Matches(bs, take.names[j])) { src = j; break; }
                    if (src < 0) continue;
                    var curve = new AnimationCurve();
                    for (int f = 0; f < n; f++) curve.AddKey(f / take.fps, take.values[f * k + src] * 100f);
                    clip.SetCurve(path, typeof(SkinnedMeshRenderer), "blendShape." + bs, curve);
                    matched++;
                    used.Add(take.names[src]);
                }
            }
            if (matched == 0)
                throw new Exception("No ARKit-style blendshapes (eyeBlinkLeft, jawOpen …) were found on the character.\n" +
                                    "Hittade inga blendshapes med ARKit-namn på figuren.");

            var settings = AnimationUtility.GetAnimationClipSettings(clip);
            settings.loopTime = loop;
            AnimationUtility.SetAnimationClipSettings(clip, settings);
            Debug.Log("Gestus: " + used.Count + " of " + k + " expressions matched (" + matched + " blendshape curves).");
            return SaveClip(clip, file);
        }

        // MediaPipe world -> Unity (left-handed, Y up, character facing +Z)
        public static Vector3 ToUnity(float x, float y, float z) { return new Vector3(-x, -y, -z); }

        static Vector3[] Points(float[] lm, int f)
        {
            var P = new Vector3[33];
            int o = f * 99;
            for (int i = 0; i < 33; i++) P[i] = ToUnity(lm[o + i * 3], lm[o + i * 3 + 1], lm[o + i * 3 + 2]);
            return P;
        }

        static Vector3[] HandPoints(float[] h, int f, int side)
        {
            var P = new Vector3[21];
            int o = f * 126 + side * 63;
            for (int i = 0; i < 21; i++) P[i] = ToUnity(h[o + i * 3], h[o + i * 3 + 1], h[o + i * 3 + 2]);
            return P;
        }

        static bool IsFinger(string muscle)
        {
            return muscle.Contains("Thumb") || muscle.Contains("Index") || muscle.Contains("Middle") || muscle.Contains("Ring") || muscle.Contains("Little");
        }

        static float Median(Vector3[][] frames, Func<Vector3[], float> fn)
        {
            var list = new List<float>(frames.Length);
            foreach (var P in frames) list.Add(fn(P));
            list.Sort();
            return list[list.Count / 2];
        }

        // Muscle names -> animation property names ("Left Thumb 1 Stretched" -> "LeftHand.Thumb.1 Stretched")
        static string PropertyName(string muscle)
        {
            string[] fingers = { "Thumb", "Index", "Middle", "Ring", "Little" };
            var parts = muscle.Split(' ');
            if (parts.Length >= 3 && (parts[0] == "Left" || parts[0] == "Right") && Array.IndexOf(fingers, parts[1]) >= 0)
                return parts[0] + "Hand." + parts[1] + "." + string.Join(" ", parts, 2, parts.Length - 2);
            return muscle;
        }
    }

    // Poses a Humanoid skeleton from 33 tracked points (Unity coords, hip-centred).
    public class GestusRig
    {
        readonly Transform hips, neck, head;
        readonly Transform[] spine;
        readonly Transform lUpArm, lLowArm, lHand, rUpArm, rLowArm, rHand;
        readonly Transform lUpLeg, lLowLeg, lFoot, rUpLeg, rLowLeg, rFoot;
        readonly Transform[] all;
        readonly Transform[] handBones = new Transform[2];
        readonly Transform[,,] fingers = new Transform[2, 5, 3]; // side, thumb..little, proximal..distal
        readonly Quaternion[] restHandFrame = new Quaternion[2];
        readonly bool[] hasFingers = new bool[2];
        static readonly int[,] FingerChain = { { 1, 2, 3, 4 }, { 5, 6, 7, 8 }, { 9, 10, 11, 12 }, { 13, 14, 15, 16 }, { 17, 18, 19, 20 } };
        readonly Vector3[] restLocalPos;
        readonly Quaternion[] restLocalRot;
        readonly Dictionary<Transform, Quaternion> restWorld = new Dictionary<Transform, Quaternion>();
        readonly Dictionary<Transform, Vector3> restDir = new Dictionary<Transform, Vector3>();
        readonly Vector3 restHipsPos;
        readonly Quaternion restHipsFrame, restChestFrame;
        public readonly float RestLegLength;

        static readonly Quaternion HeadPitchFix = Quaternion.AngleAxis(-10f, Vector3.right); // nose sits a little below the ears

        public GestusRig(Animator a)
        {
            Transform B(HumanBodyBones b) { return a.GetBoneTransform(b); }
            hips = B(HumanBodyBones.Hips);
            neck = B(HumanBodyBones.Neck);
            head = B(HumanBodyBones.Head);
            var chain = new List<Transform>();
            foreach (var b in new[] { HumanBodyBones.Spine, HumanBodyBones.Chest, HumanBodyBones.UpperChest })
            {
                var t = B(b);
                if (t != null) chain.Add(t);
            }
            spine = chain.ToArray();
            lUpArm = B(HumanBodyBones.LeftUpperArm); lLowArm = B(HumanBodyBones.LeftLowerArm); lHand = B(HumanBodyBones.LeftHand);
            rUpArm = B(HumanBodyBones.RightUpperArm); rLowArm = B(HumanBodyBones.RightLowerArm); rHand = B(HumanBodyBones.RightHand);
            lUpLeg = B(HumanBodyBones.LeftUpperLeg); lLowLeg = B(HumanBodyBones.LeftLowerLeg); lFoot = B(HumanBodyBones.LeftFoot);
            rUpLeg = B(HumanBodyBones.RightUpperLeg); rLowLeg = B(HumanBodyBones.RightLowerLeg); rFoot = B(HumanBodyBones.RightFoot);

            handBones[0] = lHand; handBones[1] = rHand;
            for (int side = 0; side < 2; side++)
            {
                int start = side == 0 ? (int)HumanBodyBones.LeftThumbProximal : (int)HumanBodyBones.RightThumbProximal;
                for (int k = 0; k < 5; k++)
                    for (int j = 0; j < 3; j++)
                        fingers[side, k, j] = B((HumanBodyBones)(start + k * 3 + j));
                var mid = fingers[side, 2, 0]; var idx = fingers[side, 1, 0]; var lit = fingers[side, 4, 0];
                hasFingers[side] = mid != null && idx != null && lit != null;
                if (hasFingers[side])
                    restHandFrame[side] = Quaternion.LookRotation(mid.position - handBones[side].position, idx.position - lit.position);
            }

            all = a.GetComponentsInChildren<Transform>(true);
            restLocalPos = new Vector3[all.Length];
            restLocalRot = new Quaternion[all.Length];
            for (int i = 0; i < all.Length; i++) { restLocalPos[i] = all[i].localPosition; restLocalRot[i] = all[i].localRotation; }

            foreach (var t in new[] { hips, neck, head, lUpArm, lLowArm, lHand, rUpArm, rLowArm, rHand, lUpLeg, lLowLeg, lFoot, rUpLeg, rLowLeg, rFoot })
                if (t != null) restWorld[t] = t.rotation;
            foreach (var t in spine) restWorld[t] = t.rotation;

            restDir[lUpArm] = lLowArm.position - lUpArm.position;
            restDir[rUpArm] = rLowArm.position - rUpArm.position;
            restDir[lLowArm] = lHand.position - lLowArm.position;
            restDir[rLowArm] = rHand.position - rLowArm.position;
            restDir[lUpLeg] = lLowLeg.position - lUpLeg.position;
            restDir[rUpLeg] = rLowLeg.position - rUpLeg.position;

            restHipsPos = hips.position;
            Vector3 up = (lUpArm.position + rUpArm.position) * 0.5f - hips.position;
            restHipsFrame = Torso(rUpLeg.position - lUpLeg.position, up);
            restChestFrame = Torso(rUpArm.position - lUpArm.position, up);
            RestLegLength = ((lUpLeg.position - lLowLeg.position).magnitude + (lLowLeg.position - lFoot.position).magnitude +
                             (rUpLeg.position - rLowLeg.position).magnitude + (rLowLeg.position - rFoot.position).magnitude) * 0.5f;
        }

        static Quaternion Torso(Vector3 right, Vector3 up) { return Quaternion.LookRotation(Vector3.Cross(right, up), up); }

        public void ResetPose()
        {
            for (int i = 0; i < all.Length; i++) { all[i].localPosition = restLocalPos[i]; all[i].localRotation = restLocalRot[i]; }
        }

        public void Apply(Vector3[] P, Vector3 rootOffset, bool upper = false)
        {
            ResetPose();
            hips.position = restHipsPos + rootOffset;

            Vector3 hipC = (P[23] + P[24]) * 0.5f, shC = (P[11] + P[12]) * 0.5f, earC = (P[7] + P[8]) * 0.5f;
            Vector3 up = shC - hipC;
            Quaternion dHips = upper ? Quaternion.identity : Torso(P[24] - P[23], up) * Quaternion.Inverse(restHipsFrame);
            Quaternion dChest = Torso(P[12] - P[11], up) * Quaternion.Inverse(restChestFrame);
            Vector3 f0 = P[0] - earC;
            Quaternion dHead = Quaternion.LookRotation(f0, Vector3.Cross(f0, P[8] - P[7])) * HeadPitchFix;

            hips.rotation = dHips * restWorld[hips];
            for (int i = 0; i < spine.Length; i++)
                spine[i].rotation = Quaternion.Slerp(dHips, dChest, (i + 1f) / spine.Length) * restWorld[spine[i]];
            if (neck != null) neck.rotation = Quaternion.Slerp(dChest, dHead, 0.5f) * restWorld[neck];
            if (head != null) head.rotation = dHead * restWorld[head];

            Limb(lUpArm, lLowArm, lHand, P[11], P[13], P[15], Vector3.forward, dChest);
            Limb(rUpArm, rLowArm, rHand, P[12], P[14], P[16], Vector3.forward, dChest);
            Hand(lHand, lLowArm, P[15], P[19], P[17]);
            Hand(rHand, rLowArm, P[16], P[20], P[18]);
            if (upper) return; // Upper Body Mode: legs stay in rest pose

            Limb(lUpLeg, lLowLeg, lFoot, P[23], P[25], P[27], Vector3.back, dHips);
            Limb(rUpLeg, rLowLeg, rFoot, P[24], P[26], P[28], Vector3.back, dHips);
            lFoot.rotation = Quaternion.LookRotation(P[31] - P[29], P[27] - P[29]) * restWorld[lFoot];
            rFoot.rotation = Quaternion.LookRotation(P[32] - P[30], P[28] - P[30]) * restWorld[rFoot];
        }

        void Limb(Transform upper, Transform lower, Transform end, Vector3 a, Vector3 b, Vector3 c, Vector3 restBend, Quaternion parentDelta)
        {
            Vector3 dirA = b - a, dirL = c - b;
            Vector3 bend = BendDir(dirA, dirL, parentDelta * restBend);
            Quaternion restFrame = Quaternion.LookRotation(restDir[upper], restBend);
            upper.rotation = Quaternion.LookRotation(dirA, bend) * Quaternion.Inverse(restFrame) * restWorld[upper];
            Vector3 cur = end.position - lower.position;
            lower.rotation = Quaternion.FromToRotation(cur, dirL) * lower.rotation;
        }

        // Pose the fingers (and optionally the wrist) from 21 hand points (Unity coords). side 0 = left, 1 = right.
        public void ApplyHand(int side, Vector3[] L, bool setWrist)
        {
            if (!hasFingers[side]) return;
            var hand = handBones[side];
            Quaternion tracked = Quaternion.LookRotation(L[9] - L[0], L[5] - L[17]);
            if (setWrist) hand.rotation = tracked * Quaternion.Inverse(restHandFrame[side]) * restWorld[hand];
            Quaternion current = Quaternion.LookRotation(fingers[side, 2, 0].position - hand.position,
                                                         fingers[side, 1, 0].position - fingers[side, 4, 0].position);
            Quaternion toAvatar = current * Quaternion.Inverse(tracked);
            for (int k = 0; k < 5; k++)
            {
                for (int j = 0; j < 3; j++)
                {
                    var bone = fingers[side, k, j];
                    if (bone == null) break;
                    Transform next = j < 2 ? fingers[side, k, j + 1] : null;
                    Vector3 cur;
                    if (next != null) cur = next.position - bone.position;
                    else if (bone.childCount > 0) cur = bone.GetChild(0).position - bone.position;
                    else if (j > 0 && fingers[side, k, j - 1] != null) cur = bone.position - fingers[side, k, j - 1].position;
                    else continue;
                    Vector3 target = toAvatar * (L[FingerChain[k, j + 1]] - L[FingerChain[k, j]]);
                    if (cur.sqrMagnitude < 1e-10f || target.sqrMagnitude < 1e-10f) continue;
                    bone.rotation = Quaternion.FromToRotation(cur, target) * bone.rotation;
                }
            }
        }

        void Hand(Transform hand, Transform lower, Vector3 wrist, Vector3 index, Vector3 pinky)
        {
            // direction: blend of forearm and hand (calmer wrist); twist: always from the hand itself
            Quaternion restFrame = Quaternion.LookRotation(restDir[lower], Vector3.forward);
            Vector3 fore = (hand.position - lower.position).normalized;
            Vector3 measured = ((index + pinky) * 0.5f - wrist).normalized;
            Vector3 dir = Vector3.Lerp(fore, measured, 0.6f).normalized;
            // if the knuckle line is (almost) along the hand, fall back to the hand's current side axis
            Vector3 side = Vector3.ProjectOnPlane((index - pinky).normalized, dir);
            Vector3 fb = Vector3.ProjectOnPlane(hand.rotation * Quaternion.Inverse(restWorld[hand]) * (restFrame * Vector3.up), dir).normalized;
            float w = Mathf.Clamp01((side.magnitude - 0.25f) / 0.35f);
            Vector3 sideMix = fb * (1f - w) + side.normalized * w;
            hand.rotation = Quaternion.LookRotation(dir, sideMix) * Quaternion.Inverse(restFrame) * restWorld[hand];
        }

        static Vector3 BendDir(Vector3 a, Vector3 l, Vector3 fallback)
        {
            Vector3 an = a.normalized, ln = l.normalized;
            Vector3 p = ln - an * Vector3.Dot(ln, an);
            float s = p.magnitude;
            Vector3 fb = (fallback - an * Vector3.Dot(fallback, an)).normalized;
            float w = Mathf.Clamp01((s - 0.05f) / 0.2f);
            Vector3 mix = fb * (1f - w) + (s > 1e-6f ? p / s : Vector3.zero) * w;
            return mix.sqrMagnitude > 1e-8f ? mix : fb;
        }
    }
}
#endif
