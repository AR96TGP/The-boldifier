class_name Guide
# The guide: every page has one picture, three steps, one thing that is good to know, and a button that takes you there.
# A page only appears once the village has the thing it explains (see `has`). The pictures are made by tests/pages.gd.
# id: [chapter, from which phase, title, what it is, three steps, good to know, pages that go with it]
const ALL := {
	"around": ["First steps", 0, "Looking around", "Move over your land and see it from every side.", ["Hold the left button and pull the map.", "Hold the right button to turn the view. The Home key turns it back.", "Roll the wheel to come closer or go away."], "All keys are in the Settings, under Mouse and keys.", ["roads"]],
	"roads": ["First steps", 0, "Roads", "Homes, farms and workshops need a road beside them.", ["Under Roads & Tools, choose the road and click where it begins.", "Move the mouse. A straight line follows, and every click makes a corner.", "Press Build to confirm all of it."], "You don't hold the button while you draw. The R key takes a road into your hand.", ["homes", "streets"]],
	"homes": ["First steps", 0, "Homes and people", "People come by themselves when there is a place for them.", ["Build a House beside a road.", "Have enough food. One Vegetable Farm feeds 24 people.", "Keep happiness at 40 or more."], "Nobody leaves at once when something is missing. You have time to mend it.", ["work", "happy"]],
	"steps": ["First steps", 0, "From Camp to Empire", "Every step needs people, happiness and a full chest.", ["Click the goal at the top left to see what the next step needs.", "The chest saves by itself: a tenth of your taxes and of your wood goes in.", "You can also put in something of your own."], "Goals count in any order, and nothing runs out of time.", ["work", "help"]],
	"help": ["First steps", 0, "Helping people", "Every new building begins with somebody who needs you.", ["Click the face over a building, or the line at the top left.", "Read what they need. You do it with your own hands.", "When it is done, you can build something new."], "Nobody gets angry when you let them wait.", ["evening", "steps"]],
	"work": ["Your people", 0, "Work and taxes", "One worker feeds a family of four.", ["Build farms and workshops. They all need workers.", "Families with work pay taxes. Families without work pay none.", "Click the bar at the top to see your village in numbers."], "Happy people pay much more.", ["happy", "stores"]],
	"happy": ["Your people", 0, "Happiness", "It decides who moves in, and how much they pay.", ["Click the bar at the top to see what makes people happy or sad.", "Build a well, gardens and other nice places.", "People get used to them. Sweep, paint and plant, and they are new again."], "Below 40, nobody new moves in.", ["evening", "deco"]],
	"evening": ["Your people", 3, "Evening wishes", "Some people ask for a happy evening.", ["Look at the wish. It says how much happiness they need.", "Every happy moment between sunset and midnight counts.", "When it adds up to two minutes, they are content."], "A sad moment only pauses it, and the next evening goes on where this one stopped.", ["happy", "help"]],
	"stores": ["Your people", 2, "Stores and barns", "When your stores are full, nobody makes more.", ["Look at the goods in the bar. It says so when one of them is full.", "Build a Barn. It gives room for 260 more of everything.", "A Market also buys what you don't need."], "A full store loses nothing. It only waits for room.", ["work"]],
	"laws": ["Your people", 3, "Laws", "Every law gives something, and takes something.", ["Open your hall, or press H.", "Read both sides of a law.", "Press Use. You can stop it again whenever you like."], "A bigger hall can have more laws at the same time.", ["happy"]],
	"places": ["Building better", 1, "Good places", "Four buildings make more where nature helps them.", ["Take a Windmill, a Fishing Hut, a Lumber Camp or a Stone Quarry into your hand.", "Carry it over your land. Wind, water, trees and rocks help.", "Put it down where the words turn green. It makes up to a quarter more."], "No place ever makes less than normal, so build where you like.", ["work"]],
	"join": ["Building better", 3, "Joining houses", "Up to four houses grow into one home.", ["Hold one house beside another and click.", "Try the shapes that fit.", "Confirm, and from then on it is one home."], "A joined home can still grow and move, but it can't be split again.", ["stories", "any"]],
	"stories": ["Building better", 3, "Higher homes", "A home grows when the right things stand close to it.", ["Click the home. It says what the next story needs.", "A second story needs a well nearby, a third one a market, a fourth one a tavern.", "Add the story with the button."], "The third story comes with the Town, and the fourth one with the City.", ["join"]],
	"deco": ["Building better", 3, "Decorations", "Small things that make people smile.", ["Open Decorate and take something into your hand.", "Put it wherever you like. R turns it.", "Click it later to move it, or to take it away."], "Ten different things make people happier than ten of the same.", ["streets", "happy"]],
	"streets": ["Building better", 3, "Streets and festivals", "Roads grow into streets and squares by themselves.", ["Two roads side by side become a main street.", "Three side by side become a square. Click it to plan a festival.", "Put different decorations around it, and the festival gets more stars."], "A festival begins in the evening.", ["roads", "deco"]],
	"dice": ["Building better", 3, "Five Roofs", "A dice game in the tavern, for gold and lucky acorns.", ["Click a tavern and sit down.", "Choose who you play against and how much gold you bet.", "Winners also get lucky acorns, for things you can't buy with gold."], "The dice are honest. And you never have to play.", ["happy"]],
	"book": ["Far away", 4, "The recipe book", "Two different buildings can become a new one.", ["Read a riddle, and hold one building beside another. If they belong together, they glow.", "Somebody comes with a wish. Help them.", "Now hold the two beside each other again, and join them."], "The book never forgets what you have found.", ["help"]],
	"boat": ["Far away", 4, "Boats and friends", "Other people live up the river, and even further away.", ["Build a Port at the river and send a boat.", "Soon a guest visits you in the evening. Look what they like.", "On far journeys a letter comes, and you decide what they do."], "When guests become friends, they bring new buildings with them.", ["land"]],
	"land": ["Far away", 4, "New land", "Twelve places are waiting under the clouds.", ["Click the clouds and send the scout.", "Help whoever lives there.", "Pay once, and all that land is yours."], "Every place also has a small gift for you, and it stays.", ["boat", "help"]],
	"wonder": ["Far away", 7, "Wonders", "The biggest buildings of all, in three steps.", ["Open your City Hall and choose The wonders.", "The safe pays for them, and for some you need treasures from journeys.", "The builders do one step a day."], "Each wonder comes from one of your neighbours.", ["boat"]],
	"any": ["Kingdom", 8, "Houses of any shape", "Draw a big house, piece by piece.", ["Under Homes, choose the Big House.", "Draw one rectangle after another, and choose how high it gets.", "Press Build. The countdown over the house says how long it takes."], "Finish now makes it ready at once, for gold. And a house may hang over a street, like a gate.", ["join", "floors"]],
	"canals": ["Kingdom", 8, "Canals", "A canal is as good as a road.", ["Under Roads & Tools, choose the canal.", "Draw it like a road, anywhere on your land.", "If you close it into a ring, the spring disappears and the water stays."], "Its edges change by themselves with what stands beside them.", ["roads"]],
	"floors": ["Empire", 9, "Stone floors", "Build on your flat roofs, just like on the grass.", ["Click a house with a flat roof. It has to be four blocks wide.", "Order a stone floor.", "It is ready after a minute. Then build on it: homes, roads and gardens."], "There can be up to three levels. What carries something can't be moved.", ["stairs", "any"]],
	"stairs": ["Empire", 9, "Stairs and levels", "Roads climb by themselves, and you choose how high you look.", ["Draw a road towards a floor, and it makes its own stairs.", "A Floor in the Air goes from one floor to another.", "Choose Top, Middle or Ground in the corner. Everything above turns to glass."], "Hold V to see the ground for a moment.", ["floors"]]}
