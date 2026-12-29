// Expeditions from the Explorers' Guild: pay for the trip, answer four letters, and bring home something
// there is only one of. Letters wait for an answer as long as it takes, and nobody ever gets hurt:
// the worst that happens is that they turn round, and then the next try costs half.
import { DEF, RES_NAMES, WORTH, type Res, type ResKey } from './defs';
import type { World } from './world';

export interface Place {
  id: string; name: string; rank: number; gold: number; food: number;
  /** the building it unlocks: a rare thing from defs.ts */
  find: string;
  about: string;
  /** the last letter, just before the end */
  end: Letter;
}
export interface Letter {
  text: string;
  /** the safe way costs a little of something */
  safe: { label: string; pay: ResKey };
  /** the brave way is free, may find gold, and may cost them a heart */
  brave: { label: string; chance: number; win: string; lose: string };
}
export interface Trip {
  to: string; cost: number; hearts: number;
  /** letters answered so far, and which ones they send */
  leg: number; letters: number[];
  /** the day something happens next */
  next: number;
  /** a letter is waiting for an answer */
  open: boolean;
  gold: number;
  /** on the way home: with the find, or without it */
  home?: 'found' | 'lost';
}
export const LEGS = 4, HEARTS = 2, LEG_DAYS = 2;
/** the journey that can always be made again, once every place has been found */
export const BEYOND = 'beyond';

export const PLACES: Place[] = [
  { id: 'marsh', name: 'The Whispering Marsh', rank: 4, gold: 20000, food: 200, find: 'lily', about: 'Mist, frogs and lights that move. Everything grows there, and nobody knows why.',
    end: { text: 'The Frog King sits on the biggest lily we ever saw. He will give us one, but he wants a song or a feast.', safe: { label: 'Give a feast', pay: 'food' }, brave: { label: 'Sing for him', chance: 0.6, win: 'He cried! Then he gave us the lily and a chest from the bottom of the marsh.', lose: 'He covered his ears and dived under. We had to wait a long time.' } } },
  { id: 'mines', name: 'The Dwarf Mines', rank: 4, gold: 35000, food: 300, find: 'ember', about: 'Halls under the mountain, empty for a thousand years. Somebody forgot to blow out the light.',
    end: { text: 'We see the light! It hangs above an old bridge, and the bridge makes noises.', safe: { label: 'Mend the bridge', pay: 'planks' }, brave: { label: 'Run across', chance: 0.55, win: 'We ran like the wind! On the other side was a room full of coins.', lose: 'The bridge fell and we climbed out the long way. We are fine, but very dusty.' } } },
  { id: 'coast', name: 'The Pearl Coast', rank: 4, gold: 55000, food: 400, find: 'shell', about: 'White sand and warm water. At night the whole beach hums a tune.',
    end: { text: 'The singing shell lies in a cave that fills with water at high tide.', safe: { label: 'Buy a good boat', pay: 'gold' }, brave: { label: 'Swim for it', chance: 0.6, win: 'In and out before the tide! And the cave was full of pearls.', lose: 'The tide was faster. We sat on a rock until morning.' } } },
  { id: 'ash', name: 'The Ash Mountain', rank: 5, gold: 100000, food: 600, find: 'phoenix', about: 'A sleeping volcano. They say a bird of fire lives at the top, and that it is quite friendly.',
    end: { text: 'We found the nest. The phoenix is asleep on it, and it snores little flames.', safe: { label: 'Offer soft cloth', pay: 'cloth' }, brave: { label: 'Tiptoe closer', chance: 0.55, win: 'It opened one eye, moved over and pushed a golden egg shell to us!', lose: 'Somebody sneezed. It was not even angry, but our hats are gone.' } } },
  { id: 'ice', name: 'The Ice Palace', rank: 5, gold: 150000, food: 800, find: 'rose', about: 'Far in the north stands a palace of ice with one living flower inside.',
    end: { text: 'The palace door is frozen shut. We can see the rose through the ice.', safe: { label: 'Make a big fire', pay: 'wood' }, brave: { label: 'Slide down the roof', chance: 0.5, win: 'What a ride! We landed right in the treasure room.', lose: 'What a ride! We landed in the snow, on the wrong side.' } } },
  { id: 'library', name: 'The Lost Library', rank: 5, gold: 220000, food: 1000, find: 'owl', about: 'A city swallowed by the forest. One reading lamp still burns in the tallest tower.',
    end: { text: 'An old owl guards the last door. It asks a riddle, or a very good snack.', safe: { label: 'Bring fresh bread', pay: 'bread' }, brave: { label: 'Answer the riddle', chance: 0.55, win: 'The answer was a shadow! The owl laughed and wants to come home with us.', lose: 'It was not a potato. The owl let us think about it for a long time.' } } },
  { id: 'sky', name: 'The Sky Islands', rank: 6, gold: 350000, food: 1500, find: 'cloudspring', about: 'Islands that float above the clouds, with waterfalls that never reach the ground.',
    end: { text: 'The spring is on the highest island. There is a gap, and a wind that comes and goes.', safe: { label: 'Build a rope bridge', pay: 'planks' }, brave: { label: 'Jump with the wind', chance: 0.55, win: 'We flew! And we landed next to a skyship that somebody forgot.', lose: 'The wind changed its mind. We landed softly, one island lower.' } } },
  { id: 'peak', name: 'The Dragon Peak', rank: 6, gold: 500000, food: 2000, find: 'dragonstone', about: 'The oldest dragon of all sleeps on a hill of gold. It has not looked at its gold for years.',
    end: { text: 'The dragon is awake! It is lonely, and it would like to play a game.', safe: { label: 'Bring a mountain of meat', pay: 'meat' }, brave: { label: 'Play hide and seek', chance: 0.5, win: 'It counted to a hundred and never found us. It gave us gold for the fun!', lose: 'It found us at once. Every time. We played all night.' } } },
  { id: 'edge', name: 'The Edge of the World', rank: 6, gold: 800000, food: 3000, find: 'starwell', about: 'Here all maps end. Beyond the last stone wall there are only stars.',
    end: { text: 'There is a well full of stars. The keeper asks what we would give for it.', safe: { label: 'Give what is fair', pay: 'gold' }, brave: { label: 'Tell our story', chance: 0.6, win: 'We told about Hearthwood until the sun came up. The keeper gave us the well, and more.', lose: 'We fell asleep in the middle of the story. The keeper let us sleep.' } } },
];
export const BEYOND_PLACE: Place = { id: BEYOND, name: 'Beyond the Map', rank: 6, gold: 500000, food: 2000, find: 'star', about: 'There is nothing on the map here, so nobody knows what they will see. They always bring back a star.',
  end: { text: 'A star has fallen just ahead of us. It is still warm, and it is rolling away.', safe: { label: 'Weave a net', pay: 'cloth' }, brave: { label: 'Run after it', chance: 0.55, win: 'Got it! It rolled right into an old treasure chest.', lose: 'It is fast! We caught it in the end, all out of breath.' } } };

