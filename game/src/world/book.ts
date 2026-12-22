// The Village Book: what every building is, what it does and what to know about it, in plain words.
// Prices, amounts and upgrades are not written here: the page reads them from defs.ts and paths.ts,
// so they are always right. Numbers inside a sentence are worked out from the same data.
import {
  BUILDINGS, DEF, HOME_LEVELS, BREAD_PER_PERSON, FOOD_PER_PERSON, BELL_DAYS, TRADE_KEEP, TRADE_PER_DAY, DICE_ROLLS, WONDER_DAYS, LAWS, LAW_DAYS,
  DIET_JOY, PILGRIM_FOOD, BUILDER_DISCOUNT, type BuildingDef, type Category, type ResKey,
} from './defs';

export interface BookPage {
  /** what it is */
  is: string;
  /** what it does for the village */
  does: string;
  /** good to know: where to put it, what stops it, when it is worth it */
  tips: string[];
  /** other buildings it belongs with, and why */
  with: [string, string][];
  /** what it makes a day when that depends on the place */
  makes?: string;
}

const makes = (id: string, k: ResKey) => DEF.get(id)!.produces![k]!;
const uses = (id: string, k: ResKey) => DEF.get(id)!.consumes![k]!;
const feeds = (n: number) => Math.floor(n / FOOD_PER_PERSON);
const JOY = 'The bigger the village, the more nice places it needs to stay happy.';

