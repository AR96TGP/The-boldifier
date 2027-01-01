# Puts the saved villages of the robot together for the review build: python3 pack.py <folder with step0.json ...> ; README.md says how they are made
import json, sys, os
src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "villages")
# file, name, what it is good for, picture, how many recipes it knows (the robot learns too many, and then nothing is left to find)
L = [("step0", "Camp", "The very beginning: a tent and a fire", "camp_1", 0),
 ("step1", "Settlement", "The first well, and a quarry", "p_settlement", 0),
 ("step2", "Hamlet", "Saving for the Village Hall", "p_hamlet", 0),
 ("step3", "Village", "Joining homes, bread, laws, decorations", "hall_1", 0),
 ("step4", "Market Village", "The port, the scout, the recipe book", "market_1", 0),
 ("step5", "Town", "The tavern, guests, recipes and journeys", "hall_2", 2),
 ("step6", "Great Town", "Land under the clouds, the way to a City Hall", "p_greattown", 4),
 ("step7", "City", "The river and forest people live here, the mountain people can still be won", "hall_3", 5),
 ("before8", "City, just before the Kingdom", "Fill the chest in the City Hall, then build the palace", "hall_3", 8),
 ("step8", "Kingdom", "Canals, houses of any shape, royal decorations", "hall_4", 8),
 ("before9", "Kingdom, just before the Empire", "Fill the chest in the palace, and watch the marble run", "hall_4", 14),
 ("step9", "Empire", "All three peoples live here. Everything new is still to discover", "p_empire", 14),
 ("levels", "A small city on three levels", "Streets above the streets, and every empire building is open", "floor_1", 99)]
FILL = {"before8": {"gold": 32000, "wood": 14000, "stone": 9000, "planks": 6000}, "before9": {"gold": 130000, "wood": 52000, "stone": 33000, "planks": 17000}}
for i, (f, name, text, pic, pages) in enumerate(L, 1):
    d = json.load(open(f"{src}/{f}.json"))
    if f == "before9": # the last people came together with the finished wonder, so this is the Empire's first moment, one phase back
        was = d; d = json.load(open(f"{src}/step9.json")); d["phase"] = 8
        for k in ("tasks", "open", "known", "unseen", "seen", "safe", "glad"): d[k] = was[k]
    if "before" in d: # the robot played with unlimited goods
        b = d.pop("before"); d["res"].update(b["res"]); d["safe"].update(b["safe"]); d["treasure"].update(b["treasure"]); d["acorns"] = b["acorns"]
    known = [k for k, n in d["book"].items() if n == 2]
    for k in known[pages:]: del d["book"][k]; d["found"].pop(k, None)
    d["clock"] = .12 if f == "step0" else .3 # a sunny morning
    if f in FILL: # the chest is half empty, and the stores have what is missing
        for k in d["safe"]: d["safe"][k] = round(d["safe"][k] * .5)
        for k, n in FILL[f].items(): d["res"][k] = max(d["res"][k], n)
    json.dump(d, open(f"{out}/{i}.json", "w"), separators=(",", ":"))
json.dump([[n, t, p] for _, n, t, p, _ in L], open(f"{out}/list.json", "w"), indent=1)
