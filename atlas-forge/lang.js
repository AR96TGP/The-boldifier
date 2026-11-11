// Naming languages. Each nation gets its own language: a sound inventory and
// a handful of favourite endings drawn from a language family, so places in
// one country sound related and differ from the neighbours.
(function (root) {
  'use strict';
  const sp = (s) => s.split(' ');
  const pick = (r, a) => a[(r() * a.length) | 0];
  const cap = (s) => s.replace(/(^|[\s\-'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

  // on: syllable onsets, nu: vowels, co: codas, suf: endings by kind of feature
  const FAM = {
    anglo: { label: 'English-like', on: sp('b br c ch cl cr d dr f fl g gr h k l m n p pr r s sh st sw t th tr w wh'), nu: sp('a e i o u ea oo ai ee ou'), co: sp('n r l d t s m ck rd ld nd st th ng x'), codaP: 0.6, syl: [1, 1, 2],
      suf: { place: sp('ton ford bury wick ham by thorpe stead worth ley mere minster bridge holm dale combe hurst field wood gate mouth well den'), river: sp('e ey wen burn ow er'), region: sp('shire land ia mark wold'), mount: sp('fell pike tor edge') }, pre: ['Great ', 'Little ', 'Old ', 'New ', 'Kings ', 'Market ', 'St. '], preP: 0.1 },
    nordic: { label: 'Nordic', on: sp('bj d f fj g gr h hj k kn l m n r s sk sn st sv t th tr v'), nu: sp('a e i o u y ø å æ ei au'), co: sp('r n l k rn ld nd rg lm ng s'), codaP: 0.55, syl: [1, 1, 2],
      suf: { place: sp('vik heim by stad fjord nes dal borg havn ey holm strand gard lund'), river: sp('å elv a'), region: sp('mark land heim rike'), mount: sp('fjell tind berg horn') }, pre: ['Nord', 'Stor', 'Ny'], preP: 0.08 },
    slavic: { label: 'Slavic', on: sp('b br ch d dr g gr k kr l m n p pr r s sl st sv t tr v vl z zh zd'), nu: sp('a e i o u y ie'), co: sp('v n r k l sk m ch d'), codaP: 0.45, syl: [1, 2, 2],
      suf: { place: sp('grad ovo ice sk ov in no ets pol gorod nik ava itsa'), river: sp('a va ina itsa'), region: sp('ia ovia ska zemia'), mount: sp('gora vrh planina') }, pre: ['Novi ', 'Stari ', 'Veliki '], preP: 0.1 },
    latin: { label: 'Latin', on: sp('b c cl d f fl g gr l m n p pl pr qu r s st t tr v'), nu: sp('a e i o u ae au ia'), co: sp('n r s l m x nt'), codaP: 0.35, syl: [1, 2, 2],
      suf: { place: sp('ium ia um ona entum ica ara ana ula ensis ae'), river: sp('us is a o'), region: sp('ia ania itania ica'), mount: sp('mons ina') }, pre: ['Nova ', 'Castra ', 'Porta ', 'Aquae '], preP: 0.12 },
    greek: { label: 'Greek', on: sp('th ph ch k kl kr d l m n p pr s st t tr x z h'), nu: sp('a e i o y ai eu ou'), co: sp('s n r x'), codaP: 0.3, syl: [1, 2, 2],
      suf: { place: sp('os polis ene ai eia ion ippa assos andria on'), river: sp('os as on'), region: sp('ia is ike'), mount: sp('os oros') }, pre: ['Nea ', 'Palaio '], preP: 0.08 },
    arabic: { label: 'Arabic', on: sp('b d f gh h j k kh l m n q r s sh t w z y dh'), nu: sp('a i u aa ii uu ai'), co: sp('b d f h l m n r s t q sh'), codaP: 0.5, syl: [1, 2, 2],
      suf: { place: sp('abad iyah a un an ah at im'), river: sp('a an'), region: sp('istan iyah ia'), mount: sp('ar an') }, pre: ['Al-', 'Bab ', 'Dar ', 'Qasr ', 'Ras ', 'Bir ', 'Tel '], preP: 0.38 },
    celtic: { label: 'Celtic', on: sp('b bl br c cl d dr f g gl gw ll m n p r rh s t tr'), nu: sp('a e i o u y ae wy ei aw'), co: sp('n r l dd th ch m s nn rn'), codaP: 0.55, syl: [1, 1, 2],
      suf: { place: sp('more dun glen ach ness mor wyn an ey ock'), river: sp('wy on ey'), region: sp('edd an ia og'), mount: sp('ben mynydd') }, pre: ['Aber', 'Llan', 'Dun ', 'Kil', 'Inver', 'Glen ', 'Ban'], preP: 0.3 },
    germanic: { label: 'Germanic', on: sp('b bl br d dr f fr g gr h k kl kr l m n pf r s sch schw st t tr w z'), nu: sp('a e i o u au ei ie ö ü'), co: sp('n r l ch ck ld nd rg tz lz ng s'), codaP: 0.6, syl: [1, 1, 2],
      suf: { place: sp('burg berg dorf heim stadt furt hausen bach feld au wald brück ingen'), river: sp('ach e er'), region: sp('mark land reich en'), mount: sp('berg horn spitze kogel') }, pre: ['Ober', 'Unter', 'Neu', 'Alt', 'Bad '], preP: 0.14 },
    iberian: { label: 'Iberian', on: sp('b br c ch d f g gr j l ll m n p pr r s t tr v z'), nu: sp('a e i o u ue ia io'), co: sp('n r s l z'), codaP: 0.3, syl: [1, 2, 2],
      suf: { place: sp('a o as os ena ada illa ejo ona ar ales ique'), river: sp('o a ana'), region: sp('ia ana ura'), mount: sp('a al') }, pre: ['San ', 'Santa ', 'Villa', 'Puerto ', 'El ', 'La ', 'Monte '], preP: 0.3 },
    egyptian: { label: 'Nile-land', on: sp('kh m n p r s sh t th h b d k w'), nu: sp('a e u i o'), co: sp('t n r s k f p m'), codaP: 0.55, syl: [1, 2],
      suf: { place: sp('et amun hotep is ur akh nefer u'), river: sp('eru u'), region: sp('et u'), mount: sp('et ur') }, pre: ['Per-', 'Men-', 'Kar-'], preP: 0.22 },
    persian: { label: 'Persian', on: sp('b d f g h j k kh m n p r s sh t z v'), nu: sp('a i u e aa'), co: sp('r n d sh z m st'), codaP: 0.5, syl: [1, 2],
      suf: { place: sp('abad shahr gan an stan kand pur'), river: sp('rud ab'), region: sp('stan an ia'), mount: sp('kuh dagh') }, pre: [], preP: 0 },
    polynesian: { label: 'Island tongue', on: sp('h k l m n p t w f v ng'), nu: sp('a e i o u ai ao au oa ua'), co: [], codaP: 0, syl: [2, 2, 3],
      suf: { place: sp('a i u nui loa tea roa'), river: sp('wai a'), region: sp('nui a'), mount: sp('mauna a') }, pre: ['Te ', 'Ka', 'Wai', 'Mau', 'Hana'], preP: 0.25, sufP: 0.4 },
    elvish: { label: 'Elvish', on: sp('l m n r s th v f g gl c el il ael cael'), nu: sp('a e i o ae ie ia ui ea'), co: sp('l n r th s nd ll'), codaP: 0.4, syl: [1, 2],
      suf: { place: sp('dor wen thil ion eth oria iel ond ador ira as lond mir rien'), river: sp('uin ir wen duin'), region: sp('ion dor ia eth'), mount: sp('orod ras amon') }, pre: [], preP: 0 },
    dwarvish: { label: 'Dwarvish', on: sp('b d dr g gr k kh kr m n r th thr z kaz'), nu: sp('a o u i ar or'), co: sp('k r m n d g rn rk zd'), codaP: 0.7, syl: [1, 1, 2],
      suf: { place: sp('dum heim grim hold bar gund zar rak gard'), river: sp('ak ur'), region: sp('hold rim gard'), mount: sp('zund gund') }, pre: ['Khaz-', 'Bar-'], preP: 0.15 },
    orcish: { label: 'Orcish', on: sp('g gr gh k kr m n r sh sk z zg ur dr b'), nu: sp('a u o'), co: sp('g k sh z r zg rk kh m'), codaP: 0.75, syl: [1, 1, 2],
      suf: { place: sp('gash dur mog nak ruk zag goth burz'), river: sp('ug ash'), region: sp('gor mok'), mount: sp('gund rok') }, pre: [], preP: 0 },
    alienA: { label: 'Click-speech', on: sp("x z q k kth vr t'k zh ts qr"), nu: sp('a aa i y u o'), co: sp('x k q th zz n'), codaP: 0.5, syl: [1, 2], join: "'", joinP: 0.35,
      suf: { place: sp('thar lix zun vok yx tek ith'), river: sp('ix aq'), region: sp('ax ith'), mount: sp('ok ix') }, pre: [], preP: 0, numP: 0.12 },
    alienB: { label: 'Long-vowel song', on: sp('l m n v y w h s'), nu: sp('aa ii uu ee oo ai ua io'), co: sp('n l m h'), codaP: 0.25, syl: [2, 2, 3],
      suf: { place: sp('aal uun ari oph ii ua'), river: sp('uu ia'), region: sp('aan ui'), mount: sp('oom aa') }, pre: [], preP: 0, sufP: 0.5 },
    alienC: { label: 'Hiss-tongue', on: sp('ss sh zz th f s x h hs'), nu: sp('i e y a'), co: sp('ss x th sh k'), codaP: 0.6, syl: [1, 2], join: '-', joinP: 0.2,
      suf: { place: sp('iss eth ix ash ys'), river: sp('iss'), region: sp('eth ys'), mount: sp('ax') }, pre: [], preP: 0, numP: 0.18 },
    // compound families glue two plain words together
    common: { label: 'Common speech', compound: true, A: sp('Silver Raven Storm Dragon Shadow Moon Star Frost Iron Elder Thorn Mist Gold Ember Wolf Ash Sun Winter Dusk Glimmer Oak Stone Briar Wyrm'),
      B: { place: sp('fall hold keep spire haven reach watch gate crest vale mere wood peak hollow barrow shade brook helm'), river: sp('run water brook flow'), region: sp('mark reach vale march'), mount: sp('peak horn crown tooth') } },
    pirate: { label: "Sailors' cant", compound: true, A: sp('Skull Rum Cutlass Barnacle Driftwood Gallows Coral Parrot Kraken Doubloon Saltwater Blackwater Shark Mermaid Bones Gunpowder Lantern Anchor Siren Cannon Pearl Turtle Mango Hangman Jolly Scurvy'),
      B: { place: ['', ' Rock', ' Tooth', 'mouth', ' Spit', ' Cove', ' Key', ' Point', ' Haven'], river: [' Creek', ' Run'], region: ['', ' Reach'], mount: [' Peak', ' Tooth'] } },
    waste: { label: 'Scrap-talk', compound: true, A: sp('Rust Ash Scrap Dust Glow Rad Bone Cinder Toxic Junk Dead Ruin Salt Burnt Iron Static Rot Slag Grit Smog Hollow Tin'),
      B: { place: sp('town ville yard hole pit heap haven gate flats springs creek stop dome camp fort water ridge'), river: sp('wash creek drain'), region: sp('land reach belt'), mount: sp('ridge heap top') } },
  };

  const POOLS = {
    modern: sp('anglo iberian germanic slavic nordic latin arabic celtic'),
    medieval: sp('anglo nordic celtic germanic slavic latin'),
    fantasy: sp('elvish dwarvish common orcish celtic nordic anglo'),
    ancient: sp('latin greek egyptian persian arabic'),
    alien: sp('alienA alienB alienC'),
    pirate: sp('iberian pirate anglo polynesian'),
    wasteland: sp('waste anglo waste iberian'),
  };

  const isV = (ch) => 'aeiouyøåæöüāēīōū'.includes(ch);
  // keep words pronounceable: no long consonant pile-ups or vowel strings
  const tidy = (s) => s.replace(/(.)\1\1+/g, '$1$1').replace(/''+/g, "'").replace(/^['-]|['-]$/g, '')
    .replace(/([^aeiouyøåæöü'\- ]{3})[^aeiouyøåæöü'\- ]+/gi, '$1').replace(/([aeiouyøåæöü]{2})[aeiouyøåæöü]+/gi, '$1')
    .replace(/([^aeiouyøåæöü'\- ])\1(?=[^aeiouyøåæöü'\- ])/gi, '$1');

  function makeLanguage(rnd, famKey) {
    const F = FAM[famKey] || FAM.anglo;
    const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const sub = (a, lo, hi) => shuffle(a).slice(0, Math.max(1, Math.min(a.length, lo + ((rnd() * (hi - lo + 1)) | 0))));
    // earlier entries are chosen more often, which gives each language a signature sound
    const pz = (r, a) => a[Math.floor(Math.pow(r(), 1.7) * a.length)];
    let L;
    if (F.compound) {
      const A = sub(F.A, 12, 16);
      const given = sp('Ash Bram Cole Dara Edda Finn Garr Hale Ida Jory Kell Lorn Mara Ned Orla Pike Quill Rook Sable Tam Una Vance Wren Yara Zeke');
      L = { word(r, kind) { return kind === 'person' ? pick(r, given) : pick(r, A) + pick(r, F.B[kind] || F.B.place); } };
    } else {
      const on = sub(F.on, 8, 13), nu = sub(F.nu, 4, 6), co = F.co.length ? sub(F.co, 4, 7) : [];
      const suf = {};
      for (const k in F.suf) suf[k] = sub(F.suf[k], k === 'place' ? 4 : 2, k === 'place' ? 7 : 3);
      const pre = F.pre.length ? sub(F.pre, 2, 3) : [];
      const sufP = F.sufP === undefined ? 0.78 : F.sufP;
      L = {
        word(r, kind) {
          kind = kind || 'place';
          const n = pick(r, F.syl);
          let s = '';
          for (let k = 0; k < n; k++) {
            if (k > 0 && F.join && r() < F.joinP) s += F.join;
            if (!(k === 0 && r() < 0.14)) s += pz(r, on);
            s += pz(r, nu);
            if (co.length && r() < F.codaP * (k === n - 1 ? 1 : 0.35)) s += pz(r, co);
          }
          if (kind === 'person') {
            if (s.length < 4) s += pz(r, nu) + (co.length ? pz(r, co) : pz(r, on));
            return cap(tidy(s));
          }
          if (r() < sufP || s.length < 4) {
            let x = pz(r, suf[kind] || suf.place);
            if (isV(s[s.length - 1]) && isV(x[0])) s = s.slice(0, -1) || s;
            s += x;
          }
          if (s.replace(/[^\p{L}]/gu, '').length < 4) s += pz(r, on) + pz(r, nu) + (co.length ? pz(r, co) : '');
          s = tidy(s);
          s = cap(s);
          if (kind === 'place' && pre.length && r() < F.preP) { const p = pick(r, pre); s = /[ -]$/.test(p) ? p + s : p + s.toLowerCase(); }
          if (kind === 'place' && F.numP && r() < F.numP) s += '-' + ((r() * 90 + 2) | 0);
          return s;
        },
      };
    }
    L.family = famKey; L.familyLabel = F.label;
    // the people's own name, e.g. "Tharic"
    const stem = (FAM[famKey].compound ? makeLanguage(rnd, POOLS._stem[(rnd() * POOLS._stem.length) | 0]) : L).word(rnd, 'region').replace(/[^\p{L}]/gu, '');
    const st = stem.slice(0, Math.max(3, Math.min(6, stem.length - (isV(stem[stem.length - 1]) ? 1 : 0))));
    L.demonym = st + pick(rnd, isV(st[st.length - 1]) ? ['n', 'ni', 'nese'] : ['ic', 'ish', 'an', 'i', 'ian']);
    return L;
  }
  POOLS._stem = sp('anglo celtic nordic iberian');

  // Wrap a style's name templates so every root word comes from this language.
  function namerFor(styleNames, lang) {
    const o = Object.create(styleNames);
    o.root = (r, kind) => lang.word(r, kind || 'place');
    o.lang = lang;
    return o;
  }

  root.AtlasLang = { FAM, POOLS, makeLanguage, namerFor };
})(typeof self !== 'undefined' ? self : this);