export const BOOK: Record<string, BookPage> = {
  // ---------------------------------------------------------------- homes
  cottage: {
    is: 'A snug little home with a warm fire. Every villager you have lives in a home.',
    does: 'Brings people. They work in your buildings and pay taxes every day. A Cottage grows into a House and then a Manor by itself, when it has what it needs.',
    tips: ['Tap a home to see what it is still waiting for.', 'New people only move in while there is enough food.', 'A House without bread, or a Manor without cloth, pays less tax.', 'After Manor you pick its path yourself.'],
    with: [['well', 'To become a House'], ['market', 'To become a House'], ['bakery', 'Houses eat bread'], ['tavern', 'To become a Manor'], ['chapel', 'To become a Manor'], ['weaver', 'Manors wear cloth']],
  },
  courtyard: {
    is: 'A big family home around its own garden, for grandparents, cousins and a goose.',
    does: `The same as a Cottage, but for ${DEF.get('courtyard')!.housing} people at once. It grows into a Courtyard House and then an Estate.`,
    tips: ['It holds more people than four Cottages on the same land.', 'It counts as four homes when your village wants to become a Town or a City.', 'It needs the same things to grow as a Cottage, but more planks, stone and cloth.'],
    with: [['well', 'To grow the first time'], ['market', 'To grow the first time'], ['tavern', 'To become an Estate'], ['cottage', 'The small home']],
  },

  // ---------------------------------------------------------------- food
  veg: {
    is: 'Rows of cabbages, turnips and carrots, with a farmer who talks to them.',
    does: `Makes food, which everyone eats every day. In spring one farm feeds about ${feeds(makes('veg', 'food'))} people.`,
    tips: ['Best in summer, and very slow in winter. Save food in autumn.', 'A Greenhouse nearby takes winter away.', 'Farms get their workers before anyone else does.'],
    with: [['greenhouse', 'No more winter'], ['wizard', 'Grows faster nearby'], ['fishing', 'Food in winter'], ['cattle', 'Meat for a varied diet']],
  },
  fishing: {
    is: 'A small hut on a jetty, with nets drying in the wind.',
    does: `Makes food. It feeds about ${feeds(makes('fishing', 'food'))} people and needs only one worker.`,
    tips: ['It must stand right beside water, and it needs a road too.', 'Winter slows it down only a little, so a few huts carry you through the snow.'],
    with: [['veg', 'The main food'], ['cattle', 'Meat for a varied diet']],
  },
  farm: {
    is: 'Golden fields that move like the sea when the wind blows.',
    does: 'Makes wheat. Nobody eats wheat as it is: the Windmill turns it into flour for bread, and cows eat it too.',
    tips: ['Best in summer, and it almost stops in winter. Keep some wheat in store.', `One farm makes ${makes('farm', 'wheat')} wheat a day in spring. A Windmill uses ${uses('windmill', 'wheat')} and a Cattle Farm ${uses('cattle', 'wheat')}.`],
    with: [['windmill', 'Turns wheat into flour'], ['cattle', 'Cows eat wheat'], ['wizard', 'Grows faster nearby']],
  },
  windmill: {
    is: 'Four big sails and two heavy stones, turning from morning to night.',
    does: 'Grinds wheat into flour for the Bakery. It is the middle step on the way to bread.',
    tips: ['Without wheat it stands still.', `It makes ${makes('windmill', 'flour')} flour a day and a Bakery uses ${uses('bakery', 'flour')}, so two mills can feed three Bakeries.`],
    with: [['farm', 'Brings the wheat'], ['bakery', 'Bakes the flour']],
  },
  bakery: {
    is: 'The best smell in the village. The ovens are lit before the sun is up.',
    does: `Bakes bread from flour. Houses and Manors need it every day. One Bakery is enough for about ${Math.floor(makes('bakery', 'bread') / BREAD_PER_PERSON)} people who live in them.`,
    tips: ['No bread means no new Houses, and the ones you have pay only as much tax as a Cottage.', 'When other food runs out, people eat the spare bread.', 'If you see a bread bubble on homes, look for the missing step: wheat, flour or bread.'],
    with: [['farm', 'Step 1: wheat'], ['windmill', 'Step 2: flour'], ['cottage', 'Houses eat the bread']],
  },
  cattle: {
    is: 'Slow, friendly cows with bells around their necks.',
    does: `Turns wheat into meat, in every season. Meat together with vegetables or fish is a varied diet, which gives happiness +${DIET_JOY}.`,
    tips: ['The cows need wheat every day, so build a Wheat Farm first.', 'A bigger village needs more meat. The page of your Cattle Farm shows how much.'],
    with: [['farm', 'Wheat for the cows'], ['veg', 'The other half of the diet']],
  },
  greenhouse: {
    is: 'A little house of glass that is warm inside, even in the snow.',
    does: 'Keeps winter away from the Vegetable Farms around it. They keep growing as if it were spring.',
    tips: ['Put it in the middle of your Vegetable Farms, so it reaches as many as possible.', 'It does nothing for Wheat Farms.', 'Two of them on the same farm do not add up.'],
    with: [['veg', 'The farms it helps'], ['wizard', 'Also helps farms nearby']],
  },

  // ---------------------------------------------------------------- crafts
  lumber: {
    is: 'Woodcutters who gather fallen timber and know every tree by name.',
    does: 'Makes wood, which you need for almost every building.',
    tips: ['More trees within 3 tiles means more wood. With 8 trees it is as good as it gets.', 'They never cut your trees down. Plant new ones if there are too few.'],
    with: [['tree', 'More trees, more wood'], ['sawmill', 'Turns wood into planks']],
    makes: '3 to 7 wood',
  },
  quarry: {
    is: 'Strong arms, sharp chisels and a lot of dust.',
    does: 'Cuts stone from the rocks around it. You need stone for better buildings, upgrades and most of all for wonders.',
    tips: ['It must have boulders within 3 tiles, or it makes nothing.', 'More boulders means more stone. With 6 it is as good as it gets.', 'The boulders never run out. Just do not clear them away.'],
    with: [['alchemist', 'Turns stone into gold'], ['cathedral', 'Wonders need much stone']],
    makes: '2.5 to 5 stone',
  },
  sawmill: {
    is: 'A big round saw that sings all day.',
    does: 'Saws wood into planks. Homes need planks to grow, and so do most upgrades.',
    tips: ['It uses up your wood. If you run short of wood, build another Lumber Camp.'],
    with: [['lumber', 'Brings the wood'], ['cottage', 'Homes grow with planks']],
  },
  pasture: {
    is: 'Fluffy sheep on green grass. They look like small clouds.',
    does: 'Makes wool, for the Weaver only.',
    tips: ['One Sheep Pasture makes just enough wool for one Weaver.', 'It works the same in every season.'],
    with: [['weaver', 'Turns wool into cloth']],
  },
  weaver: {
    is: 'The loom goes clack, clack, clack, and out comes cloth in every colour.',
    does: `Turns wool into cloth. A House needs ${HOME_LEVELS[2].upgrade.cloth} cloth to become a Manor, and people in Manors use a little every day.`,
    tips: ['The best upgrades cost cloth too, so start early.', 'Without cloth, Manors pay less tax.'],
    with: [['pasture', 'Brings the wool'], ['cottage', 'Houses become Manors']],
  },
  alchemist: {
    is: 'Bubbling pots, green smoke and now and then a small bang.',
    does: 'Turns stone into gold, every day.',
    tips: ['It eats a lot of stone, so give it a Quarry of its own.', 'Good for a village that needs gold more than stone.'],
    with: [['quarry', 'Brings the stone'], ['library', 'Makes it work faster']],
  },

  // ---------------------------------------------------------------- village
  road: {
    is: 'Paths of earth that tie the village together.',
    does: 'People walk along them to work. Most buildings do nothing until a road touches them.',
    tips: ['Drag with one finger to draw a road.', 'A road over water becomes a bridge.', 'A road bubble over a building means it has no road.'],
    with: [['cottage', 'Needs a road'], ['fishing', 'Needs a road and water']],
  },
  well: {
    is: 'Cool, clear water, and the place where all the gossip starts.',
    does: 'Cottages need a well within reach to grow into Houses. It also makes people a little happier.',
    tips: ['Tap it to see how many tiles it reaches.', 'It needs no road and no workers, so it fits anywhere.'],
    with: [['cottage', 'Homes that need it'], ['market', 'Homes need this one too']],
  },
  market: {
    is: 'Colourful stalls where you can buy anything from apples to buttons.',
    does: 'Raises the taxes of the whole village. Cottages need one within reach to grow into Houses.',
    tips: ['Only your best 3 markets raise taxes. More than that is only for reach.', 'Put it in the middle of your homes, near a well.'],
    with: [['cottage', 'Homes that need it'], ['well', 'Homes need this one too'], ['trading', 'Sells what you have too much of']],
  },
  chapel: {
    is: 'The heart of the village, with a bell that everyone knows.',
    does: `Every ${BELL_DAYS} days the bell rings and the villagers give gold. If there is room in a home, a couple marries and settles down. Manors need a Chapel too, anywhere in the village.`,
    tips: ['More villagers give more gold.', 'You need only one.', 'There are no weddings while people are hungry.'],
    with: [['cottage', 'Room for new couples'], ['tavern', 'Manors need this one too']],
  },
  tavern: {
    is: 'A warm fire, cheerful songs and honey mead.',
    does: 'Makes people happy. Houses need one within reach to grow into Manors.',
    tips: [`Tap your Tavern to play dice for gold, up to ${DICE_ROLLS} times a day. You can lose too!`, 'From level 2 on, merchants and wizards visit twice as often.'],
    with: [['cottage', 'Homes that need it'], ['chapel', 'Manors need this one too']],
  },
  wizard: {
    is: 'Home of a kind old wizard who hums to the crops.',
    does: 'Vegetable and Wheat Farms around it grow faster. It also makes people happy.',
    tips: ['Put it between your farms, so it reaches as many as possible.', 'Two towers on the same farm do not add up: the best one counts.', 'It works together with a Greenhouse.'],
    with: [['veg', 'A farm it helps'], ['farm', 'A farm it helps'], ['greenhouse', 'Also helps farms nearby']],
  },
  grandhall: {
    is: 'The house with the biggest door, where the village is run.',
    does: 'Lets you pick one law for the whole village. It grows into a Town Hall and a City Hall, with more laws and more tax each time.',
    tips: [`You can change the law every ${LAW_DAYS} days.`, 'Every law gives something and takes something. Having no law is fine too.', ...LAWS.map((l) => `${l.name}: ${l.desc}`)],
    with: [['market', 'Also raises taxes']],
  },
  trading: {
    is: 'Carts, crates and a man who can count very fast.',
    does: 'Sells what you have too much of, a little every day.',
    tips: ['Tap it to choose what it may sell.', `It always leaves you ${TRADE_KEEP} of everything, and food, meat and bread for 14 days.`, `It sells up to ${TRADE_PER_DAY} of each good a day. Cloth pays best.`],
    with: [['weaver', 'Cloth pays best'], ['market', "The Merchants' Guild raises its prices"]],
  },
  builder: {
    is: 'Master builders who waste nothing, not even a nail.',
    does: `Every building and every upgrade costs ${Math.round((1 - BUILDER_DISCOUNT) * 100)}% less.`,
    tips: ['Build it before you spend a lot on upgrades or wonders.', 'You need only one.'],
    with: [['cathedral', 'Wonders cost less too'], ['grandhall', 'So do its upgrades']],
  },
  library: {
    is: 'Shelves full of old books and one very sleepy cat.',
    does: 'All your workshops work faster: wood, stone, planks, flour, bread, wool, cloth and gold.',
    tips: ['It helps the whole village, so it can stand anywhere.', 'You need only one.', 'The more workshops you have, the more it is worth.'],
    with: [['sawmill', 'A workshop it helps'], ['bakery', 'A workshop it helps'], ['alchemist', 'A workshop it helps']],
  },

  // ---------------------------------------------------------------- wonders
  cathedral: {
    is: 'Twin spires that can be seen from three valleys away.',
    does: `Pilgrims bring ${PILGRIM_FOOD} food every day. Happiness goes up by 20 and never falls below 70.`,
    tips: ['It does nothing until all stages are finished.', `Each stage takes ${WONDER_DAYS} days to build.`, 'Good for a city that is short of food or not very happy.'],
    with: [['quarry', 'It needs very much stone'], ['builder', 'Makes it cheaper']],
  },
  castle: {
    is: 'Thick walls, four towers and a throne. The king himself moves in.',
    does: 'All running costs are 40% lower. When bandits rob a caravan, the king\'s guards save half of the gold.',
    tips: ['It does nothing until all stages are finished.', `Each stage takes ${WONDER_DAYS} days to build.`, 'Good for a big city that pays a lot to keep going.'],
    with: [['quarry', 'It needs very much stone'], ['builder', 'Makes it cheaper']],
  },
  eldertree: {
    is: 'A tree older than the forest itself, full of little lights.',
    does: 'Vegetable, Wheat and Cattle Farms make 20% more, and winter does not slow them down any more.',
    tips: ['It does nothing until all stages are finished.', `Each stage takes ${WONDER_DAYS} days to build.`, 'It asks for wheat and bread, so fill your stores first.'],
    with: [['farm', 'It needs very much wheat'], ['bakery', 'It needs bread'], ['builder', 'Makes it cheaper']],
  },

  // ---------------------------------------------------------------- decor
  tree: {
    is: 'A young oak with a lot of growing to do.',
    does: 'Lumber Camps within 3 tiles make more wood.',
    tips: ['Plant them close around your Lumber Camps.', 'They are pretty too, but they do not make people happier.'],
    with: [['lumber', 'More trees, more wood']],
  },
  garden: {
    is: 'Flowers in every colour. The bees like it too.',
    does: 'Makes people a little happier, and it is cheap.',
    tips: ['It works anywhere: it needs no road and no workers.', JOY],
    with: [['lantern', 'Even cheaper'], ['fountain', 'Much happier people']],
  },
  lantern: {
    is: 'A cosy spot to sit and watch the village go by.',
    does: 'Makes people a tiny bit happier.',
    tips: ['It works anywhere: it needs no road and no workers.', JOY],
    with: [['garden', 'A bit more happiness']],
  },
  shrine: {
    is: 'A mossy old stone. Some say it glows softly at dusk.',
    does: 'Makes people happier.',
    tips: ['It works anywhere: it needs no road and no workers.', JOY],
    with: [['garden', 'Cheaper'], ['fountain', 'Happier still']],
  },
  fountain: {
    is: 'Carved stone and splashing water. Children fish the coins out again.',
    does: 'Makes people much happier for such a small spot.',
    tips: ['It works anywhere: it needs no road and no workers.', JOY],
    with: [['statue', 'The happiest decoration'], ['well', 'Can become a Bath House']],
  },
  statue: {
    is: 'A bronze statue of the founder of Hearthwood. It looks a little like you.',
    does: 'Makes people very happy: more than any other decoration.',
    tips: ['It works anywhere: it needs no road and no workers.', JOY],
    with: [['fountain', 'Cheaper'], ['tavern', 'Its Theatre makes people happiest of all']],
  },
};

/** the chapter a building is in: the book has no tools, so the road sits with the village buildings */
export const chapterOf = (d: BuildingDef): Category => (d.id === 'road' ? 'civic' : d.category);
/** everything in the book, in the order you turn the pages */
export const bookPages = (chapter?: Category): BuildingDef[] => {
  const order: Category[] = ['homes', 'food', 'industry', 'civic', 'wonder', 'decor'];
  return BUILDINGS.filter((d) => BOOK[d.id] && (!chapter || chapterOf(d) === chapter)).sort((a, b) => order.indexOf(chapterOf(a)) - order.indexOf(chapterOf(b)));
};
