class_name Roofs
# Five Roofs, the dice game of the tavern. Only the rules, so they can be tested alone.
# Six dice, three rolls. Wood, stone and a hammer make a house. Two wheat stand for any one of them. Five houses win.
# A fox stays where it falls and can't be rolled again. One or two of them run to the other player and hide a die each, but three run off with your whole turn. A lantern keeps the next foxes away from you.
# The dice are honest: every face has the same chance for everybody, and nobody looks at your gold before they fall.
const FACES := ["wood", "stone", "wheat", "hammer", "lantern", "fox"]
const ICONS := {"wood": "wood", "stone": "stone", "wheat": "wheat", "hammer": "c_crafts", "lantern": "p_lantern", "fox": "f_fox"}
const WIN := 5
const NEED := ["wood", "stone", "hammer"]
# helpers come from buildings you own. Each helps once in a game
const HELPERS := {
	"carpenter": {"name": "The carpenter", "icon": "w_timberyard", "of": ["lumber", "sawmill", "timberyard", "forester"], "text": "Turns one die into wood."},
	"stonecutter": {"name": "The stonecutter's girl", "icon": "w_stonecutter", "of": ["quarry", "stonecutter", "sculptor"], "text": "Turns one die into stone."},
	"smith": {"name": "The smith", "icon": "w_sculptor", "of": ["smithy", "sculptor"], "text": "Turns one die into a hammer."},
	"baker": {"name": "The baker", "icon": "w_bakershouse", "of": ["bakery", "bakershouse", "millbakery", "gingerbread"], "text": "This turn a single wheat is enough."},
	"farmer": {"name": "The market woman", "icon": "w_farmersmarket", "of": ["veg", "farmstead", "farmersmarket"], "text": "Her dog chases the foxes away, and you get your dice back."},
	"fisher": {"name": "The old fisherman", "icon": "w_fisher", "of": ["fishing", "harbour", "piekitchen"], "text": "One more roll."}}
# who you play with. skill: how often they choose well; bet: the most they put into the bowl
const PEOPLE := {
	"fiddler": {"name": "The fiddler", "icon": "w_beergarden", "skill": .62, "bet": 50, "acorns": 1, "helpers": ["fisher"], "text": "Rolls first and thinks later.", "hello": "Sit down, sit down! I have a good feeling today. I always have a good feeling.", "win": "Ha! Did you see that? Again, again!", "lose": "Oh no, my supper! Well played. Don't tell the innkeeper."},
	"ilse": {"name": "Grandmother Ilse", "icon": "w_farmstead", "skill": .58, "bet": 80, "acorns": 1, "helpers": ["farmer"], "cheat": true, "text": "Would never cheat. Watch her hands.", "hello": "Oh, a game? I have nearly forgotten how it goes, my dear. Who begins?", "win": "Beginner's luck, my dear. Sixty years of it.", "lose": "My eyes are not what they were. Come here, take your acorn."},
	"captain": {"name": "The old captain", "icon": "w_harbour", "skill": .88, "bet": 150, "acorns": 2, "folk": "river", "helpers": ["fisher", "carpenter"], "text": "Has played on every river there is.", "hello": "I won this cap with dice, and lost a ship. So I am ahead.", "win": "The river gives, the river takes. Today it gives to me.", "lose": "Hm! You would do well on a boat."},
	"woodchild": {"name": "The mushroom child", "icon": "w_forest", "skill": .88, "bet": 150, "acorns": 2, "folk": "forest", "helpers": ["farmer", "carpenter"], "text": "The foxes are old friends.", "hello": "Do you have foxes here, too? Good. Then I am not alone.", "win": "The foxes say thank you!", "lose": "Oh! Can I at least pat the fox?"},
	"oldmountain": {"name": "The old man of the mountain", "icon": "w_mountain", "skill": .92, "bet": 400, "acorns": 3, "folk": "mountain", "helpers": ["stonecutter", "smith"], "text": "Forty winters, one hut, six dice.", "hello": "Up there we have snow, soup and dice. Guess what I am best at.", "win": "Soup for everybody! You pay.", "lose": "Forty winters... and then you come along. Good!"}}