export const LETTERS: Letter[] = [
  { text: 'A wide river, and no bridge. The ferryman has a long beard and a long price list.', safe: { label: 'Pay the ferryman', pay: 'gold' }, brave: { label: 'Build a raft', chance: 0.65, win: 'It floats! On the way we fished out a bag of coins.', lose: 'It did not float. We are drying our socks.' } },
  { text: 'We met travellers who are lost and hungry. They look at our bags.', safe: { label: 'Share our food', pay: 'food' }, brave: { label: 'Guide them home', chance: 0.7, win: 'Their mother is a duchess! She thanked us with gold.', lose: 'It was a very long way. We are tired now.' } },
  { text: 'Two paths. One is long and safe. The other has a sign that says: Better not.', safe: { label: 'Take the long path', pay: 'food' }, brave: { label: 'Better not? We will!', chance: 0.55, win: 'The sign was there to hide a treasure!', lose: 'The sign was right.' } },
  { text: 'A storm is coming. There is an inn, and there is a cave.', safe: { label: 'Sleep at the inn', pay: 'gold' }, brave: { label: 'Go to the cave', chance: 0.6, win: 'Dry, warm, and with a smuggler chest at the back!', lose: 'A bear lives there. It snores. Nobody slept.' } },
  { text: 'Our cart broke a wheel in the middle of nowhere.', safe: { label: 'Send for good wood', pay: 'planks' }, brave: { label: 'Fix it with a shield', chance: 0.7, win: 'It rolls better than before, and under the cart we found old coins.', lose: 'It rolled. Downhill. Without us.' } },
  { text: 'A troll sits on the bridge and wants to be paid. He says stones taste best.', safe: { label: 'Bring him stones', pay: 'stone' }, brave: { label: 'Tell him a joke', chance: 0.6, win: 'He laughed so hard that he dropped his purse and said to keep it.', lose: 'He did not get it. We explained it for three hours.' } },
  { text: 'It is getting cold, and our coats are thin.', safe: { label: 'Send warm clothes', pay: 'cloth' }, brave: { label: 'Walk faster', chance: 0.6, win: 'We were so fast that we won a race in the next town!', lose: 'Now we are cold and tired.' } },
  { text: 'A fox stole our map. It sits there and waits.', safe: { label: 'Trade it for meat', pay: 'meat' }, brave: { label: 'Follow the fox', chance: 0.65, win: 'It led us to its den. It collects shiny things!', lose: 'It was only playing. We ran in circles all day.' } },
  { text: 'A village asks for help: their mill stands still.', safe: { label: 'Send tools and wood', pay: 'wood' }, brave: { label: 'Climb up and look', chance: 0.65, win: 'A goose had made her nest in it, on top of a pot of gold!', lose: 'It works again. It started while we were still up there.' } },
  { text: 'The night market has everything, even maps with secrets on them.', safe: { label: 'Buy a good map', pay: 'gold' }, brave: { label: 'Play for a map', chance: 0.5, win: 'We won the map, the table and the chairs. We sold the chairs.', lose: 'We won a spoon.' } },
  { text: 'Giant mushrooms block the road. They look delicious.', safe: { label: 'Ask for bread instead', pay: 'bread' }, brave: { label: 'Eat our way through', chance: 0.55, win: 'Delicious! And a gold ring in the biggest one.', lose: 'We were very small for a while. It is over now.' } },
  { text: 'A giant sleeps across the valley. His pockets are full.', safe: { label: 'Cut steps in the rock', pay: 'stone' }, brave: { label: 'Climb over him', chance: 0.5, win: 'He turned round, and his pockets were empty and ours were full.', lose: 'He turned round, and we were on the wrong side.' } },
];