static func has(g: Node, t: String) -> bool: # is this page in the guide already?
	var v: Village = g.v; var from: int = ALL[t][1]
	if v == null or g.slot == 0: return from == 0 # nobody has a village yet
	match t:
		"laws", "join": return v.rank >= 1
		"dice": return v.opened("tavern")
		"book": return v.has_book()
		"stairs": return v.may_climb()
	return v.phase >= from
static func pages(g: Node) -> Array: return ALL.keys().filter(func(t): return has(g, t))
static func about(t: String) -> String: # the page for somebody who asks you for something
	if t in Defs.RECIPES: return "book"
	if t.begins_with("find_"): return "land"
	return {"evening": "evening", "fill": "stores", "seek": "places" if t == "windmill" else "help"}.get(Efforts.ALL[t].kind, "floors" if t == "floor" else "boat" if t == "port" else "help")
static func ask(ui: UI, f: Control, t: String, again: Callable) -> void: # the small button under somebody's words
	if not ui.g.opt.help: return
	if not has(ui.g, t): t = "help"
	var b := ui.but("How does this work?", func(): show(ui, t, again), "brown", 17); f.add_child(ui.low(b))
static func is_open(ui: UI) -> bool: return ui.page != null and ui.page.has_meta("guide")
static var _last := "around"; static var _rolled := 0 # the page you read last, and how far the list is rolled
static func show(ui: UI, t := "", from := Callable()) -> void:
	var g := ui.g; var l := pages(g); if t == "": t = _last
	if not t in l: t = l[0]
	_last = t; var i := l.find(t); var real: bool = g.v != null and g.slot > 0; if real: g.v.seen["guide_" + t] = true
	var go := func(k: String): show(ui, k, from)
	var b := ui.open("Guide", 1290, from if from.is_valid() else (ui.close if g.running else g.to_start)); ui.page.set_meta("guide", t); var h := ui.row(20); b.add_child(h)
	# the list
	var sc := ScrollContainer.new(); sc.custom_minimum_size = Vector2(262, 690); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; h.add_child(sc); _thin(ui, sc.get_v_scroll_bar()); var li := ui.wide(ui.col(2)); sc.add_child(li); var chapter := ""; var here: Button
	for k in l:
		if ALL[k][0] != chapter:
			if chapter != "": li.add_child(ui.gap(5))
			chapter = ALL[k][0]; li.add_child(ui.lab("  " + chapter, 18, UI.GOLD, ui.bold))
		var e := Settings.entry(ui, ALL[k][2], go.bind(k), k == t, 36, 19); li.add_child(e); if k == t: here = e
		if real and ALL[k][1] > 0 and ALL[k][1] == g.v.phase and not g.v.seen.has("guide_" + k): ui.bubble(e, "!", -4, 4)
	if l.size() < ALL.size(): li.add_child(ui.gap(4)); li.add_child(ui.para("  More pages come as your village grows.", 16, UI.SOFT))
	_roll(ui, sc, here)
	# the page
	h.add_child(ui.rule(true)); var q: Array = ALL[t]; var c := ui.col(11); c.custom_minimum_size = Vector2(900, 690); h.add_child(c); var top := ui.col(-2); c.add_child(top); top.add_child(ui.head(q[2], 32)); top.add_child(ui.para(q[3], 21, UI.SOFT))
	var frame := PanelContainer.new(); var s := ui.box(Color(.05, .03, .02, .6), 10, 2, UI.BRASS, 2); frame.add_theme_stylebox_override("panel", s); var p := TextureRect.new(); var file := "res://guide/%s.jpg" % t
	if ResourceLoader.exists(file): p.texture = load(file)
	p.custom_minimum_size = Vector2(896, 336); p.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; p.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; p.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; frame.add_child(p); c.add_child(frame)
	var three := ui.row(22); c.add_child(three)
	for n in 3:
		var x := ui.wide(ui.row(11)); x.size_flags_stretch_ratio = 1; x.custom_minimum_size.x = 285; three.add_child(x); var dot := PanelContainer.new(); dot.add_theme_stylebox_override("panel", ui.box(Color(.80, .55, .20, .9), 17, 0, UI.GOLD, 1)); dot.custom_minimum_size = Vector2(34, 34); dot.size_flags_vertical = Control.SIZE_SHRINK_BEGIN; var num := ui.mid(ui.lab(str(n + 1), 20, UI.INK, ui.textb)); num.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; dot.add_child(num); x.add_child(dot); var words := ui.wide(ui.para(q[4][n], 20)); words.size_flags_vertical = Control.SIZE_SHRINK_BEGIN; x.add_child(words)
	c.add_child(ui.fact("star", q[5], UI.GOOD)); c.add_child(ui.fill()); var f := ui.row(10); c.add_child(f)
	var act := _act(ui, t) if real else []
	if not act.is_empty(): f.add_child(ui.but(act[0], func(): _there(ui, act[1]), "green", 21))
	var also := (q[6] as Array).filter(func(k): return k in l)
	if not also.is_empty(): f.add_child(ui.gap(4)); f.add_child(ui.low(ui.lab("See also", 18, UI.SOFT)))
	for k in also: f.add_child(ui.low(ui.but(ALL[k][2], go.bind(k), "brown", 17)))
	f.add_child(ui.fill())
	if i > 0: f.add_child(ui.low(ui.but("Back", go.bind(l[i - 1]), "brown", 18)))
	if i < l.size() - 1: f.add_child(ui.low(ui.but("Next", go.bind(l[i + 1]), "brown", 18)))