const BETS := [10, 25, 50, 80, 150, 250, 400]
const ORDER := ["fiddler", "ilse", "captain", "woodchild", "oldmountain"]
var who := ""; var bet := 0; var turn := 0 # 0 is you, 1 is the other one
var houses := [0, 0]; var foxes := [0, 0]; var lantern := [false, false]; var helpers := [[], []] # foxes: how many wait for this player
var dice := []; var rolls := 0; var easy := false; var first := 0; var over := false; var winner := -1; var tricked := false
var r := RandomNumberGenerator.new()
func _init(who_: String, bet_: int, mine: Array, seed_ := -1) -> void:
	who = who_; bet = bet_; helpers = [mine.duplicate(), PEOPLE[who].helpers.duplicate()]
	if seed_ < 0: r.randomize()
	else: r.seed = seed_
	first = r.randi() % 2; turn = first; begin()
func begin() -> void: # a new turn: foxes take dice, unless there is light
	var n := 6
	if foxes[turn] > 0:
		if lantern[turn]: lantern[turn] = false; foxes[turn] = 0
		else: n -= mini(2, foxes[turn])
	dice = []; rolls = 3; easy = false
	for i in n: dice.append({"face": -1, "keep": false})
func roll() -> Array: # returns which dice fell
	if rolls <= 0 or over or dice.all(func(d): return d.keep or d.face == 5): return [] # nothing to roll: then it costs no roll
	rolls -= 1; var out := []
	for i in dice.size(): if not dice[i].keep and dice[i].face != 5: dice[i].face = r.randi() % 6; out.append(i)
	return out
func lost() -> bool: return tally(faces())[5] >= 3 # three foxes
func rolled() -> bool: return not dice.is_empty() and dice[0].face >= 0
func keep(i: int) -> void: if rolled() and rolls > 0 and dice[i].face != 5: dice[i].keep = not dice[i].keep
static func tally(l: Array) -> Array:
	var n := [0, 0, 0, 0, 0, 0]
	for f in l: if f >= 0: n[f] += 1
	return n
static func built(n: Array, light := false) -> int: # how many houses these dice make
	var any: int = n[2] if light else n[2] / 2; var k := 0
	while k < 2 and maxi(0, k + 1 - n[0]) + maxi(0, k + 1 - n[1]) + maxi(0, k + 1 - n[3]) <= any: k += 1
	return k
func faces() -> Array: return dice.map(func(d): return d.face)
func now() -> Dictionary: # what you would get if you stopped here
	var n := tally(faces()); if n[5] >= 3: return {"houses": 0, "lantern": false, "foxes": 0, "lost": true}
	return {"houses": mini(built(n, easy), WIN - houses[turn]), "lantern": n[4] > 0, "foxes": n[5], "lost": false}
func stop() -> Dictionary: # the end of a turn
	var q := now(); var other := 1 - turn; houses[turn] += q.houses; foxes[turn] = 0; q.who = turn; q.wind = false
	if q.lantern: lantern[turn] = true
	foxes[other] = mini(2, foxes[other] + q.foxes)
	if turn != first: # both have had the same number of turns
		if houses[0] >= WIN and houses[1] >= WIN: houses = [WIN - 1, WIN - 1]; q.wind = true # a gust of wind takes one roof from each, and on it goes
		elif houses[0] >= WIN or houses[1] >= WIN: over = true; winner = 0 if houses[0] >= WIN else 1
	turn = other; if not over: begin()
	q.over = over; return q
func can_help(k: String) -> String: # why this helper can't do anything right now
	if not k in helpers[turn]: return "Has helped already"
	if k == "farmer": return "" if dice.size() < 6 and rolls == 3 else "Only when a fox took your dice, before you roll"
	if not rolled(): return "Roll first"
	if lost(): return "The foxes have everything"
	if k == "fisher": return "" if rolls == 0 else "Only after your last roll"
	if k == "baker": return "" if not easy and tally(faces())[2] > 0 else "You need a wheat"
	return "" if spare(k) >= 0 else "Nothing to change"
func spare(k: String) -> int: # the die that you miss the least
	var to: int = {"carpenter": 0, "stonecutter": 1, "smith": 3}[k]; var best := -1; var top := -1.0; var had := built(tally(faces()), easy)
	for i in dice.size():
		if dice[i].face == to or dice[i].face == 5: continue
		var l := faces(); l[i] = to; var v := worth(tally(l), rolls) + (5.0 if built(tally(l), easy) > had else 0.0)
		if v > top: top = v; best = i
	return best
