// ---------- timeline.js : single source of truth for cuts (also exported to tools/timeline.json for the audio synth) ----------
const TIMELINE = {
  fps: 24, duration: 80, bpm: 120,
  // [id, start seconds]  (bar = 2 s, beat = 0.5 s)
  shots: [
    ['h1_seam', 0.0], ['h2_eye', 0.75], ['h3_title1', 1.25],
    ['a1_town', 2.0], ['a2_crossing', 4.0], ['a3_tv', 5.5], ['a4_card1', 7.0],
    ['a5_walk', 9.0], ['a6_jar', 11.5], ['a7_convoy', 13.0], ['a8_card2', 14.5], ['a9_face', 16.5],
    ['b1_climb', 18.0], ['b2_lighthouse', 20.0], ['b3_birds', 21.0], ['b4_summit', 22.0], ['b5_eye', 24.0], ['b6_sea', 25.5],
    ['b7_tear', 27.0], ['b8_rings', 29.0], ['b9a_jar', 31.0], ['b9b_signal', 31.5], ['b9c_tv', 32.0], ['b9d_birds', 32.5], ['b9e_step', 33.0],
    ['b10_pose', 33.5],
    ['c1_over_town', 36.0], ['c2_face_light', 38.0], ['c3_jar_dim', 39.5], ['c4_vortex', 40.5], ['c5_pushin', 42.0], ['c6_black', 43.25],
    ['d1_burst', 44.0], ['d2_unfold', 44.5], ['d3a_below', 46.0], ['d3b_aperture', 46.5], ['d4_inside', 47.0], ['d5_gaze', 48.5], ['d6_beam', 50.0], ['d7_freeze', 51.5],
    ['e1_quiet', 52.0], ['e2_listen', 54.0], ['e3_ask', 56.0], ['e4_jar_open', 58.0], ['e5_name', 60.0], ['e6_beat', 61.5],
    ['f1_collapse', 62.0], ['f2_hotaru', 63.0], ['f3_walk_dawn', 64.5], ['f4_lights', 66.5], ['f5_cliff_dawn', 68.5], ['f6_card', 70.5],
    ['g1_title', 72.0], ['g2_ask', 76.5], ['g3_loop', 78.5],
  ],
  // countdown numerals: number shown from t (1 s each)
  countdown: { from: 34.0, n: 10 },
};
