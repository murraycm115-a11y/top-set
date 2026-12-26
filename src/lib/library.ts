import type { Exercise, Kind } from './logic';

// Marks after a name: * each side, ~ timed, ! jump, > throw, = sprint, + power. A number after ":" is the usual weight jump in pounds.
const SRC = `Chest|Barbell bench press,Incline barbell bench press,Close-grip bench press,Dumbbell bench press:10,Incline dumbbell press:10,Dumbbell fly,Chest press machine,Pec deck,Cable fly,Push-up,Dip
Back|Barbell row,Pendlay row,T-bar row,Rack pull:10,Single-arm dumbbell row*,Chest-supported row,Lat pulldown,Neutral-grip lat pulldown,Seated cable row,Straight-arm pulldown,Face pull,Machine row,Pull-up,Chin-up,Inverted row
Shoulders|Overhead press,Push press+,Landmine press*,Seated dumbbell shoulder press:10,Arnold press:10,Lateral raise,Front raise,Rear delt fly,Dumbbell shrug:10,Cable lateral raise*,Shoulder press machine
Arms|Barbell curl,EZ-bar curl,Preacher curl,Dumbbell curl,Hammer curl,Incline dumbbell curl,Cable curl,Triceps pushdown,Rope pushdown,Overhead cable extension,Skull crusher,Bench dip
Quads|Back squat:10,Front squat,Box squat:10,Pause squat,Goblet squat,Bulgarian split squat*,Walking lunge*,Reverse lunge*,Lateral lunge*,Step-up*,Leg press:10,Hack squat:10,Leg extension,Belt squat:10
Hamstrings|Conventional deadlift:10,Sumo deadlift:10,Trap bar deadlift:10,Romanian deadlift:10,Single-leg Romanian deadlift*,Good morning,Seated leg curl,Lying leg curl,Nordic curl
Glutes|Barbell hip thrust:10,Glute bridge,Cable pull-through,Cable kickback*,Hip abduction machine,Hip adduction machine
Calves|Standing calf raise:10,Seated calf raise,Leg press calf raise:10,Single-leg calf raise*
Core|Plank~,Side plank~*,Hollow hold~,Dead bug*,Hanging leg raise,Hanging knee raise,Ab wheel,Cable crunch,Pallof press*,Cable woodchop*,Russian twist,Copenhagen plank~*
Carries|Farmer carry~,Suitcase carry~*,Overhead carry~*,Sled push~,Sled pull~
Power|Power clean+,Hang clean+,Hang power clean+,Clean pull+:10,Power snatch+,Hang snatch+,Clean and jerk+,Push jerk+,Dumbbell snatch+*,Dumbbell power jerk+,Kettlebell swing+,Kettlebell clean+*,Kettlebell snatch+*,Trap bar jump+,Plyo push-up!
Jumps|Box jump!,Seated box jump!,Single-leg box jump!*,Depth jump!,Depth drop!,Squat jump!,Countermovement jump!,Vertical jump!,Approach jump!,Broad jump!,Triple broad jump!,Tuck jump!,Split squat jump!,Pogo hop!,Hurdle hop!,Lateral hurdle hop!,Lateral bound!*,Alternating bound!,Single-leg hop!*,Skater jump!
Throws|Med ball chest pass>,Med ball rotational throw>*,Med ball overhead throw>,Med ball scoop toss>,Med ball slam>,Backward overhead med ball throw>,Med ball shot put>*
Sprints|10-yard sprint=,20-yard sprint=,40-yard sprint=,Flying 10=,Hill sprint=,Sled sprint=,Pro agility (5-10-5)=,L-drill=`;

const MARK: Record<string, Kind> = { '~': 'time', '!': 'jump', '>': 'throw', '=': 'sprint', '+': 'power' };
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100) || 'exercise';

export const LIBRARY: Record<string, Exercise> = {};
for (const line of SRC.split('\n')) {
  const [group, names] = line.split('|');
  for (const raw of names.split(',')) {
    const m = raw.match(/^(.+?)([*~!>=+]*)(?::([\d.]+))?$/)!;
    const kind = [...m[2]].map(c => MARK[c]).find(Boolean) ?? 'lift';
    const yards = kind === 'sprint' ? parseInt(m[1]) || undefined : undefined;
    LIBRARY[slug(m[1])] = { id: slug(m[1]), name: m[1], group, kind, inc: m[3] ? +m[3] : 5, yards };
  }
}