func help(k: String) -> int: # returns the die that changed, or -1
	if can_help(k) != "": return -2
	helpers[turn].erase(k)
	match k:
		"farmer":
			foxes[turn] = 0
			while dice.size() < 6: dice.append({"face": -1, "keep": false})
		"fisher": rolls += 1
		"baker": easy = true
		_: var i := spare(k); dice[i].face = {"carpenter": 0, "stonecutter": 1, "smith": 3}[k]; return i
	return -1
# ---- how the other one thinks
func worth(n: Array, left: int) -> float: # a feeling for how good these dice are
	if n[5] >= 3: return -6.0
	var k := built(n, easy); var need := 0.0; var any: int = n[2] if easy else n[2] / 2
	for f in [0, 1, 3]: need += minf(n[f], k + 1) - k
	var close := need + any + (.45 if n[2] % 2 and not easy else 0.0) # how near the next house is
	return k * 10.0 + (close * (1.0 + left * .9) if left > 0 and k < 2 else 0.0) + n[5] * (1.6 - left * .5) + minf(n[4], 1) * (1.4 if not lantern[turn] else .2)
func think() -> Dictionary: # {"do": "roll", "keep": [..]} or {"do": "stop"} or {"do": "help", "who": k}
	if not rolled(): return {"do": "help", "who": "farmer"} if can_help("farmer") == "" else {"do": "roll", "keep": []}
	var f := faces(); var n := tally(f); if n[5] >= 3: return {"do": "stop"}
	var got := built(n, easy)
	for k in helpers[turn]: # a helper comes when a house is only one die away
		if k in ["carpenter", "stonecutter", "smith"] and rolls == 0 and can_help(k) == "": var l := f.duplicate(); l[spare(k)] = {"carpenter": 0, "stonecutter": 1, "smith": 3}[k]; if built(tally(l), easy) > got: return {"do": "help", "who": k}
		if k == "baker" and rolls == 0 and can_help(k) == "" and built(n, true) > got: return {"do": "help", "who": k}
		if k == "fisher" and rolls == 0 and got == 0 and n[5] < 2 and can_help(k) == "": return {"do": "help", "who": k}
	if rolls == 0 or houses[turn] + got >= WIN or got >= 2: return {"do": "stop"}
	if turn == 1 and r.randf() > PEOPLE[who].skill: # a hasty move: keeps the obvious things, and never thinks of the foxes
		var some := []; var used := [0, 0, 0, 0, 0, 0]
		for i in f.size(): if f[i] in [0, 1, 3] and used[f[i]] < 2: used[f[i]] += 1; some.append(i)
		return {"do": "roll", "keep": some}
	var best := worth(n, 0); var out := []; var stop_ := true; var seen := {}
	for m in 1 << f.size(): # every way to keep some of them, each tried a few times in the head
		var left := []; var again := 0; var ok := true
		for i in f.size():
			if m & (1 << i): left.append(f[i])
			elif f[i] == 5: ok = false; break
			else: again += 1
		if not ok or again == 0: continue
		var key := left.duplicate(); key.sort(); if seen.has(key): continue
		seen[key] = true; var sum := 0.0; var base := tally(left)
		for t in 14:
			var q := base.duplicate(); for i in again: q[r.randi() % 6] += 1
			sum += worth(q, rolls - 1)
		if sum / 14 > best: best = sum / 14; stop_ = false; out = range(f.size()).filter(func(i): return m & (1 << i))
	return {"do": "stop"} if stop_ else {"do": "roll", "keep": out}
func act(q: Dictionary) -> Variant: # the thought becomes a move; for the tests, and for the other player
	match q.do:
		"help": return help(q.who)
		"stop": return stop()
	for i in dice.size(): dice[i].keep = rolled() and i in q.keep
	return roll()
func trick() -> int: # Grandmother Ilse turns a die once in a game, when it makes a house. Returns the die, or -1
	if tricked or turn != 1 or not PEOPLE[who].get("cheat", false) or rolls > 0 or not rolled() or lost(): return -1
	var had := built(tally(faces()), easy)
	for i in dice.size(): for f in [0, 1, 3] if dice[i].face != 5 else []: var l := faces(); var was: int = l[i]; l[i] = f; if built(tally(l), easy) > had: tricked = true; dice[i].was = was; dice[i].face = f; return i
	return -1
func caught(i: int) -> void: dice[i].face = dice[i].was; dice[i].erase("was") # you looked closely
