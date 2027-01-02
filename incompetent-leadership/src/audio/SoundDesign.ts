/** The sound of the film, as a cue sheet. No music and no voice: everything here is synthesized by
 *  scripts/generate-audio.ts. Times are seconds on the master timeline. */
export type SoundCue = { at: number; to?: number; name: string; what: string };
export const SILENCE: [number, number][] = [[19.8, 21.6], [25.9, 26.5]];
export const SOUND: SoundCue[] = [
  { at: 0.0, to: 0.2, name: "metal friction", what: "two blades sliding on each other, sharp and rising" },
  { at: 0.2, name: "scissor snap", what: "the snap of the blades and a deep impact under it" },
  { at: 0.3, to: 0.8, name: "whoosh", what: "the camera thrown back off the steel" },
  { at: 0.74, name: "plant", what: "the scissors planted on the floor" },
  { at: 2.3, to: 3.0, name: "metal transition", what: "a rising metallic sweep into the screw" },
  { at: 3.0, to: 5.0, name: "coins", what: "coin texture: small rings, a coin rolling" },
  { at: 4.5, to: 5.1, name: "blades opening", what: "slow steel on steel" },
  { at: 5.1, name: "cut 1", what: "the first cut: sharp, precise" },
  { at: 5.2, to: 6.8, name: "coins falling", what: "coins colliding and falling away, slow then fast" },
  { at: 6.5, to: 7.0, name: "coin at the lens", what: "one coin ringing up to the lens" },
  { at: 7.0, to: 9.5, name: "office", what: "room tone and a keyboard" },
  { at: 8.1, to: 8.7, name: "whip", what: "the camera swinging round a shoulder" },
  { at: 9.6, name: "cut 2", what: "the second cut: heavier, and the floor letting go" },
  { at: 9.7, to: 11.5, name: "gravity", what: "a deep fall, and the dive into the gap" },
  { at: 11.5, to: 14.0, name: "paper", what: "paper friction, macro movement past cups and a ream" },
  { at: 13.2, to: 14.0, name: "blades rising", what: "steel coming up from below" },
  { at: 14.1, name: "cut 3", what: "the third cut: too big for what it cuts" },
  { at: 14.2, to: 16.0, name: "things falling", what: "paper fluttering, cups knocking, fast air" },
  { at: 16.0, to: 19.8, name: "celebration", what: "confetti, two cannons at 17.42, the pose landing, air" },
  { at: 18.0, name: "landing", what: "'경영 혁신' lands" },
  { at: 19.8, to: 21.6, name: "SILENCE", what: "cut dead, no tail" },
  { at: 21.6, name: "crack", what: "a small crack in the floor, and a faint low one under it" },
  { at: 22.0, to: 23.2, name: "collapse", what: "three tiles breaking away in turn, the camera falling and braking" },
  { at: 23.2, to: 25.9, name: "tension", what: "slow metal: the blades rising, opening and closing in, friction rising" },
  { at: 25.9, to: 26.5, name: "SILENCE", what: "the fourth cut does not come" },
  { at: 26.5, to: 27.1, name: "metal laid down", what: "the scissors put quietly on the floor" },
  { at: 28.2, to: 30.5, name: "sprout", what: "something small and alive: a stem, two leaves opening" },
  { at: 30.5, to: 32.0, name: "quiet", what: "air, fading to nothing" },
];