static func _roll(ui: UI, sc: ScrollContainer, here: Button) -> void: # the list stays where it was, and the page you read is always in sight
	sc.get_v_scroll_bar().value_changed.connect(func(x): if sc.has_meta("on"): _rolled = int(x))
	for n in 2: await ui.get_tree().process_frame
	if not is_instance_valid(sc): return
	sc.scroll_vertical = _rolled; sc.set_meta("on", true); sc.ensure_control_visible(here)
static func _thin(ui: UI, s: VScrollBar) -> void:
	s.custom_minimum_size.x = 9; var t := ui.box(Color(.05, .03, .02, .5), 4); t.content_margin_left = 4; t.content_margin_right = 4; s.add_theme_stylebox_override("scroll", t); for q in ["grabber", "grabber_highlight", "grabber_pressed"]: s.add_theme_stylebox_override(q, ui.box(Color(UI.BRASS, .8 if q == "grabber" else 1.0), 4))
static func _there(ui: UI, f: Callable) -> void:
	if ui.g.running: ui.close()
	else: ui.g.resume()
	f.call()
static func _shelf(ui: UI, tab: String, k := "") -> void:
	ui.close_talk(); ui.g.start_building(); ui.cat = tab; ui.g.picked = ""
	if k != "": ui.g.pick(k)
	else: ui.g.pick("")
