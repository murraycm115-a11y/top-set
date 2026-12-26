# Top Set

A personal strength, power and plyometrics log for iPhone and iPad, with rest and interval timers that beep on a locked phone.

Built with Expo. Workouts are saved on the device first, then synced to a private Supabase table (`db/schema.sql`). No workout data is in this repository. The key in `src/lib/store.ts` is Supabase's publishable key: row-level security means only the signed-in owner can read or write their rows.

- Install or refresh on a phone: `./install.command` on a Mac with Xcode
- Check: `npm run check` and `npm test`
