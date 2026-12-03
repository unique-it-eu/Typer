/*
 * Keyboard layout definitions.
 * Each key is a string: first char = base, optional second char = shifted.
 * Letters without an explicit shifted char use their uppercase form.
 * `fingers` holds one digit per key: 0-3 = left pinky..index, 4-7 = right index..pinky.
 */
window.TYPER_LAYOUTS = {
  qwertz: {
    name: 'QWERTZ (Deutsch)',
    lang: 'de',
    rows: [
      ['^°', '1!', '2"', '3§', '4$', '5%', '6&', '7/', '8(', '9)', '0=', 'ß?', '´`'],
      ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü', '+*'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä', "#'"],
      ['<>', 'y', 'x', 'c', 'v', 'b', 'n', 'm', ',;', '.:', '-_']
    ],
    fingers: ['0012334456777', '012334456777', '012334456777', '00123344567'],
    deadKeys: '^´`',
    stages: ['fj', 'dk', 'sl', 'aö', 'gh', 'ru', 'ei', 'wo', 'qp', 'tz', 'vm', 'c,', 'x.', 'bn', 'y-', 'üä', 'ß']
  },
  qwerty: {
    name: 'QWERTY (US)',
    lang: 'en',
    rows: [
      ['`~', '1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+'],
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[{', ']}', '\\|'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';:', '\'"'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',<', '.>', '/?']
    ],
    fingers: ['0012334456777', '0123344567777', '01233445677', '0123344567'],
    deadKeys: '',
    stages: ['fj', 'dk', 'sl', 'a;', 'gh', 'ru', 'ei', 'wo', 'qp', 'ty', 'vm', 'c,', 'x.', 'bn', 'z']
  }
};

window.TYPER_FINGER_NAMES = [
  'linker kleiner Finger', 'linker Ringfinger', 'linker Mittelfinger', 'linker Zeigefinger',
  'rechter Zeigefinger', 'rechter Mittelfinger', 'rechter Ringfinger', 'rechter kleiner Finger',
  'Daumen'
];
