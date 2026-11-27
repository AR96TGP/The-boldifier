# Joint positions (Blender coords: Z up, character faces -Y, +X = character's LEFT)
# Right-side values are given with negative X; left side is mirrored automatically.
TROOPER = dict(
    decimate=0.08,
    hips=(0,0.02,0.70), spine=(0,0.02,0.86), spine1=(0,0.02,1.02), spine2=(0,0.02,1.18),
    neck=(0,0.02,1.42), head=(0,0.02,1.50), headtop=(0,0.02,1.75),
    clav=(-0.03,0.02,1.37), shoulder=(-0.20,0.03,1.33), elbow=(-0.47,0.04,1.33), wrist=(-0.72,0.01,1.335),
    knuckle=(-0.84,0.0,1.335), fmid=(-0.88,0.0,1.335), ftip=(-0.925,0.0,1.335),
    thumb0=(-0.725,-0.035,1.315), thumb1=(-0.765,-0.075,1.305), thumbtip=(-0.80,-0.105,1.30),
    hip=(-0.10,0.02,0.66), knee=(-0.13,0.0,0.38), ankle=(-0.145,0.05,0.10), ball=(-0.165,-0.11,0.03), toe=(-0.17,-0.22,0.03),
)
ZOMBIE = dict(
    decimate=0.10,
    hips=(0,0.0,0.80), spine=(0,0.0,0.96), spine1=(0,0.0,1.12), spine2=(0,0.0,1.27),
    neck=(0,-0.03,1.48), head=(0,-0.05,1.56), headtop=(0,-0.05,1.80),
    clav=(-0.03,0.03,1.44), shoulder=(-0.17,0.05,1.415), elbow=(-0.43,0.05,1.41), wrist=(-0.68,0.0,1.40),
    knuckle=(-0.80,-0.05,1.39), fmid=(-0.85,-0.09,1.36), ftip=(-0.885,-0.13,1.33),
    thumb0=(-0.71,-0.04,1.37), thumb1=(-0.745,-0.09,1.35), thumbtip=(-0.78,-0.13,1.33),
    hip=(-0.10,0.0,0.80), knee=(-0.14,0.0,0.45), ankle=(-0.16,0.04,0.10), ball=(-0.20,-0.07,0.03), toe=(-0.22,-0.17,0.03),
)