export const placeOf = (id: string): Place => PLACES.find((p) => p.id === id) ?? BEYOND_PLACE;
/** the letter they are waiting to hear back about */
export const letterOf = (t: Trip): Letter => (t.leg >= LEGS - 1 ? placeOf(t.to).end : LETTERS[t.letters[t.leg] % LETTERS.length]);
/** what the trip costs now: half when they know the way, more every time beyond the map */
export function tripCost(w: World, p: Place): Partial<Res> {
  const k = (w.knows.includes(p.id) ? 0.5 : 1) * (p.id === BEYOND ? 1.25 ** Math.min(60, w.stars) : 1), round = (n: number) => { const s = n >= 1e6 ? 1e5 : n >= 1e5 ? 1e4 : 1000; return Math.round(n / s) * s; };
  return { gold: round(p.gold * k), food: Math.round(p.food * (w.knows.includes(p.id) ? 0.5 : 1)) };
}
export const isFound = (w: World, p: Place) => w.finds.includes(p.find);
/** all nine rare things are home: time for the stars */
export const mapDone = (w: World) => PLACES.every((p) => isFound(w, p));
export function tripProblem(w: World, p: Place): string | null {
  if (w.trip) return 'Your explorers are still away';
  if (!w.countActive('guild')) return 'You need an Explorers Guild with a road';
  if (p.rank > w.rank) return 'Too far for now';
  if (p.id === BEYOND ? !mapDone(w) : isFound(w, p)) return p.id === BEYOND ? 'Find all nine rare things first' : 'You have been there';
  return w.canAfford(tripCost(w, p)) ? null : 'Not enough to pay for it';
}
/** what the safe answer costs: about a twentieth of the trip, but never more goods than a town could have */
export function safeCost(w: World, t: Trip): Partial<Res> {
  const k = letterOf(t).safe.pay, v = k === 'gold' ? t.cost * 0.05 : Math.min(t.cost * 0.05, 200 + w.pop * 2) / WORTH[k]!;
  const s = v < 100 ? 5 : v < 1000 ? 10 : v < 10000 ? 100 : 500;
  return { [k]: Math.max(s, Math.round(v / s) * s) };
}
export const findName = (p: Place) => (p.id === BEYOND ? 'A Star' : DEF.get(p.find)!.name);
export const payName = (c: Partial<Res>) => (Object.keys(c) as ResKey[]).map((k) => `${c[k]!.toLocaleString('en-US')} ${RES_NAMES[k].toLowerCase()}`).join(', ');