static func _look(ui: UI, o: Dictionary, near := 8.0) -> void: ui.g.view.goto = View.middle(o); ui.g.view.zoom = minf(ui.g.view.zoom, near)
static func _nearest(g: Node, f: Callable) -> Dictionary: # the closest building that fits
	var l: Array = g.v.b.values().filter(f); l.sort_custom(func(a, b): return View.middle(a).distance_squared_to(g.view.goto) < View.middle(b).distance_squared_to(g.view.goto)); return l[0] if not l.is_empty() else {}
static func _act(ui: UI, t: String) -> Array: # [what the button says, what it does], or [] when there is nothing to show right now
	var g := ui.g; var v: Village = g.v; var home := func(o): return o.type == "house"
	match t:
		"roads": return ["Draw a road", func(): _shelf(ui, "tools", "road")]
		"homes":
			var o := _nearest(g, home); if o.is_empty(): return ["Build a House", func(): _shelf(ui, "homes", "house")]
			return ["Show a home", func(): _look(ui, o); ui.building(o)]
		"steps": return ["Open my chest" if v.rank == 0 else "Open my hall", ui.hall]
		"laws": return ["Open my hall", ui.hall]
		"help", "evening":
			for k in v.tasks: if Efforts.open(v, k) and (t == "help" or Efforts.ALL[k].kind == "evening"): return ["Show who waits" if t == "help" else "Show this wish", func(): ui.talk_effort(k)]
			if t == "help": for k in v.quests: return ["Show who waits", func(): ui.talk_wish(k)]
		"work", "stores": return ["Show my village in numbers", ui.village_page]
		"happy": return ["Show what makes them happy", ui.village_page]
		"places":
			for k in ["windmill", "fishing", "quarry", "lumber"]: if v.opened(k): return ["Show a good place for a " + Defs.B[k].name, func(): _shelf(ui, Defs.B[k].cat, k); _good_place(g, k)]
		"join": return ["Take a House", func(): _shelf(ui, "homes", "house")]
		"stories":
			var o := _nearest(g, func(o): return o.type == "house" and v.why_no_story(o) == ""); if not o.is_empty(): return ["Show a home that can grow", func(): _look(ui, o); ui.building(o)]
			var any := _nearest(g, home); if not any.is_empty(): return ["Show a home", func(): _look(ui, any); ui.building(any)]
		"deco": return ["Open Decorate", func(): _shelf(ui, "deco")]
		"streets":
			for n in Defs.MAP * Defs.MAP: if v.road[n] and v.lane(n % Defs.MAP, n / Defs.MAP) == 2: var at := Vector2i(n % Defs.MAP, n / Defs.MAP); return ["Show my square", func(): g.view.goto = View.spot(at.x + .5, at.y + .5); ui.square(at)]
			return ["Draw a road", func(): _shelf(ui, "tools", "road")]
		"dice": var o := _nearest(g, func(o): return o.type == "tavern"); if not o.is_empty(): return ["Go to my tavern", func(): _look(ui, o); ui.building(o)]
		"book": return ["Open my book", ui.recipes]
		"boat": if not v.the("port").is_empty(): return ["Go to my port", ui.port]
		"land": return ["Open my map", ui.land_map]
		"wonder": if v.rank >= 3: return ["Show the wonders", func(): ui._at_wonders = true; ui.hall()]
		"any": return ["Draw a Big House", func(): g.start_draft("big")]
		"canals": return ["Draw a canal", func(): _shelf(ui, "tools", "canal")]
		"floors", "stairs":
			var o := _nearest(g, func(o): return Blocks.parts(o) and (o.has("floor") or t == "floors" and not Blocks.flat(Blocks.cells(o)).is_empty())); if not o.is_empty(): return ["Show a stone floor" if o.has("floor") else "Show a flat roof", func(): _look(ui, o, 10.0); ui.building(o)]
	return []
static func _good_place(g: Node, k: String) -> void: # the map moves to where this building helps most
	var v: Village = g.v; var best := {}; var top := -1.0
	for y in range(0, Defs.MAP, 2): for x in range(0, Defs.MAP, 2):
		if not v.owns(x, y): continue
		for turn in (4 if Defs.B[k].get("water", false) else 1):
			var o := v.fresh(k, x, y, turn); if v.fits(o) != "": continue
			var n := Efforts.bonus(v, o) - View.middle(o).distance_to(g.view.goto) * .0005; if n > top: top = n; best = o
	if best.is_empty(): return
	g.view.goto = View.middle(best); g.view.zoom = minf(g.view.zoom, 9.0)
