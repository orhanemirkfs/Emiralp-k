import { mulberry32 } from './drawingHelpers';
import { ShotSpec, SpeechInterval } from './timeline';

export interface SoundMixOptions {
  musicEnabled: boolean;
  musicVolume: number; // 0..1 (calibrated -18 dB relative to narration RMS)
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  muted: boolean;
}

export interface SoundCue {
  time: number;
  pan?: number; // -0.65 (left) .. +0.65 (right) — physically separates Foley from center narration!
  gain?: number; // optional per-cue scalar (default 1.0)
  kind:
    | 'stamp_thud'
    | 'woodpecker_drum'
    | 'whip_whoosh'
    | 'whoosh_up'
    | 'whoosh_down'
    | 'sponge_boing'
    | 'hammer_clink'
    | 'shock_thump'
    | 'scale_chime'
    | 'chalk_win'
    | 'footstep'
    | 'kid_footstep'
    | 'page_flip'
    | 'paper_rustle'
    | 'comic_snap'
    | 'finale_chord'
    | 'spray_hiss'
    | 'valve_click'
    | 'boil_bubble'
    | 'pulse_burst'
    | 'clock_rewind'
    | 'bubble_chime'
    | 'fish_chomp'
    | 'heartbeat_pulse'
    | 'water_drop'
    | 'water_drop_echo'
    | 'color_sparkle'
    | 'camera_shutter'
    | 'stone_thud'
    | 'car_horn_distant'
    | 'glass_clink'
    | 'glass_spill'
    | 'anger_boom'
    | 'door_open'
    | 'door_open_soft'
    | 'door_close'
    | 'alarm_beep'
    | 'air_swipe'
    | 'phone_vibrate'
    | 'tension_riser'
    | 'gold_bloom'
    | 'blanket_tuck'
    | 'soft_breath'
    | 'transition_hit'
    | 'pop_accent'
    | 'bubble_pop'
    | 'clock_tick'
    | 'sparkle_ding'
    | 'wrist_grab'
    | 'fireball_blast'
    | 'steam_burst'
    | 'stove_click'
    | 'lid_clank'
    | 'tea_pour'
    | 'tea_spoon_clink';
}

export function buildSoundCues(shots: ShotSpec[]): SoundCue[] {
  const cues: SoundCue[] = [];
  const byKind = (k: ShotSpec['kind']) => shots.find((s) => s.kind === k);

  const s1 = byKind('versus_myth');
  if (s1) {
    const d = s1.end - s1.start;
    cues.push({ time: s1.start + 0.15, kind: 'sponge_boing' });
    cues.push({ time: s1.start + d * 0.52, kind: 'stamp_thud' });
  }

  const s2 = byKind('trunk_hammer');
  if (s2) {
    cues.push({ time: s2.start + 0.12, kind: 'woodpecker_drum' });
  }

  const s3 = byKind('chalkboard_hammer_lab');
  if (s3) {
    const d = s3.end - s3.start;
    cues.push({ time: Math.max(0, s3.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: s3.start + d * 0.31, kind: 'sponge_boing' });
    cues.push({ time: s3.start + d * 0.56, kind: 'hammer_clink' });
  }

  const s4 = byKind('skull_impact_xray');
  if (s4) {
    const d = s4.end - s4.start;
    cues.push({ time: s4.start + d * 0.22, kind: 'shock_thump' });
  }

  const s5 = byKind('brain_scale_balance');
  if (s5) {
    cues.push({ time: s5.start + 0.28, kind: 'scale_chime' });
  }

  const s6 = byKind('pressure_chart_board');
  if (s6) {
    const d = s6.end - s6.start;
    cues.push({ time: s6.start + d * 0.55, kind: 'chalk_win' });
  }

  const s7 = byKind('woodland_opinion');
  if (s7) {
    cues.push({ time: Math.max(0, s7.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: s7.start + 0.22, kind: 'footstep' });
    cues.push({ time: s7.start + 0.56, kind: 'footstep' });
    cues.push({ time: s7.start + 0.88, kind: 'footstep' });
    cues.push({ time: s7.start + 0.52, kind: 'page_flip' });
  }

  const s8 = byKind('comic_panel_finale');
  if (s8) {
    cues.push({ time: s8.start + 1.33, kind: 'comic_snap' });
    cues.push({ time: s8.start + 1.54, kind: 'comic_snap' });
    cues.push({ time: s8.start + 1.78, kind: 'finale_chord' });
  }

  // --- Episode 1: Bombardıman Böceği Foley Cues ---
  const b1 = byKind('beetle_spray_hook');
  if (b1) {
    const d = b1.end - b1.start;
    cues.push({ time: b1.start + 0.3, kind: 'sponge_boing' }); // frog leap
    cues.push({ time: b1.start + d * 0.44, kind: 'spray_hiss' });
  }

  const b2 = byKind('beetle_specimen_card');
  if (b2) {
    cues.push({ time: b2.start + 0.2, kind: 'stamp_thud' });
  }

  const b3 = byKind('beetle_curious_question');
  if (b3) {
    cues.push({ time: b3.start + 0.16, kind: 'scale_chime' });
  }

  const b4 = byKind('beetle_two_chambers');
  if (b4) {
    cues.push({ time: Math.max(0, b4.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: b4.start + 0.22, kind: 'valve_click' });
    cues.push({ time: b4.start + 0.72, kind: 'valve_click' });
  }

  const b5 = byKind('beetle_reaction_chamber');
  if (b5) {
    const d = b5.end - b5.start;
    cues.push({ time: b5.start + 0.14, kind: 'valve_click' });
    cues.push({ time: b5.start + d * 0.4, kind: 'boil_bubble' });
  }

  const b6 = byKind('beetle_pulsed_jet');
  if (b6) {
    cues.push({ time: b6.start + 0.12, kind: 'pulse_burst' });
  }

  const b7 = byKind('beetle_mediterranean_opinion');
  if (b7) {
    cues.push({ time: Math.max(0, b7.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: b7.start + 0.22, kind: 'footstep' });
    cues.push({ time: b7.start + 0.56, kind: 'footstep' });
    cues.push({ time: b7.start + 0.88, kind: 'footstep' });
    cues.push({ time: b7.start + 0.5, kind: 'page_flip' });
  }

  const b8 = byKind('beetle_comic_finale');
  if (b8) {
    cues.push({ time: b8.start + 1.18, kind: 'comic_snap' });
    cues.push({ time: b8.start + 1.38, kind: 'comic_snap' });
    cues.push({ time: b8.start + 1.62, kind: 'finale_chord' });
  }

  // --- Episode 3: Ölümsüz Denizanası Underwater Foley Cues ---
  const j1 = byKind('jelly_rewind_hook');
  if (j1) {
    const d = j1.end - j1.start;
    cues.push({ time: j1.start + 0.14, kind: 'bubble_chime' });
    cues.push({ time: j1.start + d * 0.34, kind: 'clock_rewind' });
  }

  const j2 = byKind('jelly_scale_mediterranean');
  if (j2) {
    const d = j2.end - j2.start;
    cues.push({ time: j2.start + 0.2, kind: 'scale_chime' });
    cues.push({ time: j2.start + d * 0.62, kind: 'stamp_thud' });
  }

  const j3 = byKind('jelly_cell_reset');
  if (j3) {
    const d = j3.end - j3.start;
    cues.push({ time: Math.max(0, j3.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: j3.start + d * 0.28, kind: 'clock_rewind' });
    cues.push({ time: j3.start + d * 0.56, kind: 'bubble_chime' });
  }

  const j4 = byKind('jelly_butterfly_gag');
  if (j4) {
    cues.push({ time: j4.start + 0.18, kind: 'sponge_boing' });
    cues.push({ time: j4.start + 0.55, kind: 'scale_chime' });
  }

  const j5 = byKind('jelly_fish_caveat');
  if (j5) {
    const d = j5.end - j5.start;
    cues.push({ time: j5.start + 0.32, kind: 'fish_chomp' });
    cues.push({ time: j5.start + d * 0.48, kind: 'chalk_win' });
  }

  const j6 = byKind('jelly_akdeniz_opinion');
  if (j6) {
    cues.push({ time: Math.max(0, j6.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: j6.start + 0.22, kind: 'footstep' });
    cues.push({ time: j6.start + 0.56, kind: 'footstep' });
    cues.push({ time: j6.start + 0.88, kind: 'footstep' });
    cues.push({ time: j6.start + 0.5, kind: 'page_flip' });
  }

  const j7 = byKind('jelly_comic_finale');
  if (j7) {
    cues.push({ time: j7.start + 1.35, kind: 'comic_snap' });
    cues.push({ time: j7.start + 1.56, kind: 'comic_snap' });
    cues.push({ time: j7.start + 1.82, kind: 'finale_chord' });
  }

  // --- Episode 4: 16:9 Biology Documentary Atmospheric Foley Cues ---
  const bio1 = byKind('bio_intro_hook');
  if (bio1) {
    cues.push({ time: bio1.start + 5.15, kind: 'whip_whoosh' });
    cues.push({ time: bio1.start + 10.1, kind: 'scale_chime' });
  }

  const bio2 = byKind('bio_thermal_engine');
  if (bio2) {
    cues.push({ time: Math.max(0, bio2.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: bio2.start + 2.6, kind: 'heartbeat_pulse' });
    cues.push({ time: bio2.start + 8.5, kind: 'scale_chime' });
    cues.push({ time: bio2.start + 14.3, kind: 'chalk_win' });
  }

  const bio3 = byKind('bio_stress_brain');
  if (bio3) {
    cues.push({ time: Math.max(0, bio3.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: bio3.start + 3.3, kind: 'heartbeat_pulse' });
    cues.push({ time: bio3.start + 12.8, kind: 'scale_chime' });
  }

  const bio4 = byKind('bio_color_vision');
  if (bio4) {
    cues.push({ time: Math.max(0, bio4.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: bio4.start + 2.3, kind: 'page_flip' });
    cues.push({ time: bio4.start + 8.2, kind: 'color_sparkle' });
  }

  const bio5 = byKind('bio_tears_chemistry');
  if (bio5) {
    cues.push({ time: Math.max(0, bio5.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: bio5.start + 7.5, kind: 'water_drop' });
    cues.push({ time: bio5.start + 10.8, kind: 'water_drop' });
  }

  const bio6 = byKind('bio_energy_strategy');
  if (bio6) {
    cues.push({ time: Math.max(0, bio6.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: bio6.start + 2.4, kind: 'valve_click' });
    cues.push({ time: bio6.start + 12.3, kind: 'chalk_win' });
  }

  const bio7 = byKind('bio_closing_harmony');
  if (bio7) {
    cues.push({ time: Math.max(0, bio7.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: bio7.start + 0.35, kind: 'page_flip' });
    cues.push({ time: bio7.start + 6.9, kind: 'scale_chime' });
    cues.push({ time: bio7.end - 1.35, kind: 'finale_chord' });
  }

  // --- Episode 5: Ayna vs Kamera High-Retention Psychology Foley Cues ---
  const m1 = byKind('mirror_shock_hook');
  if (m1) {
    // Instant 0.14s camera shutter snap to stop scrolling thumbs!
    cues.push({ time: m1.start + 0.14, kind: 'camera_shutter' });
  }

  const m2 = byKind('mirror_vs_camera_snap');
  if (m2) {
    const d = m2.end - m2.start;
    cues.push({ time: m2.start + 0.28, kind: 'scale_chime' });
    cues.push({ time: m2.start + d * 0.54, kind: 'camera_shutter' });
  }

  const m3 = byKind('mirror_brain_trick');
  if (m3) {
    const d = m3.end - m3.start;
    cues.push({ time: m3.start + 0.14, kind: 'stamp_thud' });
    cues.push({ time: m3.start + d * 0.42, kind: 'color_sparkle' });
  }

  const m4 = byKind('mirror_flip_habit');
  if (m4) {
    const d = m4.end - m4.start;
    cues.push({ time: Math.max(0, m4.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: m4.start + 0.72, kind: 'valve_click' });
    cues.push({ time: m4.start + d * 0.52, kind: 'clock_rewind' });
  }

  const m5 = byKind('mirror_mere_exposure');
  if (m5) {
    cues.push({ time: m5.start + 0.12, kind: 'stamp_thud' });
    cues.push({ time: m5.start + 0.52, kind: 'page_flip' });
  }

  const m6 = byKind('mirror_rear_camera');
  if (m6) {
    const d = m6.end - m6.start;
    cues.push({ time: Math.max(0, m6.start - 0.08), kind: 'whip_whoosh' });
    cues.push({ time: m6.start + 0.25, kind: 'camera_shutter' });
    cues.push({ time: m6.start + d * 0.45, kind: 'chalk_win' });
  }

  const m7 = byKind('mirror_not_ugly_reveal');
  if (m7) {
    const d = m7.end - m7.start;
    cues.push({ time: m7.start + 0.36, kind: 'stamp_thud' });
    cues.push({ time: m7.start + d * 0.44, kind: 'sponge_boing' });
  }

  const m8 = byKind('mirror_good_news_finale');
  if (m8) {
    cues.push({ time: m8.start + 0.12, kind: 'chalk_win' });
    cues.push({ time: m8.start + 1.38, kind: 'comic_snap' });
    cues.push({ time: m8.start + 1.58, kind: 'comic_snap' });
    cues.push({ time: m8.start + 1.85, kind: 'finale_chord' });
  }

  // --- Episode 6: Yanan Yağa Neden Su Dökmemelisin? (Ultra-Tight 0.0s Shock Hook + Show-Don't-Tell Wrist Grab!) ---
  const of1 = byKind('oil_pan_grab_hook');
  if (of1) {
    // Instant Frame-0 shock impact + badge pop right on "DUR! SAKIN DÖKME!"
    cues.push({ time: of1.start + 0.03, kind: 'transition_hit', pan: 0.1, gain: 1.05 });
    cues.push({ time: of1.start + 0.36, kind: 'bubble_pop', pan: -0.15, gain: 1.08 });
    // Fast rushing footsteps as Mert & oriwoodkid converge on the pan (0.6s..2.2s)
    [0.65, 1.02, 1.38, 1.75, 2.12].forEach((off, i) => {
      cues.push({ time: of1.start + off, kind: 'footstep', pan: i % 2 === 0 ? -0.35 : 0.35, gain: 1.2 });
    });
    // Crisp pure-Foley wrist-grab impact right at 2.48s (visual catch without narrating it!)
    cues.push({ time: of1.start + 2.48, kind: 'wrist_grab', pan: 0.05, gain: 1.28 });
    cues.push({ time: of1.start + 2.58, kind: 'bubble_pop', pan: 0.15, gain: 1.1 });
    // Snap-zoom straight onto Mert right before Taha Mert's voice enters (3.12s)
    cues.push({ time: of1.start + 3.08, kind: 'whoosh_up', pan: -0.35, gain: 0.98 });
  }

  const of2 = byKind('oil_fireball_sim');
  if (of2) {
    cues.push({ time: Math.max(0, of2.start - 0.12), kind: 'transition_hit', pan: 0.45, gain: 1.18 });
    cues.push({ time: of2.start + 0.62, kind: 'bubble_pop', pan: 0.35, gain: 1.0 });
    cues.push({ time: of2.start + 1.45, kind: 'water_drop', pan: -0.1, gain: 1.45 });
    // Water hits 350°C oil -> colossal fireball rockets to ceiling (3.25s)!
    cues.push({ time: of2.start + 3.25, kind: 'fireball_blast', pan: 0, gain: 1.2 });
    cues.push({ time: of2.start + 3.65, kind: 'pop_accent', pan: 0.15, gain: 1.08 });
  }

  const of3 = byKind('oil_density_cutaway');
  if (of3) {
    cues.push({ time: Math.max(0, of3.start - 0.12), kind: 'transition_hit', pan: -0.45, gain: 1.15 });
    cues.push({ time: of3.start + 0.52, kind: 'bubble_pop', pan: -0.32, gain: 1.0 });
    // Staggered cyan water droplets sinking straight through the golden oil!
    cues.push({ time: of3.start + 3.0, kind: 'water_drop', pan: -0.35, gain: 1.45 });
    cues.push({ time: of3.start + 3.25, kind: 'bubble_pop', pan: 0.35, gain: 1.0 });
    cues.push({ time: of3.start + 3.9, kind: 'water_drop', pan: 0.0, gain: 1.5 });
    cues.push({ time: of3.start + 4.85, kind: 'water_drop', pan: 0.32, gain: 1.45 });
    cues.push({ time: of3.start + 6.1, kind: 'sparkle_ding', pan: 0, gain: 1.08 });
  }

  const of4 = byKind('oil_steam_1700_macro');
  if (of4) {
    const explodeT = of4.start + 5.95;
    cues.push({ time: Math.max(0, of4.start - 0.12), kind: 'transition_hit', pan: 0.45, gain: 1.15 });
    cues.push({ time: of4.start + 0.25, kind: 'bubble_pop', pan: -0.35, gain: 1.0 });
    cues.push({ time: of4.start + 2.05, kind: 'pop_accent', pan: 0.35, gain: 1.08 });
    // Boiling trembling tension right before ×1.700 steam flash!
    cues.push({ time: explodeT - 1.35, kind: 'tension_riser', pan: 0, gain: 1.05 });
    cues.push({ time: explodeT, kind: 'steam_burst', pan: 0, gain: 1.2 });
    cues.push({ time: explodeT + 0.02, kind: 'anger_boom', pan: 0, gain: 0.95 });
    cues.push({ time: explodeT + 0.2, kind: 'sparkle_ding', pan: 0, gain: 1.15 });
  }

  const of5 = byKind('oil_three_rules_rapid');
  if (of5) {
    // Beat A: Stove knob click OFF (2.85s)
    cues.push({ time: Math.max(0, of5.start - 0.12), kind: 'transition_hit', pan: -0.45, gain: 1.15 });
    cues.push({ time: of5.start + 0.22, kind: 'bubble_pop', pan: 0, gain: 1.05 });
    cues.push({ time: of5.start + 2.84, kind: 'stove_click', pan: 0, gain: 1.2 });
    // Beat B: Slide heavy metal lid -> oxygen cut -> fire out! (4.10s..8.40s)
    cues.push({ time: of5.start + 3.98, kind: 'transition_hit', pan: 0.45, gain: 1.18 });
    cues.push({ time: of5.start + 4.25, kind: 'bubble_pop', pan: -0.1, gain: 1.0 });
    cues.push({ time: of5.start + 6.1, kind: 'lid_clank', pan: 0.18, gain: 1.18 });
    cues.push({ time: of5.start + 6.45, kind: 'chalk_win', pan: 0.15, gain: 1.1 });
    // Beat C: Crisp DO ✓ vs DON'T ✕ checklist (8.40s+)
    cues.push({ time: of5.start + 8.28, kind: 'transition_hit', pan: -0.45, gain: 1.15 });
    cues.push({ time: of5.start + 8.55, kind: 'bubble_pop', pan: -0.2, gain: 1.08 });
    cues.push({ time: of5.start + 8.85, kind: 'pop_accent', pan: 0.2, gain: 1.08 });
  }

  const of6 = byKind('oil_calm_finale');
  if (of6) {
    cues.push({ time: Math.max(0, of6.start - 0.12), kind: 'transition_hit', pan: 0.4, gain: 1.1 });
    cues.push({ time: of6.start + 1.48, kind: 'pop_accent', pan: 0, gain: 1.05 });
    // Crisp whip-pan right into Mert's close-up at Beat 2 (3.25s)
    cues.push({ time: of6.start + 3.14, kind: 'transition_hit', pan: -0.45, gain: 1.12 });
    // Exact tactile glass clink onto the foreground counter at 5.15s!
    cues.push({ time: of6.start + 5.15, kind: 'glass_clink', pan: -0.1, gain: 1.15 });
    cues.push({ time: of6.end - 1.85, kind: 'finale_chord', pan: 0, gain: 1.15 });
  }

  // --- Episode 7: Bal Porsuğu — Doğanın Hile Kodu! (Original Duet Sync!) ---
  const bg1 = byKind('badger_lion_hook');
  if (bg1) {
    cues.push({ time: bg1.start + 0.03, kind: 'transition_hit', pan: 0.1, gain: 1.22 });
    cues.push({ time: bg1.start + 0.1, kind: 'comic_snap', pan: -0.15, gain: 1.1 });
    [0.55, 1.0, 1.45, 1.9, 2.35, 2.8].forEach((off, i) => {
      cues.push({ time: bg1.start + off, kind: 'kid_footstep', pan: -0.35 + i * 0.09, gain: 0.96 });
    });
    cues.push({ time: bg1.start + 1.18, kind: 'bubble_pop', pan: -0.22, gain: 1.05 });
    cues.push({ time: bg1.start + 2.62, kind: 'comic_snap', pan: 0.12, gain: 1.2 });
    cues.push({ time: bg1.start + 3.6, kind: 'air_swipe', pan: 0.15, gain: 1.18 });
    cues.push({ time: bg1.start + 3.72, kind: 'whoosh_up', pan: 0.35, gain: 1.08 });
    cues.push({ time: bg1.start + 4.42, kind: 'transition_hit', pan: -0.45, gain: 1.18 });
    cues.push({ time: bg1.start + 5.22, kind: 'bubble_pop', pan: 0.15, gain: 1.1 });
  }

  const bg2 = byKind('badger_cheat_code');
  if (bg2) {
    cues.push({ time: Math.max(0, bg2.start - 0.1), kind: 'transition_hit', pan: 0.45, gain: 1.15 });
    cues.push({ time: bg2.start + 1.08, kind: 'bubble_pop', pan: -0.22, gain: 1.1 });
    cues.push({ time: bg2.start + 2.28, kind: 'bubble_pop', pan: 0.22, gain: 1.1 });
    cues.push({ time: bg2.start + 2.55, kind: 'sparkle_ding', pan: 0, gain: 1.1 });
    cues.push({ time: bg2.start + 3.22, kind: 'chalk_win', pan: 0.2, gain: 1.12 });
    cues.push({ time: bg2.start + 3.5, kind: 'pop_accent', pan: -0.18, gain: 1.05 });
  }

  const bg3 = byKind('badger_loose_skin');
  if (bg3) {
    cues.push({ time: Math.max(0, bg3.start - 0.1), kind: 'transition_hit', pan: -0.45, gain: 1.15 });
    cues.push({ time: bg3.start + 1.5, kind: 'bubble_pop', pan: -0.25, gain: 1.08 });
    cues.push({ time: bg3.start + 2.75, kind: 'comic_snap', pan: 0.2, gain: 1.18 });
    cues.push({ time: bg3.start + 3.62, kind: 'pop_accent', pan: 0, gain: 1.05 });
    cues.push({ time: bg3.start + 5.5, kind: 'transition_hit', pan: 0.45, gain: 1.15 });
    cues.push({ time: bg3.start + 6.02, kind: 'bubble_pop', pan: 0.28, gain: 1.05 });
    cues.push({ time: bg3.start + 8.55, kind: 'whoosh_up', pan: -0.15, gain: 1.18 });
    cues.push({ time: bg3.start + 10.25, kind: 'wrist_grab', pan: 0.15, gain: 1.28 });
    cues.push({ time: bg3.start + 10.35, kind: 'comic_snap', pan: 0.1, gain: 1.18 });
  }

  const bg4 = byKind('badger_venom_mutation');
  if (bg4) {
    cues.push({ time: Math.max(0, bg4.start - 0.1), kind: 'transition_hit', pan: -0.45, gain: 1.15 });
    cues.push({ time: bg4.start + 2.3, kind: 'pop_accent', pan: -0.35, gain: 1.18 });
    cues.push({ time: bg4.start + 3.45, kind: 'pop_accent', pan: 0.35, gain: 1.18 });
    cues.push({ time: bg4.start + 4.55, kind: 'sparkle_ding', pan: -0.28, gain: 1.12 });
    cues.push({ time: bg4.start + 5.65, kind: 'pop_accent', pan: 0.3, gain: 1.15 });
  }

  const bg5 = byKind('badger_cobra_nap');
  if (bg5) {
    cues.push({ time: Math.max(0, bg5.start - 0.1), kind: 'transition_hit', pan: 0.45, gain: 1.15 });
    cues.push({ time: bg5.start + 0.9, kind: 'air_swipe', pan: 0.25, gain: 1.2 });
    cues.push({ time: bg5.start + 0.96, kind: 'bubble_pop', pan: 0, gain: 1.1 });
    cues.push({ time: bg5.start + 1.98, kind: 'whoosh_down', pan: -0.2, gain: 1.05 });
    [2.3, 2.75, 3.2, 3.65, 4.05].forEach((off, i) => {
      cues.push({ time: bg5.start + off, kind: 'clock_tick', pan: i % 2 === 0 ? -0.2 : 0.2, gain: 1.05 });
    });
    cues.push({ time: bg5.start + 4.45, kind: 'sparkle_ding', pan: 0, gain: 1.25 });
    cues.push({ time: bg5.start + 4.55, kind: 'comic_snap', pan: 0.2, gain: 1.15 });
    cues.push({ time: bg5.start + 5.35, kind: 'bubble_pop', pan: 0.15, gain: 1.08 });
  }

  const bg6 = byKind('badger_tv_finale');
  if (bg6) {
    cues.push({ time: Math.max(0, bg6.start - 0.1), kind: 'transition_hit', pan: -0.4, gain: 1.12 });
    cues.push({ time: bg6.start + 3.02, kind: 'chalk_win', pan: 0, gain: 1.18 });
    cues.push({ time: bg6.start + 4.3, kind: 'transition_hit', pan: 0.45, gain: 1.12 });
    cues.push({ time: bg6.start + 5.65, kind: 'stove_click', pan: -0.1, gain: 1.25 });
    cues.push({ time: bg6.start + 5.7, kind: 'whoosh_down', pan: 0.1, gain: 1.05 });
    cues.push({ time: bg6.end - 1.25, kind: 'finale_chord', pan: 0, gain: 1.15 });
  }

  // --- Episode 8: Uykuda Boşluğa Düşme (Original Duet Sync!) ---
  const hy1 = byKind('hypnic_bed_drop_hook');
  if (hy1) {
    cues.push({ time: hy1.start + 0.03, kind: 'whoosh_down', pan: 0, gain: 1.25 });
    cues.push({ time: hy1.start + 1.02, kind: 'transition_hit', pan: 0, gain: 1.28 });
    cues.push({ time: hy1.start + 1.1, kind: 'comic_snap', pan: -0.15, gain: 1.12 });
    cues.push({ time: hy1.start + 3.8, kind: 'whoosh_up', pan: 0.35, gain: 1.18 });
    cues.push({ time: hy1.start + 3.84, kind: 'sparkle_ding', pan: 0.35, gain: 1.28 });
    cues.push({ time: hy1.start + 3.88, kind: 'bubble_pop', pan: 0.3, gain: 1.15 });
  }

  const hy2 = byKind('hypnic_mert_reaction');
  if (hy2) {
    cues.push({ time: hy2.start + 0.04, kind: 'comic_snap', pan: 0, gain: 1.22 });
    cues.push({ time: hy2.start + 0.65, kind: 'bubble_pop', pan: -0.1, gain: 1.1 });
    cues.push({ time: hy2.start + 2.12, kind: 'transition_hit', pan: -0.45, gain: 1.18 });
    cues.push({ time: hy2.start + 2.52, kind: 'sparkle_ding', pan: 0.15, gain: 1.15 });
  }

  const hy3 = byKind('hypnic_brain_control_room');
  if (hy3) {
    cues.push({ time: Math.max(0, hy3.start - 0.1), kind: 'transition_hit', pan: 0.4, gain: 1.15 });
    [0.55, 1.45, 2.5, 3.65].forEach((off) => {
      cues.push({ time: hy3.start + off, kind: 'clock_tick', pan: 0, gain: 1.04 });
    });
    cues.push({ time: hy3.start + 4.45, kind: 'comic_snap', pan: 0, gain: 1.24 });
    cues.push({ time: hy3.start + 4.55, kind: 'bubble_pop', pan: 0.2, gain: 1.15 });
    cues.push({ time: hy3.start + 5.75, kind: 'clock_tick', pan: -0.25, gain: 1.1 });
    cues.push({ time: hy3.start + 6.65, kind: 'clock_tick', pan: 0.25, gain: 1.1 });
    cues.push({ time: hy3.start + 7.52, kind: 'whoosh_up', pan: 0, gain: 1.12 });
    cues.push({ time: hy3.start + 8.38, kind: 'wrist_grab', pan: 0, gain: 1.32 });
    cues.push({ time: hy3.start + 8.42, kind: 'transition_hit', pan: 0, gain: 1.28 });
  }

  const hy4 = byKind('hypnic_shock_jolt');
  if (hy4) {
    cues.push({ time: hy4.start + 0.15, kind: 'air_swipe', pan: -0.2, gain: 1.22 });
    cues.push({ time: hy4.start + 0.52, kind: 'sparkle_ding', pan: 0.2, gain: 1.2 });
    cues.push({ time: hy4.start + 1.4, kind: 'comic_snap', pan: 0, gain: 1.14 });
    cues.push({ time: hy4.start + 3.25, kind: 'transition_hit', pan: 0.45, gain: 1.22 });
    cues.push({ time: hy4.start + 3.38, kind: 'whoosh_up', pan: -0.2, gain: 1.12 });
    cues.push({ time: hy4.start + 5.22, kind: 'chalk_win', pan: 0.25, gain: 1.14 });
  }

  const hy5 = byKind('hypnic_ancestor_tree');
  if (hy5) {
    cues.push({ time: Math.max(0, hy5.start - 0.1), kind: 'transition_hit', pan: -0.45, gain: 1.15 });
    cues.push({ time: hy5.start + 3.25, kind: 'whoosh_down', pan: 0, gain: 1.0 });
    cues.push({ time: hy5.start + 4.42, kind: 'wrist_grab', pan: 0, gain: 1.25 });
    cues.push({ time: hy5.start + 4.48, kind: 'comic_snap', pan: 0.1, gain: 1.2 });
    cues.push({ time: hy5.start + 5.1, kind: 'bubble_pop', pan: 0.35, gain: 1.08 });
  }

  const hy6 = byKind('hypnic_triggers_rapid');
  if (hy6) {
    cues.push({ time: hy6.start + 0.04, kind: 'pop_accent', pan: -0.25, gain: 1.22 });
    cues.push({ time: hy6.start + 1.85, kind: 'comic_snap', pan: 0.25, gain: 1.24 });
    cues.push({ time: hy6.start + 3.15, kind: 'pop_accent', pan: -0.2, gain: 1.24 });
  }

  const hy7 = byKind('hypnic_finale_loop');
  if (hy7) {
    cues.push({ time: Math.max(0, hy7.start - 0.1), kind: 'transition_hit', pan: 0.4, gain: 1.15 });
    cues.push({ time: hy7.start + 0.18, kind: 'chalk_win', pan: 0, gain: 1.12 });
    cues.push({ time: hy7.start + 2.72, kind: 'whoosh_up', pan: 0, gain: 1.12 });
    cues.push({ time: hy7.start + 3.0, kind: 'sparkle_ding', pan: 0, gain: 1.2 });
    cues.push({ time: hy7.end - 1.2, kind: 'finale_chord', pan: 0, gain: 1.15 });
  }

  // --- Episode 9: Kendi Ses Kaydımız Neden Garip Geliyor? (Original 42.15s Sync!) ---
  const vo1 = byKind('voice_whatsapp_cringe_hook');
  if (vo1) {
    cues.push({ time: vo1.start + 0.04, kind: 'stove_click', pan: 0, gain: 1.2 });
    cues.push({ time: vo1.start + 0.14, kind: 'bubble_pop', pan: 0, gain: 1.15 });
    cues.push({ time: vo1.start + 0.88, kind: 'transition_hit', pan: -0.35, gain: 1.18 });
    cues.push({ time: vo1.start + 2.57, kind: 'whoosh_up', pan: 0.35, gain: 1.18 });
    cues.push({ time: vo1.start + 2.61, kind: 'sparkle_ding', pan: 0.35, gain: 1.26 });
    cues.push({ time: vo1.start + 2.66, kind: 'bubble_pop', pan: 0.3, gain: 1.14 });
  }

  const vo2 = byKind('voice_mert_denial');
  if (vo2) {
    cues.push({ time: vo2.start + 0.04, kind: 'comic_snap', pan: 0, gain: 1.26 });
    cues.push({ time: vo2.start + 0.88, kind: 'transition_hit', pan: -0.45, gain: 1.18 });
    cues.push({ time: vo2.start + 3.45, kind: 'sparkle_ding', pan: 0.15, gain: 1.18 });
  }

  const vo3 = byKind('voice_two_paths_xray');
  if (vo3) {
    cues.push({ time: Math.max(0, vo3.start - 0.1), kind: 'transition_hit', pan: 0.4, gain: 1.15 });
    cues.push({ time: vo3.start + 2.8, kind: 'bubble_pop', pan: -0.25, gain: 1.1 });
    cues.push({ time: vo3.start + 4.03, kind: 'comic_snap', pan: 0.15, gain: 1.22 });
    cues.push({ time: vo3.start + 4.12, kind: 'whoosh_up', pan: 0, gain: 1.12 });
    cues.push({ time: vo3.start + 7.12, kind: 'chalk_win', pan: 0, gain: 1.18 });
  }

  const vo4 = byKind('voice_phone_mic_truth');
  if (vo4) {
    cues.push({ time: Math.max(0, vo4.start - 0.1), kind: 'transition_hit', pan: -0.45, gain: 1.18 });
    cues.push({ time: vo4.start + 2.05, kind: 'comic_snap', pan: -0.2, gain: 1.2 });
    cues.push({ time: vo4.start + 3.96, kind: 'bubble_pop', pan: 0.35, gain: 1.12 });
  }

  const vo6 = byKind('voice_finale_cta');
  if (vo6) {
    cues.push({ time: Math.max(0, vo6.start - 0.1), kind: 'transition_hit', pan: 0.4, gain: 1.15 });
    cues.push({ time: vo6.start + 0.14, kind: 'chalk_win', pan: 0, gain: 1.12 });
    cues.push({ time: vo6.start + 4.0, kind: 'whoosh_up', pan: 0, gain: 1.14 });
    cues.push({ time: vo6.start + 4.25, kind: 'sparkle_ding', pan: 0, gain: 1.2 });
    cues.push({ time: vo6.end - 1.2, kind: 'finale_chord', pan: 0, gain: 1.15 });
  }

  // --- Episode 10: Süleymaniye & Devekuşu Yumurtası (Original 42.17s Sync!) ---
  const sn1 = byKind('sinan_egg_hook');
  if (sn1) {
    cues.push({ time: sn1.start + 0.1, kind: 'scale_chime', pan: -0.2, gain: 1.05 });
    cues.push({ time: sn1.start + 1.82, kind: 'comic_snap', pan: 0, gain: 1.18 });
    cues.push({ time: sn1.start + 1.9, kind: 'sparkle_ding', pan: 0.15, gain: 1.15 });
    cues.push({ time: sn1.start + 4.02, kind: 'transition_hit', pan: 0, gain: 1.18 });
    cues.push({ time: sn1.start + 4.35, kind: 'footstep', pan: -0.15, gain: 1.05 });
    cues.push({ time: sn1.start + 4.75, kind: 'footstep', pan: 0.1, gain: 1.05 });
  }

  const sn2 = byKind('sinan_weird_question');
  if (sn2) {
    cues.push({ time: Math.max(0, sn2.start - 0.1), kind: 'transition_hit', pan: -0.4, gain: 1.15 });
    cues.push({ time: sn2.start + 0.48, kind: 'bubble_pop', pan: -0.2, gain: 1.08 });
    cues.push({ time: sn2.start + 3.42, kind: 'stamp_thud', pan: 0, gain: 1.25 });
    cues.push({ time: sn2.start + 4.18, kind: 'bubble_pop', pan: 0.2, gain: 1.08 });
    cues.push({ time: sn2.start + 4.65, kind: 'stamp_thud', pan: 0, gain: 1.25 });
    cues.push({ time: sn2.start + 5.08, kind: 'sparkle_ding', pan: 0, gain: 1.24 });
  }

  const sn3 = byKind('sinan_spider_problem');
  if (sn3) {
    cues.push({ time: Math.max(0, sn3.start - 0.1), kind: 'transition_hit', pan: 0.4, gain: 1.15 });
    cues.push({ time: sn3.start + 0.3, kind: 'whoosh_up', pan: 0.2, gain: 1.05 });
    cues.push({ time: sn3.start + 3.35, kind: 'scale_chime', pan: 0.25, gain: 1.05 });
    cues.push({ time: sn3.start + 4.92, kind: 'transition_hit', pan: 0, gain: 1.18 });
    cues.push({ time: sn3.start + 5.42, kind: 'comic_snap', pan: -0.25, gain: 1.14 });
    cues.push({ time: sn3.start + 5.95, kind: 'bubble_pop', pan: 0.2, gain: 1.1 });
  }

  const sn4 = byKind('sinan_scent_shield');
  if (sn4) {
    cues.push({ time: Math.max(0, sn4.start - 0.1), kind: 'transition_hit', pan: -0.4, gain: 1.15 });
    cues.push({ time: sn4.start + 2.7, kind: 'color_sparkle', pan: 0, gain: 1.12 });
    cues.push({ time: sn4.start + 4.7, kind: 'chalk_win', pan: 0, gain: 1.12 });
    cues.push({ time: sn4.start + 6.58, kind: 'transition_hit', pan: 0.4, gain: 1.18 });
    cues.push({ time: sn4.start + 7.85, kind: 'sponge_boing', pan: 0, gain: 1.25 });
    cues.push({ time: sn4.start + 7.95, kind: 'air_swipe', pan: -0.35, gain: 1.15 });
    cues.push({ time: sn4.start + 8.08, kind: 'air_swipe', pan: 0.35, gain: 1.15 });
    cues.push({ time: sn4.start + 9.9, kind: 'chalk_win', pan: 0, gain: 1.22 });
    cues.push({ time: sn4.start + 10.0, kind: 'sparkle_ding', pan: 0, gain: 1.2 });
  }

  const sn5 = byKind('sinan_finale_cta');
  if (sn5) {
    cues.push({ time: Math.max(0, sn5.start - 0.1), kind: 'transition_hit', pan: 0.35, gain: 1.12 });
    cues.push({ time: sn5.start + 3.52, kind: 'whoosh_up', pan: 0, gain: 1.12 });
    cues.push({ time: sn5.start + 3.68, kind: 'sparkle_ding', pan: 0, gain: 1.2 });
    cues.push({ time: sn5.end - 1.25, kind: 'finale_chord', pan: 0, gain: 1.18 });
  }

  // --- Episode 11: Çay Bardağı Neden İnce Bellidir? (Original 39.90s Sync!) ---
  const te1 = byKind('tea_pour_hook');
  if (te1) {
    cues.push({ time: te1.start + 1.08, kind: 'door_open_soft', pan: -0.15, gain: 1.08 });
    cues.push({ time: te1.start + 1.85, kind: 'whoosh_up', pan: 0, gain: 0.92 });
    cues.push({ time: te1.start + 3.1, kind: 'glass_clink', pan: 0.12, gain: 1.04 });
    cues.push({ time: te1.start + 4.05, kind: 'transition_hit', pan: 0.35, gain: 1.05 });
    cues.push({ time: te1.start + 4.55, kind: 'tea_spoon_clink', pan: 0.28, gain: 0.92 });
  }

  const te2 = byKind('tea_myth_twist');
  if (te2) {
    cues.push({ time: Math.max(0, te2.start - 0.1), kind: 'transition_hit', pan: -0.32, gain: 1.05 });
    cues.push({ time: te2.start + 0.45, kind: 'sparkle_ding', pan: 0, gain: 1.04 });
    cues.push({ time: te2.start + 2.9, kind: 'whoosh_up', pan: -0.25, gain: 1.06 });
    cues.push({ time: te2.start + 3.4, kind: 'pop_accent', pan: -0.32, gain: 1.02 });
    cues.push({ time: te2.start + 4.08, kind: 'sparkle_ding', pan: 0.25, gain: 1.18 });
  }

  const te3 = byKind('tea_thermal_physics');
  if (te3) {
    cues.push({ time: Math.max(0, te3.start - 0.1), kind: 'transition_hit', pan: 0.35, gain: 1.08 });
    cues.push({ time: te3.start + 0.56, kind: 'bubble_pop', pan: 0.22, gain: 1.04 });
    cues.push({ time: te3.start + 2.2, kind: 'pop_accent', pan: 0.22, gain: 1.08 });
    cues.push({ time: te3.start + 4.58, kind: 'whoosh_down', pan: -0.25, gain: 1.1 });
    cues.push({ time: te3.start + 5.75, kind: 'scale_chime', pan: 0.26, gain: 1.12 });
    cues.push({ time: te3.start + 7.9, kind: 'chalk_win', pan: 0.18, gain: 1.12 });
  }

  const te4 = byKind('tea_ergo_clarity');
  if (te4) {
    cues.push({ time: Math.max(0, te4.start - 0.1), kind: 'transition_hit', pan: -0.32, gain: 1.08 });
    cues.push({ time: te4.start + 1.5, kind: 'color_sparkle', pan: 0, gain: 1.14 });
    cues.push({ time: te4.start + 4.92, kind: 'transition_hit', pan: 0.32, gain: 1.12 });
    cues.push({ time: te4.start + 5.78, kind: 'chalk_win', pan: 0.1, gain: 1.16 });
    cues.push({ time: te4.start + 5.95, kind: 'sparkle_ding', pan: 0, gain: 1.14 });
  }

  const te5 = byKind('tea_finale_cta');
  if (te5) {
    cues.push({ time: Math.max(0, te5.start - 0.1), kind: 'transition_hit', pan: 0.28, gain: 1.06 });
    cues.push({ time: te5.start + 0.45, kind: 'tea_spoon_clink', pan: 0.25, gain: 1.05 });
    cues.push({ time: te5.start + 4.7, kind: 'whoosh_up', pan: 0, gain: 1.06 });
    cues.push({ time: te5.start + 4.86, kind: 'sparkle_ding', pan: 0, gain: 1.16 });
    cues.push({ time: te5.start + 6.55, kind: 'whoosh_down', pan: 0, gain: 0.94 });
    cues.push({ time: te5.end - 1.25, kind: 'finale_chord', pan: 0, gain: 1.18 });
  }

  // --- Episode 12: Kulak Kurdu (33.69s Clean Editorial Duet + Comedic Silence Drop!) ---
  const ew1 = byKind('earworm_hum_hook');
  if (ew1) {
    cues.push({ time: ew1.start + 0.12, kind: 'bubble_pop', pan: -0.25, gain: 0.85 });
    // Crisp exasperation slam right when Mert bursts out "Ya yeter!" (3.24s)
    cues.push({ time: ew1.start + 3.24, kind: 'comic_snap', pan: -0.15, gain: 1.18 });
    cues.push({ time: ew1.start + 4.18, kind: 'bubble_pop', pan: -0.2, gain: 1.0 });
  }

  const ew2 = byKind('earworm_reveal');
  if (ew2) {
    cues.push({ time: ew2.start + 0.48, kind: 'bubble_pop', pan: 0.25, gain: 1.0 });
    // "kulak kurdu girmiş" title reveal chime
    cues.push({ time: ew2.start + 2.25, kind: 'sparkle_ding', pan: 0, gain: 1.12 });
    cues.push({ time: ew2.start + 4.05, kind: 'whoosh_up', pan: 0, gain: 0.95 });
  }

  const ew3 = byKind('earworm_vinyl_loop');
  if (ew3) {
    cues.push({ time: Math.max(0, ew3.start - 0.08), kind: 'whip_whoosh', pan: 0.3, gain: 0.92 });
    cues.push({ time: ew3.start + 2.7, kind: 'pop_accent', pan: 0, gain: 1.08 });
    // Vinyl record skip ticks right on "bozuk plak gibi sürekli başa sarar"
    cues.push({ time: ew3.start + 5.1, kind: 'valve_click', pan: -0.2, gain: 1.14 });
    cues.push({ time: ew3.start + 6.15, kind: 'clock_rewind', pan: 0, gain: 1.08 });
    cues.push({ time: ew3.start + 7.25, kind: 'valve_click', pan: 0.2, gain: 1.1 });
  }

  const ew4 = byKind('earworm_two_fixes');
  if (ew4) {
    cues.push({ time: Math.max(0, ew4.start - 0.08), kind: 'whip_whoosh', pan: -0.3, gain: 0.92 });
    // Card 1: Finish the song -> 100% complete chime!
    cues.push({ time: ew4.start + 2.32, kind: 'bubble_pop', pan: -0.2, gain: 1.08 });
    cues.push({ time: ew4.start + 4.35, kind: 'chalk_win', pan: 0, gain: 1.14 });
    // Card 2: Chew gum -> crisp pop!
    cues.push({ time: ew4.start + 5.4, kind: 'bubble_pop', pan: 0.2, gain: 1.12 });
    cues.push({ time: ew4.start + 6.95, kind: 'sparkle_ding', pan: 0.15, gain: 1.12 });
  }

  const ew5 = byKind('earworm_gum_finale');
  if (ew5) {
    // Gum chew -> orbiting music notes POP and vanish into dead comedic silence!
    cues.push({ time: ew5.start + 0.14, kind: 'bubble_pop', pan: -0.2, gain: 1.05 });
    cues.push({ time: ew5.start + 0.36, kind: 'sparkle_ding', pan: 0, gain: 1.24 });
    cues.push({ time: ew5.start + 0.4, kind: 'bubble_pop', pan: 0.18, gain: 1.12 });
    // Warm closing chord on the clean in-room comment card right after "Harbiden sustu!"
    cues.push({ time: ew5.start + 1.98, kind: 'finale_chord', pan: 0, gain: 1.15 });
  }

  // --- Episode 13: Yıldırım Çarparsa Vücuduna Ne Olur? (37.30s Orhan + Mert!) ---
  const ln1 = byKind('lightning_90_hook');
  if (ln1) {
    cues.push({ time: ln1.start + 0.12, kind: 'anger_boom', pan: 0.1, gain: 1.15 });
    cues.push({ time: ln1.start + 0.16, kind: 'pulse_burst', pan: 0.22, gain: 0.92 });
    cues.push({ time: ln1.start + 1.58, kind: 'stamp_thud', pan: 0, gain: 1.05 });
  }

  const ln2 = byKind('lightning_sun_react');
  if (ln2) {
    cues.push({ time: Math.max(0, ln2.start - 0.04), kind: 'whip_whoosh', pan: 0.25, gain: 0.92 });
    cues.push({ time: ln2.start + 0.78, kind: 'pop_accent', pan: -0.3, gain: 0.85 });
    cues.push({ time: ln2.start + 1.38, kind: 'pulse_burst', pan: 0.3, gain: 0.88 });
  }

  const ln3 = byKind('lightning_flashover_xray');
  if (ln3) {
    cues.push({ time: Math.max(0, ln3.start - 0.04), kind: 'whip_whoosh', pan: -0.25, gain: 0.94 });
    cues.push({ time: ln3.start + 1.9, kind: 'tension_riser', pan: 0.18, gain: 0.72 });
    cues.push({ time: ln3.start + 3.55, kind: 'clock_tick', pan: 0, gain: 0.88 });
    cues.push({ time: ln3.start + 4.35, kind: 'clock_tick', pan: 0, gain: 0.88 });
    cues.push({ time: ln3.start + 5.15, kind: 'comic_snap', pan: 0, gain: 1.1 });
    cues.push({ time: ln3.start + 7.25, kind: 'heartbeat_pulse', pan: -0.2, gain: 0.95 });
    cues.push({ time: ln3.start + 8.35, kind: 'spray_hiss', pan: 0.28, gain: 0.75 });
    cues.push({ time: ln3.start + 10.6, kind: 'sparkle_ding', pan: 0.15, gain: 0.9 });
  }

  const ln4 = byKind('lightning_lichtenberg');
  if (ln4) {
    cues.push({ time: Math.max(0, ln4.start - 0.04), kind: 'whoosh_up', pan: 0, gain: 0.88 });
    cues.push({ time: ln4.start + 1.4, kind: 'gold_bloom', pan: 0, gain: 0.88 });
    cues.push({ time: ln4.start + 5.32, kind: 'stamp_thud', pan: 0, gain: 1.02 });
  }

  const ln5 = byKind('lightning_tree_finale');
  if (ln5) {
    cues.push({ time: Math.max(0, ln5.start - 0.04), kind: 'whip_whoosh', pan: 0.22, gain: 0.88 });
    cues.push({ time: ln5.start + 2.55, kind: 'anger_boom', pan: 0.35, gain: 1.08 });
    cues.push({ time: ln5.start + 2.65, kind: 'sponge_boing', pan: -0.2, gain: 0.92 });
    cues.push({ time: ln5.start + 5.05, kind: 'pop_accent', pan: -0.15, gain: 0.86 });
    cues.push({ time: ln5.start + 7.42, kind: 'finale_chord', pan: 0, gain: 1.15 });
  }

  return cues;
}

function createNoiseBuffer(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const rand = mulberry32(seed);
  for (let i = 0; i < len; i++) data[i] = rand() * 2 - 1;
  return buf;
}

/**
 * Paul Kellet -3 dB/oct Pink Noise buffer — sounds genuinely like real air, rain, water,
 * cloth, footsteps, and studio cinema whip-swishes instead of harsh white static!
 */
function createPinkNoiseBuffer(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const rand = mulberry32(seed);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  let maxVal = 0.01;
  for (let i = 0; i < len; i++) {
    const white = rand() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const sample = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    data[i] = sample;
    const a = Math.abs(sample);
    if (a > maxVal) maxVal = a;
  }
  const inv = 0.92 / maxVal;
  for (let i = 0; i < len; i++) data[i] *= inv;
  return buf;
}

function schedulePluck(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  time: number,
  freq: number,
  dur: number,
  gainVal: number,
  pan = 0
) {
  const osc = ctx.createOscillator();
  const h2 = ctx.createOscillator();
  const g = ctx.createGain();
  const panner = ctx.createStereoPanner();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, time);
  h2.type = 'sine';
  h2.frequency.setValueAtTime(freq * 2, time);

  const hg = ctx.createGain();
  hg.gain.setValueAtTime(0.18, time);

  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gainVal, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  panner.pan.setValueAtTime(pan, time);

  osc.connect(g);
  h2.connect(hg);
  hg.connect(g);
  g.connect(panner);
  panner.connect(dest);

  osc.start(time);
  h2.start(time);
  osc.stop(time + dur + 0.02);
  h2.stop(time + dur + 0.02);
}

function scheduleSfx(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  cue: SoundCue,
  noiseBuf: AudioBuffer,
  pinkBuf: AudioBuffer
) {
  const t = Math.max(0.005, cue.time);
  const cueGain = ctx.createGain();
  cueGain.gain.setValueAtTime(cue.gain ?? 1.0, t);
  const panner = ctx.createStereoPanner();
  panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, cue.pan ?? 0)), t);
  cueGain.connect(panner);
  panner.connect(dest);

  const out: AudioNode = cueGain;
  const g = ctx.createGain();
  g.connect(out);

  switch (cue.kind) {
    case 'sponge_boing': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(120, t + 0.12);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.24);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.3);
      break;
    }
    case 'stamp_thud': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.22);
      break;
    }
    case 'woodpecker_drum': {
      // Authentic rapid hollow-wood woodpecker drumming (~16 knocks/sec!)
      for (let i = 0; i < 26; i++) {
        const kt = t + i * 0.072;
        const osc = ctx.createOscillator();
        const kg = ctx.createGain();
        osc.type = 'triangle';
        const baseF = 620 + (i % 3) * 45;
        osc.frequency.setValueAtTime(baseF, kt);
        osc.frequency.exponentialRampToValueAtTime(240, kt + 0.028);
        kg.gain.setValueAtTime(0.18, kt);
        kg.gain.exponentialRampToValueAtTime(0.0001, kt + 0.036);
        osc.connect(kg);
        kg.connect(dest);
        osc.start(kt);
        osc.stop(kt + 0.042);
      }
      break;
    }
    case 'hammer_clink': {
      // Crisp solid steel hammer impact on nail
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, t);
      osc.frequency.exponentialRampToValueAtTime(480, t + 0.12);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.18);

      const low = ctx.createOscillator();
      const lg = ctx.createGain();
      low.type = 'sine';
      low.frequency.setValueAtTime(180, t);
      low.frequency.exponentialRampToValueAtTime(58, t + 0.1);
      lg.gain.setValueAtTime(0.32, t);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      low.connect(lg);
      lg.connect(dest);
      low.start(t);
      low.stop(t + 0.14);
      break;
    }
    case 'shock_thump': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.22);
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.3);
      break;
    }
    case 'scale_chime': {
      schedulePluck(ctx, out, t, 523.25, 0.35, 0.2, -0.25);
      schedulePluck(ctx, out, t + 0.1, 659.25, 0.42, 0.2, 0.25);
      break;
    }
    case 'chalk_win': {
      schedulePluck(ctx, dest, t, 440, 0.25, 0.18, -0.2);
      schedulePluck(ctx, dest, t + 0.09, 554.37, 0.28, 0.2, 0);
      schedulePluck(ctx, dest, t + 0.18, 659.25, 0.38, 0.22, 0.2);
      break;
    }
    case 'whip_whoosh': {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, t);
      bp.frequency.exponentialRampToValueAtTime(2100, t + 0.09);
      bp.frequency.exponentialRampToValueAtTime(520, t + 0.22);
      bp.Q.setValueAtTime(1.8, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + 0.25);
      break;
    }
    case 'page_flip': {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, t);
      bp.Q.setValueAtTime(1.4, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + 0.2);
      break;
    }
    case 'footstep': {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, t);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      src.connect(lp);
      lp.connect(g);
      src.start(t);
      src.stop(t + 0.095);

      const heel = ctx.createOscillator();
      const hg = ctx.createGain();
      heel.type = 'sine';
      heel.frequency.setValueAtTime(145, t);
      heel.frequency.exponentialRampToValueAtTime(52, t + 0.055);
      hg.gain.setValueAtTime(0.16, t);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);
      heel.connect(hg);
      hg.connect(out);
      heel.start(t);
      heel.stop(t + 0.075);
      break;
    }
    case 'comic_snap': {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.07);
      g.gain.setValueAtTime(0.26, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.1);
      break;
    }
    case 'finale_chord': {
      // Warm G-Major 9 acoustic arpeggio resolving smoothly into the closing hold!
      [196.0, 392.0, 493.88, 587.33, 739.99].forEach((f, idx) => {
        schedulePluck(ctx, out, t + idx * 0.045, f, 1.35, 0.16, (idx - 2) * 0.16);
      });
      break;
    }
    case 'spray_hiss': {
      // High-pressure 100°C boiling steam burst
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, t);
      bp.frequency.exponentialRampToValueAtTime(3400, t + 0.18);
      bp.frequency.exponentialRampToValueAtTime(1200, t + 0.85);
      bp.Q.setValueAtTime(1.2, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + 0.94);
      break;
    }
    case 'valve_click': {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(840, t);
      osc.frequency.exponentialRampToValueAtTime(290, t + 0.06);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.09);
      break;
    }
    case 'boil_bubble': {
      // Rapid boiling reaction pops
      for (let i = 0; i < 8; i++) {
        const bt = t + i * 0.11;
        const osc = ctx.createOscillator();
        const bg = ctx.createGain();
        osc.type = 'sine';
        const f0 = 320 + (i % 4) * 110;
        osc.frequency.setValueAtTime(f0, bt);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, bt + 0.065);
        bg.gain.setValueAtTime(0.16, bt);
        bg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.075);
        osc.connect(bg);
        bg.connect(dest);
        osc.start(bt);
        osc.stop(bt + 0.085);
      }
      break;
    }
    case 'pulse_burst': {
      // Rapid machine-gun pulsed chemical steam micro-bursts!
      for (let i = 0; i < 16; i++) {
        const pt = t + i * 0.095;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200 + (i % 3) * 350, pt);
        bp.Q.setValueAtTime(2.0, pt);
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.2, pt);
        pg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.06);
        src.connect(bp);
        bp.connect(pg);
        pg.connect(dest);
        src.start(pt);
        src.stop(pt + 0.07);
      }
      break;
    }
    case 'clock_rewind': {
      // Crisp backward mechanical ratchet ticks + rising time-rewind shimmer!
      for (let i = 0; i < 9; i++) {
        const ct = t + i * 0.068;
        schedulePluck(ctx, dest, ct, 420 + i * 55, 0.09, 0.16, (i % 2 === 0 ? -0.25 : 0.25));
      }
      break;
    }
    case 'bubble_chime': {
      // Luminous underwater bubble arpeggio
      [340, 480, 620, 790].forEach((f, idx) => {
        const bt = t + idx * 0.075;
        const osc = ctx.createOscillator();
        const bg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, bt);
        osc.frequency.exponentialRampToValueAtTime(f * 1.45, bt + 0.09);
        bg.gain.setValueAtTime(0.16, bt);
        bg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.12);
        osc.connect(bg);
        bg.connect(dest);
        osc.start(bt);
        osc.stop(bt + 0.14);
      });
      break;
    }
    case 'fish_chomp': {
      // Comic underwater jaw snap!
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(78, t + 0.11);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.16);
      break;
    }
    case 'heartbeat_pulse': {
      // Soft cinematic double-thump biological heartbeat (lub-dub)
      [0, 0.22].forEach((offset, i) => {
        const ht = t + offset;
        const osc = ctx.createOscillator();
        const hg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 92 : 76, ht);
        osc.frequency.exponentialRampToValueAtTime(38, ht + 0.14);
        hg.gain.setValueAtTime(i === 0 ? 0.3 : 0.22, ht);
        hg.gain.exponentialRampToValueAtTime(0.0001, ht + 0.18);
        osc.connect(hg);
        hg.connect(dest);
        osc.start(ht);
        osc.stop(ht + 0.2);
      });
      break;
    }
    case 'water_drop': {
      // Pure crystalline teardrop plink!
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(1280, t + 0.12);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.2);
      break;
    }
    case 'color_sparkle': {
      // 5 ascending crystalline plucks synced to the 5 red shades fanning out!
      [523.25, 587.33, 659.25, 783.99, 987.77].forEach((f, idx) => {
        schedulePluck(ctx, dest, t + idx * 0.44, f, 0.32, 0.14, (idx - 2) * 0.16);
      });
      break;
    }
    case 'camera_shutter': {
      // Realistic crisp mechanical camera shutter double-click + subtle flash pop!
      [0, 0.055].forEach((offset, idx) => {
        const ct = t + offset;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(idx === 0 ? 3400 : 2600, ct);
        hp.Q.setValueAtTime(2.2, ct);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(idx === 0 ? 0.34 : 0.24, ct);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.042);
        src.connect(hp);
        hp.connect(cg);
        cg.connect(dest);
        src.start(ct);
        src.stop(ct + 0.05);
      });
      const clickOsc = ctx.createOscillator();
      const og = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(980, t);
      clickOsc.frequency.exponentialRampToValueAtTime(220, t + 0.04);
      og.gain.setValueAtTime(0.24, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
      clickOsc.connect(og);
      og.connect(dest);
      clickOsc.start(t);
      clickOsc.stop(t + 0.055);
      break;
    }
    case 'stone_thud': {
      // HEAVY cinema boulder slam: deep punchy sub-drop + rock crunch crack!
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(124, t);
      sub.frequency.exponentialRampToValueAtTime(32, t + 0.36);
      g.gain.setValueAtTime(0.82, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      sub.connect(g);
      sub.start(t);
      sub.stop(t + 0.5);

      // Punchy mid-bass body thump (heard clearly on phone speakers!)
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(220, t);
      body.frequency.exponentialRampToValueAtTime(62, t + 0.18);
      bg.gain.setValueAtTime(0.56, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      body.connect(bg);
      bg.connect(out);
      body.start(t);
      body.stop(t + 0.24);

      // Crisp stone grit impact burst
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.62, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(out);
      src.start(t);
      src.stop(t + 0.22);
      break;
    }
    case 'car_horn_distant': {
      // Unmistakable rainy-street dual-tone car horn!
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1250, t);
      lp.connect(g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.03);
      g.gain.setValueAtTime(0.26, t + 0.42);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      [370, 466.16].forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        osc.connect(lp);
        osc.start(t);
        osc.stop(t + 0.65);
      });
      break;
    }
    case 'glass_spill': {
      // Realistic glass tipping & rolling clatter + wideband pink-noise water splash + micro-droplets!
      [
        { off: 0, f: 2240, amp: 0.48, dur: 0.16 },
        { off: 0.085, f: 1860, amp: 0.34, dur: 0.14 },
        { off: 0.18, f: 1490, amp: 0.22, dur: 0.12 },
      ].forEach((c) => {
        const ct = t + c.off;
        const clink = ctx.createOscillator();
        const cg = ctx.createGain();
        clink.type = 'triangle';
        clink.frequency.setValueAtTime(c.f, ct);
        clink.frequency.exponentialRampToValueAtTime(c.f * 0.72, ct + c.dur);
        cg.gain.setValueAtTime(c.amp, ct);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + c.dur + 0.03);
        clink.connect(cg);
        cg.connect(out);
        clink.start(ct);
        clink.stop(ct + c.dur + 0.04);
      });

      // Full-body rushing water wash (resonant lowpass pink noise!)
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4200, t + 0.03);
      lp.frequency.exponentialRampToValueAtTime(950, t + 0.68);
      lp.Q.setValueAtTime(1.6, t);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(320, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.85, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.74);
      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      src.start(t + 0.02);
      src.stop(t + 0.78);

      // 5 crisp scattering micro-droplet splashes
      [0.14, 0.22, 0.31, 0.42, 0.54].forEach((off, idx) => {
        const dt = t + off;
        const osc = ctx.createOscillator();
        const dg = ctx.createGain();
        osc.type = 'sine';
        const f0 = 680 + (idx % 3) * 260;
        osc.frequency.setValueAtTime(f0, dt);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, dt + 0.045);
        dg.gain.setValueAtTime(0.24 - idx * 0.03, dt);
        dg.gain.exponentialRampToValueAtTime(0.0001, dt + 0.06);
        osc.connect(dg);
        dg.connect(out);
        osc.start(dt);
        osc.stop(dt + 0.07);
      });
      break;
    }
    case 'anger_boom': {
      // MASSIVE cinematic sub-explosion + crack right at the crimson outburst beat!
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(160, t);
      sub.frequency.exponentialRampToValueAtTime(28, t + 0.68);
      g.gain.setValueAtTime(0.95, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      sub.connect(g);
      sub.start(t);
      sub.stop(t + 0.88);

      const punch = ctx.createOscillator();
      const pg = ctx.createGain();
      punch.type = 'sawtooth';
      punch.frequency.setValueAtTime(260, t);
      punch.frequency.exponentialRampToValueAtTime(55, t + 0.22);
      const plp = ctx.createBiquadFilter();
      plp.type = 'lowpass';
      plp.frequency.setValueAtTime(680, t);
      pg.gain.setValueAtTime(0.45, t);
      pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      punch.connect(plp);
      plp.connect(pg);
      pg.connect(out);
      punch.start(t);
      punch.stop(t + 0.28);

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, t);
      bp.Q.setValueAtTime(0.7, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.88, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      src.start(t);
      src.stop(t + 0.35);
      break;
    }
    case 'transition_hit': {
      // TRUE STUDIO CAMERA WHIP-SWISH (just like Gaz_Kokan_Evde!):
      // Wideband pink-noise resonant lowpass sweep + live stereo pan across ears + tight mid-chest thump!
      const dir = (cue.pan ?? 0) >= 0 ? 1 : -1;
      panner.pan.setValueAtTime(-0.62 * dir, t);
      panner.pan.linearRampToValueAtTime(0.62 * dir, t + 0.28);

      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(260, t);
      lp.frequency.exponentialRampToValueAtTime(4800, t + 0.12);
      lp.frequency.exponentialRampToValueAtTime(340, t + 0.3);
      lp.Q.setValueAtTime(2.5, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.95, t + 0.11);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      src.connect(lp);
      lp.connect(g);
      src.start(t);
      src.stop(t + 0.36);

      // Tight resonant cinema impact hit right at the transition apex (+0.11s)
      const ht = t + 0.11;
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(165, ht);
      sub.frequency.exponentialRampToValueAtTime(48, ht + 0.22);
      sg.gain.setValueAtTime(0.76, ht);
      sg.gain.exponentialRampToValueAtTime(0.0001, ht + 0.28);
      sub.connect(sg);
      sg.connect(out);
      sub.start(ht);
      sub.stop(ht + 0.3);

      const mid = ctx.createOscillator();
      const mg = ctx.createGain();
      mid.type = 'triangle';
      mid.frequency.setValueAtTime(420, ht);
      mid.frequency.exponentialRampToValueAtTime(120, ht + 0.11);
      mg.gain.setValueAtTime(0.56, ht);
      mg.gain.exponentialRampToValueAtTime(0.0001, ht + 0.15);
      mid.connect(mg);
      mg.connect(out);
      mid.start(ht);
      mid.stop(ht + 0.17);
      break;
    }
    case 'pop_accent': {
      // Crisp modern Shorts emphasis woody-pop!
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(190, t + 0.085);
      g.gain.setValueAtTime(0.64, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.13);

      const hi = ctx.createOscillator();
      const hg = ctx.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(1480, t);
      hi.frequency.exponentialRampToValueAtTime(840, t + 0.055);
      hg.gain.setValueAtTime(0.32, t);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      hi.connect(hg);
      hg.connect(out);
      hi.start(t);
      hi.stop(t + 0.085);
      break;
    }
    case 'bubble_pop': {
      // Iconic viral YouTube Shorts upward "bloop-pop!" (exactly like badge/text reveals in reference Shorts!)
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(270, t);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.055);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.68, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + 0.095);

      // Tiny crisp percussive wood-click overtone at pop peak
      const clk = ctx.createOscillator();
      const cg = ctx.createGain();
      clk.type = 'triangle';
      clk.frequency.setValueAtTime(1650, t + 0.032);
      clk.frequency.exponentialRampToValueAtTime(980, t + 0.062);
      cg.gain.setValueAtTime(0.28, t + 0.032);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      clk.connect(cg);
      cg.connect(out);
      clk.start(t + 0.032);
      clk.stop(t + 0.08);
      break;
    }
    case 'clock_tick': {
      // Crisp mechanical wall-clock tick-tock burst (4 rapid clean clicks, just like reference clock shots!)
      [0, 0.22, 0.44, 0.66].forEach((offset, idx) => {
        const ct = t + offset;
        const osc = ctx.createOscillator();
        const cg = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 1950 : 1480, ct);
        osc.frequency.exponentialRampToValueAtTime(480, ct + 0.025);
        cg.gain.setValueAtTime(0.46, ct);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.035);
        osc.connect(cg);
        cg.connect(out);
        osc.start(ct);
        osc.stop(ct + 0.042);
      });
      break;
    }
    case 'sparkle_ding': {
      // Bright glassy glockenspiel bell-ding + sparkle harmonic (for key insights & emotional reveals!)
      [
        { offset: 0, f: 1174.66, amp: 0.34, dur: 0.42 }, // D6
        { offset: 0.065, f: 1760.0, amp: 0.28, dur: 0.48 }, // A6
        { offset: 0.13, f: 2349.32, amp: 0.2, dur: 0.52 }, // D7
      ].forEach((n) => {
        const nt = t + n.offset;
        const osc = ctx.createOscillator();
        const ng = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f, nt);
        ng.gain.setValueAtTime(0.0001, nt);
        ng.gain.linearRampToValueAtTime(n.amp, nt + 0.006);
        ng.gain.exponentialRampToValueAtTime(0.0001, nt + n.dur);
        osc.connect(ng);
        ng.connect(out);
        osc.start(nt);
        osc.stop(nt + n.dur + 0.02);
      });
      break;
    }
    case 'whoosh_up': {
      // Wideband studio cinema upward whip-swish (pink noise + resonant lowpass + stereo glide!)
      panner.pan.setValueAtTime(-0.55, t);
      panner.pan.linearRampToValueAtTime(0.55, t + 0.26);

      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, t);
      lp.frequency.exponentialRampToValueAtTime(4600, t + 0.18);
      lp.frequency.exponentialRampToValueAtTime(950, t + 0.28);
      lp.Q.setValueAtTime(2.6, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.92, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.29);
      src.connect(lp);
      lp.connect(g);
      src.start(t);
      src.stop(t + 0.31);

      const tone = ctx.createOscillator();
      const tg = ctx.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(210, t);
      tone.frequency.exponentialRampToValueAtTime(720, t + 0.2);
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.24, t + 0.1);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      tone.connect(tg);
      tg.connect(out);
      tone.start(t);
      tone.stop(t + 0.26);
      break;
    }
    case 'whoosh_down': {
      // Wideband studio cinema downward whip-swish (fast falling rush!)
      panner.pan.setValueAtTime(0.55, t);
      panner.pan.linearRampToValueAtTime(-0.55, t + 0.28);

      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4400, t);
      lp.frequency.exponentialRampToValueAtTime(260, t + 0.26);
      lp.Q.setValueAtTime(2.4, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.92, t + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      src.connect(lp);
      lp.connect(g);
      src.start(t);
      src.stop(t + 0.32);

      const tone = ctx.createOscillator();
      const tg = ctx.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(660, t);
      tone.frequency.exponentialRampToValueAtTime(145, t + 0.25);
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.24, t + 0.06);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
      tone.connect(tg);
      tg.connect(out);
      tone.start(t);
      tone.stop(t + 0.29);
      break;
    }
    case 'door_open': {
      // REALISTIC APARTMENT DOOR (just like 00:00 of Gaz_Kokan_Evde!):
      // 1) Crisp brass keys -> 2) heavy metal latch double-click -> 3) multi-formant wooden hinge creak!
      [0, 0.065, 0.125].forEach((offset, i) => {
        const kt = t + offset;
        const osc = ctx.createOscillator();
        const kg = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(i === 0 ? 4400 : i === 1 ? 3750 : 5100, kt);
        osc.frequency.exponentialRampToValueAtTime(2800, kt + 0.05);
        kg.gain.setValueAtTime(0.32, kt);
        kg.gain.exponentialRampToValueAtTime(0.0001, kt + 0.065);
        osc.connect(kg);
        kg.connect(out);
        osc.start(kt);
        osc.stop(kt + 0.075);
      });
      // 2) Heavy double-click deadbolt + handle unlatch
      [0.2, 0.27].forEach((offset, idx) => {
        const lt = t + offset;
        const latchSrc = ctx.createBufferSource();
        latchSrc.buffer = pinkBuf;
        const lbp = ctx.createBiquadFilter();
        lbp.type = 'bandpass';
        lbp.frequency.setValueAtTime(idx === 0 ? 2800 : 1900, lt);
        lbp.Q.setValueAtTime(1.8, lt);
        const lg = ctx.createGain();
        lg.gain.setValueAtTime(idx === 0 ? 0.95 : 0.78, lt);
        lg.gain.exponentialRampToValueAtTime(0.0001, lt + 0.055);
        latchSrc.connect(lbp);
        lbp.connect(lg);
        lg.connect(out);
        latchSrc.start(lt);
        latchSrc.stop(lt + 0.065);

        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(idx === 0 ? 640 : 420, lt);
        body.frequency.exponentialRampToValueAtTime(135, lt + 0.055);
        bg.gain.setValueAtTime(idx === 0 ? 0.65 : 0.55, lt);
        bg.gain.exponentialRampToValueAtTime(0.0001, lt + 0.068);
        body.connect(bg);
        bg.connect(out);
        body.start(lt);
        body.stop(lt + 0.075);
      });

      // 3) Authentic multi-formant wooden hinge creak (3 resonant wood cavities excited by irregular friction)
      const ct = t + 0.36;
      const creak = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      creak.type = 'sawtooth';
      creak.frequency.setValueAtTime(92, ct);
      creak.frequency.linearRampToValueAtTime(138, ct + 0.16);
      creak.frequency.linearRampToValueAtTime(104, ct + 0.34);
      creak.frequency.linearRampToValueAtTime(148, ct + 0.52);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(19, ct);
      modG.gain.setValueAtTime(18, ct);
      mod.connect(modG);
      modG.connect(creak.frequency);

      [390, 790, 1460].forEach((formantF, fIdx) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(formantF, ct);
        bp.Q.setValueAtTime(fIdx === 0 ? 4.5 : 6.0, ct);
        const fg = ctx.createGain();
        fg.gain.setValueAtTime(0.0001, ct);
        fg.gain.linearRampToValueAtTime(fIdx === 1 ? 0.55 : 0.38, ct + 0.09);
        fg.gain.linearRampToValueAtTime(fIdx === 1 ? 0.42 : 0.28, ct + 0.38);
        fg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.58);
        creak.connect(bp);
        bp.connect(fg);
        fg.connect(out);
      });
      creak.start(ct);
      mod.start(ct);
      creak.stop(ct + 0.62);
      mod.stop(ct + 0.62);
      break;
    }
    case 'door_open_soft': {
      // Gentle midnight bedroom door latch + soft realistic multi-formant wood creak
      const latch = ctx.createOscillator();
      const lg = ctx.createGain();
      latch.type = 'triangle';
      latch.frequency.setValueAtTime(540, t);
      latch.frequency.exponentialRampToValueAtTime(175, t + 0.05);
      lg.gain.setValueAtTime(0.5, t);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      latch.connect(lg);
      lg.connect(out);
      latch.start(t);
      latch.stop(t + 0.075);

      const ct = t + 0.14;
      const creak = ctx.createOscillator();
      creak.type = 'sawtooth';
      creak.frequency.setValueAtTime(84, ct);
      creak.frequency.linearRampToValueAtTime(118, ct + 0.46);
      [420, 860].forEach((f, idx) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(f, ct);
        bp.Q.setValueAtTime(5.5, ct);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, ct);
        cg.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.42, ct + 0.14);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.6);
        creak.connect(bp);
        bp.connect(cg);
        cg.connect(out);
      });
      creak.start(ct);
      creak.stop(ct + 0.64);
      break;
    }
    case 'door_close': {
      // Authentic wooden bedroom door slam/shut: hollow wooden frame resonance + heavy latch snap!
      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(148, t);
      thud.frequency.exponentialRampToValueAtTime(44, t + 0.17);
      tg.gain.setValueAtTime(0.84, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      thud.connect(tg);
      tg.connect(out);
      thud.start(t);
      thud.stop(t + 0.26);

      // Hollow wood-frame body knock (audible clearly on phone speakers!)
      const wood = ctx.createOscillator();
      const wg = ctx.createGain();
      wood.type = 'triangle';
      wood.frequency.setValueAtTime(340, t);
      wood.frequency.exponentialRampToValueAtTime(110, t + 0.09);
      wg.gain.setValueAtTime(0.58, t);
      wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      wood.connect(wg);
      wg.connect(out);
      wood.start(t);
      wood.stop(t + 0.14);

      const ct = t + 0.025;
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1950, ct);
      bp.Q.setValueAtTime(1.4, ct);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.88, ct);
      ng.gain.exponentialRampToValueAtTime(0.0001, ct + 0.085);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      src.start(ct);
      src.stop(ct + 0.095);
      break;
    }
    case 'alarm_beep': {
      // Crystal-clear bedside digital alarm double-beep!
      [0, 0.17].forEach((offset) => {
        const bt = t + offset;
        const osc = ctx.createOscillator();
        const bg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2960, bt);
        bg.gain.setValueAtTime(0.0001, bt);
        bg.gain.linearRampToValueAtTime(0.28, bt + 0.008);
        bg.gain.setValueAtTime(0.26, bt + 0.08);
        bg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.11);
        osc.connect(bg);
        bg.connect(out);
        osc.start(bt);
        osc.stop(bt + 0.12);
      });
      break;
    }
    case 'air_swipe': {
      // Sharp fast blade/air cut!
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3600, t);
      bp.frequency.exponentialRampToValueAtTime(980, t + 0.16);
      bp.Q.setValueAtTime(1.2, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.82, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + 0.2);
      break;
    }
    case 'phone_vibrate': {
      // Loud clear smartphone buzz-buzz on wooden desk!
      [0, 0.25].forEach((offset) => {
        const vt = t + offset;
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const vg = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(165, vt);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(680, vt);
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(30, vt);
        lfoGain.gain.setValueAtTime(14, vt);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        vg.gain.setValueAtTime(0.0001, vt);
        vg.gain.linearRampToValueAtTime(0.42, vt + 0.02);
        vg.gain.setValueAtTime(0.38, vt + 0.15);
        vg.gain.exponentialRampToValueAtTime(0.0001, vt + 0.19);
        osc.connect(lp);
        lp.connect(vg);
        vg.connect(out);
        osc.start(vt);
        lfo.start(vt);
        osc.stop(vt + 0.2);
        lfo.stop(vt + 0.2);
      });
      break;
    }
    case 'kid_footstep': {
      // Clear quick hardwood-floor sneaker pat!
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, t);
      bp.Q.setValueAtTime(1.0, t);
      g.gain.setValueAtTime(0.68, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + 0.085);

      const tap = ctx.createOscillator();
      const tg = ctx.createGain();
      tap.type = 'sine';
      tap.frequency.setValueAtTime(260, t);
      tap.frequency.exponentialRampToValueAtTime(95, t + 0.045);
      tg.gain.setValueAtTime(0.34, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      tap.connect(tg);
      tg.connect(out);
      tap.start(t);
      tap.stop(t + 0.065);
      break;
    }
    case 'paper_rustle': {
      // Crisp, immediately recognizable paper crinkle / drawing flutter!
      [0, 0.075, 0.16].forEach((offset, idx) => {
        const pt = t + offset;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(idx === 1 ? 4200 : 3200, pt);
        bp.Q.setValueAtTime(1.1, pt);
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.0001, pt);
        pg.gain.linearRampToValueAtTime(idx === 1 ? 0.78 : 0.6, pt + 0.025);
        pg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.1);
        src.connect(bp);
        bp.connect(pg);
        pg.connect(out);
        src.start(pt);
        src.stop(pt + 0.12);
      });
      break;
    }
    case 'glass_clink': {
      // Bright, ringing glass knock!
      [2180, 3290].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const cg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        cg.gain.setValueAtTime(idx === 0 ? 0.42 : 0.24, t);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + (idx === 0 ? 0.25 : 0.16));
        osc.connect(cg);
        cg.connect(out);
        osc.start(t);
        osc.stop(t + 0.27);
      });
      break;
    }
    case 'tension_riser': {
      // Dramatic rising air + sub swell building directly into the crimson outburst!
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(220, t);
      bp.frequency.exponentialRampToValueAtTime(1800, t + 2.65);
      bp.Q.setValueAtTime(1.1, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.72, t + 2.62);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.75);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + 2.8);

      const subRise = ctx.createOscillator();
      const sg = ctx.createGain();
      subRise.type = 'sine';
      subRise.frequency.setValueAtTime(55, t);
      subRise.frequency.exponentialRampToValueAtTime(135, t + 2.65);
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.exponentialRampToValueAtTime(0.32, t + 2.62);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 2.74);
      subRise.connect(sg);
      sg.connect(out);
      subRise.start(t);
      subRise.stop(t + 2.78);
      break;
    }
    case 'water_drop_echo': {
      // Crystal-clear water drop + atmospheric room echoes in dead silence!
      [
        { offset: 0, amp: 0.56, f0: 540, f1: 1420 },
        { offset: 0.16, amp: 0.22, f0: 560, f1: 1360 },
        { offset: 0.34, amp: 0.09, f0: 580, f1: 1300 },
      ].forEach((d) => {
        const dt = t + d.offset;
        const osc = ctx.createOscillator();
        const dg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(d.f0, dt);
        osc.frequency.exponentialRampToValueAtTime(d.f1, dt + 0.11);
        dg.gain.setValueAtTime(d.amp, dt);
        dg.gain.exponentialRampToValueAtTime(0.0001, dt + 0.18);
        osc.connect(dg);
        dg.connect(out);
        osc.start(dt);
        osc.stop(dt + 0.2);
      });
      break;
    }
    case 'gold_bloom': {
      // Luminous warm golden Eb-major 9 crystalline shimmer!
      [311.13, 466.16, 587.33, 783.99, 932.33].forEach((f, idx) => {
        schedulePluck(ctx, out, t + idx * 0.065, f, 0.95, 0.3, (idx - 2) * 0.18);
      });
      break;
    }
    case 'blanket_tuck': {
      // Clear cozy warm fabric rustle!
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(720, t);
      bp.frequency.exponentialRampToValueAtTime(1350, t + 0.24);
      bp.frequency.exponentialRampToValueAtTime(520, t + 0.58);
      bp.Q.setValueAtTime(0.8, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.82, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + 0.66);
      break;
    }
    case 'soft_breath': {
      // Clear calm inhale + grounding exhale whisper!
      const inhale = ctx.createBufferSource();
      inhale.buffer = noiseBuf;
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.setValueAtTime(1050, t);
      bp1.frequency.linearRampToValueAtTime(1450, t + 0.55);
      bp1.Q.setValueAtTime(1.1, t);
      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, t);
      g1.gain.linearRampToValueAtTime(0.46, t + 0.26);
      g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      inhale.connect(bp1);
      bp1.connect(g1);
      g1.connect(out);
      inhale.start(t);
      inhale.stop(t + 0.66);

      const exT = t + 0.68;
      const exhale = ctx.createBufferSource();
      exhale.buffer = noiseBuf;
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.setValueAtTime(1250, exT);
      bp2.frequency.exponentialRampToValueAtTime(680, exT + 0.72);
      bp2.Q.setValueAtTime(1.0, exT);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, exT);
      g2.gain.linearRampToValueAtTime(0.52, exT + 0.16);
      g2.gain.exponentialRampToValueAtTime(0.0001, exT + 0.78);
      exhale.connect(bp2);
      bp2.connect(g2);
      g2.connect(out);
      exhale.start(exT);
      exhale.stop(exT + 0.82);
      break;
    }
    case 'wrist_grab': {
      // Crisp hand-catching-wrist sleeve rustle + tight palm snap!
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650, t);
      bp.Q.setValueAtTime(1.1, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(0.75, t + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      src.start(t);
      src.stop(t + 0.16);

      const slap = ctx.createOscillator();
      slap.type = 'triangle';
      slap.frequency.setValueAtTime(340, t);
      slap.frequency.exponentialRampToValueAtTime(88, t + 0.09);
      g.gain.setValueAtTime(0.78, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      slap.connect(g);
      slap.start(t);
      slap.stop(t + 0.14);
      break;
    }
    case 'fireball_blast': {
      // Realistic roaring kitchen oil-fireball whoosh + sub-boom + fiery crackle wash!
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145, t);
      sub.frequency.exponentialRampToValueAtTime(34, t + 0.58);
      g.gain.setValueAtTime(0.92, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      sub.connect(g);
      sub.start(t);
      sub.stop(t + 0.76);

      // Wideband roaring flame sweep (pink noise resonant lowpass!)
      const roar = ctx.createBufferSource();
      roar.buffer = pinkBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, t);
      lp.frequency.exponentialRampToValueAtTime(3600, t + 0.14);
      lp.frequency.exponentialRampToValueAtTime(620, t + 1.25);
      lp.Q.setValueAtTime(1.8, t);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.0001, t);
      rg.gain.linearRampToValueAtTime(0.95, t + 0.09);
      rg.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      roar.connect(lp);
      lp.connect(rg);
      rg.connect(out);
      roar.start(t);
      roar.stop(t + 1.4);
      break;
    }
    case 'steam_burst': {
      // High-pressure flash-boil ×1.700 superheated steam hiss + crisp transient snap!
      const hiss = ctx.createBufferSource();
      hiss.buffer = pinkBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1400, t);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(6800, t);
      lp.frequency.exponentialRampToValueAtTime(1800, t + 0.85);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.88, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.92);
      hiss.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      hiss.start(t);
      hiss.stop(t + 0.96);

      const pop = ctx.createOscillator();
      const pg = ctx.createGain();
      pop.type = 'triangle';
      pop.frequency.setValueAtTime(620, t);
      pop.frequency.exponentialRampToValueAtTime(110, t + 0.14);
      pg.gain.setValueAtTime(0.68, t);
      pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      pop.connect(pg);
      pg.connect(out);
      pop.start(t);
      pop.stop(t + 0.2);
      break;
    }
    case 'stove_click': {
      // Authentic double-detent gas stove dial mechanical click!
      [
        { off: 0, f: 2450, amp: 0.66 },
        { off: 0.068, f: 1620, amp: 0.78 },
      ].forEach((c) => {
        const ct = t + c.off;
        const osc = ctx.createOscillator();
        const cg = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(c.f, ct);
        osc.frequency.exponentialRampToValueAtTime(340, ct + 0.032);
        cg.gain.setValueAtTime(c.amp, ct);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.042);
        osc.connect(cg);
        cg.connect(out);
        osc.start(ct);
        osc.stop(ct + 0.048);
      });
      break;
    }
    case 'lid_clank': {
      // Heavy stainless-steel pan lid sliding & sealing with a realistic resonant metallic ring!
      const slide = ctx.createBufferSource();
      slide.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100, t - 0.12);
      bp.frequency.exponentialRampToValueAtTime(3200, t);
      bp.Q.setValueAtTime(2.0, t);
      const sg = ctx.createGain();
      const sStart = Math.max(0, t - 0.14);
      sg.gain.setValueAtTime(0.0001, sStart);
      sg.gain.linearRampToValueAtTime(0.45, t - 0.02);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      slide.connect(bp);
      bp.connect(sg);
      sg.connect(out);
      slide.start(sStart);
      slide.stop(t + 0.06);

      // Hollow metallic pan-rim ring harmonics
      [512, 1190, 2140].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const mg = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, t);
        mg.gain.setValueAtTime(idx === 0 ? 0.52 : 0.28 / idx, t);
        mg.gain.exponentialRampToValueAtTime(0.0001, t + 0.34 - idx * 0.06);
        osc.connect(mg);
        mg.connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
      });
      break;
    }
    case 'tea_pour': {
      // Authentic warm liquid pouring into a thin Turkish glass (rising cavity resonance + gentle trickle bubbles!)
      const pourDur = 2.25;
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      // Pitch rises realistically as the glass fills from bottom to rim!
      bp.frequency.setValueAtTime(620, t);
      bp.frequency.exponentialRampToValueAtTime(1450, t + pourDur * 0.65);
      bp.frequency.exponentialRampToValueAtTime(2250, t + pourDur);
      bp.Q.setValueAtTime(2.6, t);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(420, t);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.56, t + 0.18);
      g.gain.setValueAtTime(0.52, t + pourDur - 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, t + pourDur);

      src.connect(hp);
      hp.connect(bp);
      bp.connect(g);
      src.start(t);
      src.stop(t + pourDur + 0.05);

      // Soft melodic water-glug micro-bubbles rising with fill level
      for (let i = 0; i < 12; i++) {
        const bt = t + 0.14 + i * 0.165;
        const osc = ctx.createOscillator();
        const bg = ctx.createGain();
        osc.type = 'sine';
        const f0 = 420 + i * 62 + (i % 3) * 45;
        osc.frequency.setValueAtTime(f0, bt);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.48, bt + 0.055);
        bg.gain.setValueAtTime(0.11, bt);
        bg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.07);
        osc.connect(bg);
        bg.connect(out);
        osc.start(bt);
        osc.stop(bt + 0.08);
      }
      break;
    }
    case 'tea_spoon_clink': {
      // Iconic Turkish teaspoon-against-thin-glass "tıkır-tıkır-tıkır" crystalline chime!
      const taps = [
        { off: 0.0, f: 2880, amp: 0.28 },
        { off: 0.15, f: 3120, amp: 0.24 },
        { off: 0.31, f: 2940, amp: 0.26 },
        { off: 0.47, f: 3260, amp: 0.22 },
        { off: 0.65, f: 2980, amp: 0.18 },
      ];
      taps.forEach((tap) => {
        const ct = t + tap.off;
        [tap.f, tap.f * 1.54].forEach((freq, hIdx) => {
          const osc = ctx.createOscillator();
          const cg = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ct);
          cg.gain.setValueAtTime(0.0001, ct);
          cg.gain.linearRampToValueAtTime(hIdx === 0 ? tap.amp : tap.amp * 0.42, ct + 0.004);
          cg.gain.exponentialRampToValueAtTime(0.0001, ct + (hIdx === 0 ? 0.24 : 0.12));
          osc.connect(cg);
          cg.connect(out);
          osc.start(ct);
          osc.stop(ct + 0.26);
        });
      });
      break;
    }
  }
}

export async function renderMixedAudioBuffer(
  narration: AudioBuffer | null,
  duration: number,
  shots: ShotSpec[],
  speechIntervals: SpeechInterval[],
  opts: SoundMixOptions
): Promise<AudioBuffer> {
  const sampleRate = 48000;
  const totalSamples = Math.max(1, Math.ceil(duration * sampleRate));
  const off = new OfflineAudioContext(2, totalSamples, sampleRate);

  // Silent text-only story preview episode: keep 100% silent until user records voiceover
  if (!narration && shots.some((s) => s.kind.startsWith('soz_'))) {
    return off.startRendering();
  }

  let narrRms = 0.14;
  if (narration) {
    const d0 = narration.getChannelData(0);
    let sq = 0;
    for (let i = 0; i < d0.length; i += 4) sq += d0[i] * d0[i];
    narrRms = Math.max(0.05, Math.sqrt(sq / Math.max(1, d0.length / 4)));
  }

  // 1) Original / Broadcast-Mastered Narration Track (keeps full -14.8 LUFS phone-speaker presence)
  if (narration && !opts.muted) {
    const narrSrc = off.createBufferSource();
    narrSrc.buffer = narration;
    const narrGain = off.createGain();
    const vocalLift = narrRms < 0.11 ? 1.28 : 1.0;
    narrGain.gain.setValueAtTime(vocalLift, 0);
    narrSrc.connect(narrGain);
    narrGain.connect(off.destination);
    narrSrc.start(0);
  }

  // 2) Episode-Specific Acoustic / Atmospheric Background Score (warm & present, never masking voice)
  if (opts.musicEnabled && opts.musicVolume > 0.001 && !opts.muted) {
    const isBeetle = shots.some((s) => s.kind.startsWith('beetle_'));
    const isJelly = shots.some((s) => s.kind.startsWith('jelly_'));
    const isBio = shots.some((s) => s.kind.startsWith('bio_'));
    const isMirror = shots.some((s) => s.kind.startsWith('mirror_'));
    const isOilfire = shots.some((s) => s.kind.startsWith('oil_'));
    const isBadger = shots.some((s) => s.kind.startsWith('badger_'));
    const isHypnic = shots.some((s) => s.kind.startsWith('hypnic_'));
    const isVoice = shots.some((s) => s.kind.startsWith('voice_'));
    const isSinan = shots.some((s) => s.kind.startsWith('sinan_'));
    const isTea = shots.some((s) => s.kind.startsWith('tea_'));
    const isEarworm = shots.some((s) => s.kind.startsWith('earworm_'));
    const isLightning = shots.some((s) => s.kind.startsWith('lightning_'));
    const musicBus = off.createGain();
    const effectiveRms = Math.min(0.145, Math.max(0.11, narrRms));
    const baseMusicGain =
      Math.min(
        isBio ? 0.34 : 0.44,
        effectiveRms *
          (isOilfire || isLightning
            ? 0.86
            : isBadger || isHypnic || isVoice || isSinan || isTea
            ? 0.84
            : isEarworm
            ? 0.68
            : isBio
            ? 0.56
            : isMirror
            ? 0.74
            : 0.62)
      ) * opts.musicVolume;
    musicBus.gain.setValueAtTime(baseMusicGain, 0);

    const finaleShot =
      shots.find((s) => s.kind === 'comic_panel_finale') ??
      shots.find((s) => s.kind === 'beetle_comic_finale') ??
      shots.find((s) => s.kind === 'jelly_comic_finale') ??
      shots.find((s) => s.kind === 'mirror_good_news_finale') ??
      shots.find((s) => s.kind === 'bio_closing_harmony') ??
      shots.find((s) => s.kind === 'oil_calm_finale') ??
      shots.find((s) => s.kind === 'badger_tv_finale') ??
      shots.find((s) => s.kind === 'hypnic_finale_loop') ??
      shots.find((s) => s.kind === 'voice_finale_cta') ??
      shots.find((s) => s.kind === 'sinan_finale_cta') ??
      shots.find((s) => s.kind === 'tea_finale_cta') ??
      shots.find((s) => s.kind === 'earworm_gum_finale') ??
      shots.find((s) => s.kind === 'lightning_tree_finale');
    const finaleT =
      isEarworm && finaleShot
        ? finaleShot.start + 0.36
        : isBio || isOilfire || isBadger || isHypnic || isVoice || isSinan || isTea || isLightning
        ? duration - 1.35
        : finaleShot
        ? finaleShot.start + 1.7
        : duration - 1.5;

    for (let i = 0; i < speechIntervals.length - 1; i++) {
      const gapStart = speechIntervals[i].end;
      const gapEnd = speechIntervals[i + 1].start;
      if (gapEnd - gapStart >= 0.25 && gapEnd < (isEarworm ? finaleT - 0.15 : duration - 0.5)) {
        musicBus.gain.setValueAtTime(baseMusicGain, Math.max(0, gapStart));
        musicBus.gain.linearRampToValueAtTime(baseMusicGain * 1.35, gapStart + 0.09);
        musicBus.gain.linearRampToValueAtTime(baseMusicGain, gapEnd);
      }
    }

    // Comedic Silence Drops for Episode 8, Episode 9, and Episode 12 (when gum stops the earworm!)
    if (isHypnic || isVoice) {
      const drops: Array<[number, number]> = [];
      if (isHypnic) {
        const hy2 = shots.find((s) => s.kind === 'hypnic_mert_reaction');
        const hy3 = shots.find((s) => s.kind === 'hypnic_brain_control_room');
        if (hy2) {
          drops.push([hy2.start, hy2.start + 0.72]);
        }
        if (hy3) {
          drops.push([hy3.start + 7.62, hy3.start + 8.35]);
        }
      }
      if (isVoice) {
        const vo2 = shots.find((s) => s.kind === 'voice_mert_denial');
        if (vo2) {
          drops.push([vo2.start, vo2.start + 0.86]);
        }
      }
      for (const [dStart, dEnd] of drops) {
        if (dEnd < duration - 1.5) {
          musicBus.gain.setValueAtTime(baseMusicGain, Math.max(0, dStart - 0.04));
          musicBus.gain.linearRampToValueAtTime(0.002, dStart + 0.03);
          musicBus.gain.setValueAtTime(0.002, dEnd);
          musicBus.gain.linearRampToValueAtTime(baseMusicGain * 1.15, dEnd + 0.08);
          musicBus.gain.linearRampToValueAtTime(baseMusicGain, dEnd + 0.25);
        }
      }
    }

    if (isEarworm) {
      // Soft under Mert's humming, warm lift when Orhan explains, then INSTANT SILENCE when gum pops the notes!
      musicBus.gain.setValueAtTime(baseMusicGain * 0.45, 0);
      musicBus.gain.linearRampToValueAtTime(baseMusicGain * 0.45, 3.15);
      musicBus.gain.linearRampToValueAtTime(baseMusicGain, 3.55);
      musicBus.gain.setValueAtTime(baseMusicGain, Math.max(0, finaleT - 0.04));
      musicBus.gain.linearRampToValueAtTime(0.0001, finaleT + 0.04);
    } else {
      musicBus.gain.setValueAtTime(baseMusicGain, Math.max(0, finaleT - 0.45));
      musicBus.gain.linearRampToValueAtTime(0.0001, Math.min(duration - 0.12, finaleT + 1.05));
    }

    const lp = off.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(
      isBio ? 2400 : isMirror ? 4600 : isJelly ? 3100 : 3500,
      0
    );
    // Voice-Clarity EQ Pocket: gently carve 2.2 kHz out of the music so the narrator stays 100% crisp!
    const musicVoicePocket = off.createBiquadFilter();
    musicVoicePocket.type = 'peaking';
    musicVoicePocket.frequency.setValueAtTime(2200, 0);
    musicVoicePocket.Q.setValueAtTime(1.15, 0);
    musicVoicePocket.gain.setValueAtTime(-4.5, 0);

    musicBus.connect(lp);
    lp.connect(musicVoicePocket);
    musicVoicePocket.connect(off.destination);

    if (isEarworm) {
      // Cozy, playful warm lo-fi marimba & soft pluck loop (Fmaj7 -> Dm7 -> Gm7 -> C9 @ ~112 BPM)
      // Cuts cleanly to dead silence right when Mert's gum pops the orbiting music notes!
      const step = 0.268;
      const ewArp = [
        // Fmaj7
        349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 392.0, 440.0,
        // Dm7
        293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63,
        // Gm7
        392.0, 466.16, 587.33, 698.46, 587.33, 466.16, 440.0, 392.0,
        // C9
        261.63, 329.63, 392.0, 466.16, 587.33, 466.16, 392.0, 329.63,
      ];
      const ewBass = [174.61, 146.83, 98.0, 130.81]; // F3, D3, G2, C3
      let idx = 0;
      for (let t = 0.05; t < Math.min(duration - 0.2, finaleT + 0.06); t += step) {
        const beatPos = idx % 8;
        schedulePluck(
          off,
          musicBus,
          t,
          ewArp[idx % ewArp.length],
          0.42,
          beatPos % 2 === 0 ? 0.36 : 0.22,
          idx % 2 === 0 ? -0.24 : 0.24
        );
        if (beatPos === 0 || beatPos === 4) {
          const chordIdx = Math.floor(idx / 8) % ewBass.length;
          schedulePluck(off, musicBus, t, ewBass[chordIdx], 0.65, beatPos === 0 ? 0.5 : 0.34, 0);
        }
        idx++;
      }
    } else if (isTea) {
      // Warm Golden-Hour Istanbul Acoustic Tea-House Groove (Am7 -> Dm7 -> G6 -> Cmaj7 @ ~114 BPM)
      // Cozy acoustic nylon/kanun plucks + gentle brushed shaker + warm upright bass!
      const percNoise = createNoiseBuffer(off, 0.25, 7319);
      const step = 0.263;
      const teaArp = [
        // Am7
        220.0, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66,
        // Dm7
        293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63,
        // G6
        246.94, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66,
        // Cmaj7
        261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63,
      ];
      const teaBass = [110.0, 73.42, 98.0, 65.41]; // A2, D2, G2, C2
      let idx = 0;
      for (let t = 0.04; t < Math.min(duration - 0.2, finaleT + 0.2); t += step) {
        const beatPos = idx % 8;
        schedulePluck(
          off,
          musicBus,
          t,
          teaArp[idx % teaArp.length],
          0.48,
          beatPos % 2 === 0 ? 0.42 : 0.27,
          idx % 2 === 0 ? -0.26 : 0.26
        );
        if (beatPos === 0 || beatPos === 4 || beatPos === 6) {
          const chordIdx = Math.floor(idx / 8) % teaBass.length;
          schedulePluck(off, musicBus, t, teaBass[chordIdx], 0.72, beatPos === 0 ? 0.56 : 0.36, 0);
        }
        // Cozy warm hand-drum pulse on 0 & 4
        if (beatPos === 0 || beatPos === 4) {
          const pulse = off.createOscillator();
          const pg = off.createGain();
          pulse.type = 'sine';
          pulse.frequency.setValueAtTime(104, t);
          pulse.frequency.exponentialRampToValueAtTime(48, t + 0.12);
          pg.gain.setValueAtTime(beatPos === 0 ? 0.46 : 0.3, t);
          pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          pulse.connect(pg);
          pg.connect(musicBus);
          pulse.start(t);
          pulse.stop(t + 0.18);
        }
        // Soft airy shaker brush on off-beats
        if (beatPos % 2 === 1) {
          const sh = off.createBufferSource();
          sh.buffer = percNoise;
          const hp = off.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(4800, t);
          const sg = off.createGain();
          sg.gain.setValueAtTime(0.11, t);
          sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
          sh.connect(hp);
          hp.connect(sg);
          sg.connect(musicBus);
          sh.start(t);
          sh.stop(t + 0.055);
        }
        idx++;
      }
    } else if (isSinan) {
      // Warm Ottoman Architectural Mystery Score (D-Hijaz / Phrygian Dominant: D-Eb-F#-G-A-Bb-C-D @ ~112 BPM)
      // Kanun/oud-inspired stereo plucks + warm frame-drum (bendir) pulse!
      const percNoise = createNoiseBuffer(off, 0.25, 9157);
      const step = 0.268;
      const hijazArp = [
        // D Hijaz phrase 1
        293.66, 369.99, 440.0, 466.16, 440.0, 392.0, 369.99, 311.13,
        // D -> G minor color
        293.66, 392.0, 466.16, 587.33, 466.16, 440.0, 392.0, 369.99,
        // Eb / C minor mystery lift
        311.13, 392.0, 466.16, 523.25, 466.16, 392.0, 369.99, 311.13,
        // Resolve home to D Hijaz
        293.66, 311.13, 369.99, 440.0, 392.0, 369.99, 311.13, 293.66,
      ];
      const droneBass = [73.42, 98.0, 77.78, 73.42]; // D2, G2, Eb2, D2
      let idx = 0;
      for (let t = 0.04; t < Math.min(duration - 0.2, finaleT + 0.2); t += step) {
        const beatPos = idx % 8;
        schedulePluck(
          off,
          musicBus,
          t,
          hijazArp[idx % hijazArp.length],
          0.46,
          beatPos % 2 === 0 ? 0.42 : 0.28,
          idx % 2 === 0 ? -0.28 : 0.28
        );
        if (beatPos === 0 || beatPos === 3 || beatPos === 6) {
          const chordIdx = Math.floor(idx / 8) % droneBass.length;
          schedulePluck(off, musicBus, t, droneBass[chordIdx], 0.72, beatPos === 0 ? 0.58 : 0.34, 0);
        }
        // Soft warm bendir frame-drum pulse (dum on 0 & 3, tek on 2 & 6)
        if (beatPos === 0 || beatPos === 3) {
          const dum = off.createOscillator();
          const dg = off.createGain();
          dum.type = 'sine';
          dum.frequency.setValueAtTime(108, t);
          dum.frequency.exponentialRampToValueAtTime(48, t + 0.14);
          dg.gain.setValueAtTime(beatPos === 0 ? 0.52 : 0.34, t);
          dg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          dum.connect(dg);
          dg.connect(musicBus);
          dum.start(t);
          dum.stop(t + 0.2);
        }
        if (beatPos === 2 || beatPos === 6) {
          const tek = off.createBufferSource();
          tek.buffer = percNoise;
          const bp = off.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1950, t);
          bp.Q.setValueAtTime(2.4, t);
          const tg = off.createGain();
          tg.gain.setValueAtTime(0.24, t);
          tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
          tek.connect(bp);
          bp.connect(tg);
          tg.connect(musicBus);
          tek.start(t);
          tek.stop(t + 0.065);
        }
        idx++;
      }
    } else if (isBadger || isHypnic || isVoice) {
      // Playful Witty Wildlife-Adventure Groove (Gm -> Eb -> Bb -> F @ ~126 BPM)
      // Bouncy muted bassline + crisp marimba curiosity plucks + playful rim snap!
      const percNoise = createNoiseBuffer(off, 0.25, 4409);
      const step = 0.238;
      const arp = [
        // Gm7
        392.0, 466.16, 587.33, 523.25, 466.16, 392.0, 349.23, 392.0,
        // Ebmaj7
        311.13, 392.0, 466.16, 587.33, 466.16, 392.0, 349.23, 392.0,
        // Bbmaj7
        349.23, 466.16, 587.33, 659.25, 587.33, 466.16, 392.0, 466.16,
        // F6
        349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 349.23,
      ];
      const bass = [98.0, 77.78, 116.54, 87.31]; // G2, Eb2, Bb2, F2
      let idx = 0;
      for (let t = 0.04; t < Math.min(duration - 0.2, finaleT + 0.15); t += step) {
        const beatPos = idx % 8;
        schedulePluck(
          off,
          musicBus,
          t,
          arp[idx % arp.length],
          0.3,
          beatPos % 2 === 0 ? 0.42 : 0.26,
          idx % 2 === 0 ? -0.3 : 0.3
        );
        if (beatPos === 0 || beatPos === 3 || beatPos === 4) {
          const chordIdx = Math.floor(idx / 8) % bass.length;
          schedulePluck(off, musicBus, t, bass[chordIdx], 0.48, beatPos === 3 ? 0.38 : 0.62, 0);
        }
        if (beatPos === 0 || beatPos === 4) {
          const kick = off.createOscillator();
          const kg = off.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(118, t);
          kick.frequency.exponentialRampToValueAtTime(46, t + 0.1);
          kg.gain.setValueAtTime(0.56, t);
          kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
          kick.connect(kg);
          kg.connect(musicBus);
          kick.start(t);
          kick.stop(t + 0.15);
        }
        if (beatPos === 2 || beatPos === 6) {
          const snap = off.createBufferSource();
          snap.buffer = percNoise;
          const bp = off.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2650, t);
          bp.Q.setValueAtTime(2.8, t);
          const sg = off.createGain();
          sg.gain.setValueAtTime(0.28, t);
          sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
          snap.connect(bp);
          bp.connect(sg);
          sg.connect(musicBus);
          snap.start(t);
          snap.stop(t + 0.055);
        }
        idx++;
      }
    } else if (isOilfire) {
      // Suspenseful Modern Science-Thriller Shorts Groove (Dm -> Bb -> F -> C @ ~124 BPM)
      // Tight kick pulse + subtle crisp rim click + driving stereo curiosity plucks!
      const percNoise = createNoiseBuffer(off, 0.25, 5521);
      const step = 0.242;
      const arp = [
        // Dm
        293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 349.23,
        // Bbmaj7
        233.08, 293.66, 349.23, 440.0, 392.0, 349.23, 293.66, 349.23,
        // Fmaj7
        261.63, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63,
        // Csus4 -> C
        261.63, 329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66,
      ];
      const bass = [73.42, 58.27, 87.31, 65.41]; // D2, Bb1, F2, C2
      let idx = 0;
      for (let t = 0.04; t < Math.min(duration - 0.2, finaleT + 0.15); t += step) {
        const beatPos = idx % 8;
        schedulePluck(
          off,
          musicBus,
          t,
          arp[idx % arp.length],
          0.34,
          beatPos % 2 === 0 ? 0.42 : 0.26,
          idx % 2 === 0 ? -0.28 : 0.28
        );
        if (beatPos === 0 || beatPos === 4) {
          const chordIdx = Math.floor(idx / 8) % bass.length;
          schedulePluck(off, musicBus, t, bass[chordIdx], 0.62, 0.62, 0);
          // Tight sub kick pulse
          const kick = off.createOscillator();
          const kg = off.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(112, t);
          kick.frequency.exponentialRampToValueAtTime(42, t + 0.11);
          kg.gain.setValueAtTime(0.62, t);
          kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          kick.connect(kg);
          kg.connect(musicBus);
          kick.start(t);
          kick.stop(t + 0.16);
        }
        if (beatPos === 2 || beatPos === 6) {
          const snap = off.createBufferSource();
          snap.buffer = percNoise;
          const bp = off.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2400, t);
          bp.Q.setValueAtTime(2.5, t);
          const sg = off.createGain();
          sg.gain.setValueAtTime(0.28, t);
          sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
          snap.connect(bp);
          bp.connect(sg);
          sg.connect(musicBus);
          snap.start(t);
          snap.stop(t + 0.06);
        }
        idx++;
      }
    } else if (isBio) {
      // Moody-yet-curious Day One Films / Kurzgesagt inspired Em9 -> Cmaj7 -> Gmaj7 -> Dsus4 piano pulse!
      const step = 0.36;
      const bioArp = [
        // Em9
        164.81, 246.94, 293.66, 369.99, 329.63, 293.66, 246.94, 293.66,
        // Cmaj7
        130.81, 196.0, 246.94, 329.63, 293.66, 246.94, 196.0, 246.94,
        // Gmaj7
        196.0, 246.94, 293.66, 369.99, 392.0, 369.99, 293.66, 246.94,
        // Dsus4 -> D
        146.83, 220.0, 293.66, 392.0, 369.99, 293.66, 220.0, 246.94,
      ];
      const bioBass = [82.41, 65.41, 98.0, 73.42]; // E2, C2, G2, D2
      let idx = 0;
      for (let t = 0.05; t < Math.min(duration - 0.2, finaleT + 0.15); t += step) {
        schedulePluck(
          off,
          musicBus,
          t,
          bioArp[idx % bioArp.length],
          0.62,
          0.38,
          idx % 2 === 0 ? -0.18 : 0.18
        );
        if (idx % 8 === 0) {
          schedulePluck(
            off,
            musicBus,
            t,
            bioBass[Math.floor(idx / 8) % bioBass.length],
            1.6,
            0.58,
            0
          );
        }
        idx++;
      }
    } else if (isMirror) {
      // Modern 100% copyright-free Shorts Psychology Groove (Am -> F -> C -> G):
      // soft punchy kick + crisp finger-snap + subtle hi-hat momentum + warm bass + stereo marimba pluck!
      const percNoise = createNoiseBuffer(off, 0.25, 4419);
      const step = 0.23; // ~130 BPM eighth-note pulse
      const melody = [
        // Am7
        329.63, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 523.25,
        // Fmaj7
        349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0,
        // Cmaj7
        261.63, 392.0, 523.25, 659.25, 587.33, 493.88, 392.0, 493.88,
        // G6
        293.66, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0,
      ];
      const bass = [110.0, 87.31, 130.81, 98.0]; // A2, F2, C3, G2
      let idx = 0;
      for (let t = 0.04; t < Math.min(duration - 0.2, finaleT + 0.12); t += step) {
        const beatPos = idx % 8;

        // Stereo curiosity pluck melody
        schedulePluck(
          off,
          musicBus,
          t,
          melody[idx % melody.length],
          0.32,
          beatPos % 2 === 0 ? 0.44 : 0.28,
          idx % 2 === 0 ? -0.26 : 0.26
        );

        // Warm bouncy bass pulse on beats 0 & 4 (plus subtle syncopation on 6)
        if (beatPos === 0 || beatPos === 4 || beatPos === 6) {
          const chordIdx = Math.floor(idx / 8) % bass.length;
          schedulePluck(
            off,
            musicBus,
            t,
            bass[chordIdx],
            beatPos === 6 ? 0.24 : 0.55,
            beatPos === 0 ? 0.62 : 0.42,
            0
          );
        }

        // Soft punchy low kick on beats 0 & 4
        if (beatPos === 0 || beatPos === 4) {
          const kick = off.createOscillator();
          const kg = off.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(118, t);
          kick.frequency.exponentialRampToValueAtTime(42, t + 0.11);
          kg.gain.setValueAtTime(0.68, t);
          kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          kick.connect(kg);
          kg.connect(musicBus);
          kick.start(t);
          kick.stop(t + 0.16);
        }

        // Crisp subtle finger-snap / rim click on beats 2 & 6
        if (beatPos === 2 || beatPos === 6) {
          const snap = off.createBufferSource();
          snap.buffer = percNoise;
          const bp = off.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2200, t);
          bp.Q.setValueAtTime(2.6, t);
          const sg = off.createGain();
          sg.gain.setValueAtTime(0.32, t);
          sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
          snap.connect(bp);
          bp.connect(sg);
          sg.connect(musicBus);
          snap.start(t);
          snap.stop(t + 0.065);
        }

        // Airy soft closed hi-hat tick on odd eighth-notes for forward momentum
        if (beatPos % 2 === 1) {
          const hat = off.createBufferSource();
          hat.buffer = percNoise;
          const hp = off.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(5200, t);
          const hg = off.createGain();
          hg.gain.setValueAtTime(0.11, t);
          hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
          hat.connect(hp);
          hp.connect(hg);
          hg.connect(musicBus);
          hat.start(t);
          hat.stop(t + 0.04);
        }

        idx++;
      }
    } else {
      // Distinct key per Shorts episode: C-Maj (Ep.1), G-Maj (Ep.2), D-Maj Harp (Ep.3)
      const step = isJelly ? 0.275 : isBeetle ? 0.26 : 0.246;
      const melody = isJelly
        ? [
            293.66, 369.99, 440.0, 587.33, 554.37, 440.0, 369.99, 329.63,
            293.66, 440.0, 493.88, 587.33, 659.25, 587.33, 440.0, 369.99,
          ]
        : isBeetle
        ? [
            261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 329.63,
            261.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66,
          ]
        : [
            392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 392.0,
            329.63, 440.0, 493.88, 587.33, 523.25, 493.88, 440.0, 392.0,
          ];
      const bass = isJelly
        ? [146.83, 146.83, 196.0, 220.0] // D3, D3, G3, A3
        : isBeetle
        ? [130.81, 130.81, 174.61, 196.0] // C3, C3, F3, G3
        : [196.0, 196.0, 164.81, 146.83]; // G3, G3, E3, D3
      let idx = 0;
      for (let t = 0.04; t < Math.min(duration - 0.2, finaleT + 0.1); t += step) {
        schedulePluck(
          off,
          musicBus,
          t,
          melody[idx % melody.length],
          isJelly ? 0.38 : 0.3,
          0.44,
          idx % 2 === 0 ? -0.22 : 0.22
        );
        if (idx % 4 === 0) {
          schedulePluck(off, musicBus, t, bass[Math.floor(idx / 4) % bass.length], 0.55, 0.55, 0);
        }
        idx++;
      }
    }
  }

  // 3) Action-Synced Punchy Stereo Foley SFX (Dry, Crisp, High-Presence Shorts Standard!)
  if (opts.sfxEnabled && opts.sfxVolume > 0.001 && !opts.muted) {
    const isOilfire = shots.some((s) => s.kind.startsWith('oil_'));
    const isBadger = shots.some((s) => s.kind.startsWith('badger_'));
    const isHypnic = shots.some((s) => s.kind.startsWith('hypnic_'));
    const isVoice = shots.some((s) => s.kind.startsWith('voice_'));
    const isSinan = shots.some((s) => s.kind.startsWith('sinan_'));
    const isTea = shots.some((s) => s.kind.startsWith('tea_'));
    const sfxBus = off.createGain();
    const sfxGain =
      (isOilfire || isBadger || isHypnic || isVoice || isSinan || isTea ? 1.0 : 0.88) *
      opts.sfxVolume;
    sfxBus.gain.setValueAtTime(sfxGain, 0);

    // Subtle air-sparkle shelf (+2.5 dB @ 4.5 kHz) without cutting the punchy 2 kHz pop/click transients!
    const sfxCrispShelf = off.createBiquadFilter();
    sfxCrispShelf.type = 'highshelf';
    sfxCrispShelf.frequency.setValueAtTime(4500, 0);
    sfxCrispShelf.gain.setValueAtTime(2.5, 0);

    sfxBus.connect(sfxCrispShelf);
    sfxCrispShelf.connect(off.destination);

    const noiseBuf = createNoiseBuffer(off, 2.0, 7711);
    const pinkBuf = createPinkNoiseBuffer(off, 3.0, 8821);
    const cues = buildSoundCues(shots);
    for (const cue of cues) {
      if (cue.time < duration) {
        scheduleSfx(off, sfxBus, cue, noiseBuf, pinkBuf);
      }
    }

    // Realistic kitchen frying-pan fire sizzle bed during flaming pan scenes of Episode 6 (cuts immediately when metal lid seals pan!)
    if (isOilfire) {
      const of1 = shots.find((s) => s.kind === 'oil_pan_grab_hook');
      const of2 = shots.find((s) => s.kind === 'oil_fireball_sim');
      const of5 = shots.find((s) => s.kind === 'oil_three_rules_rapid');
      const fireWindows: Array<{ start: number; end: number; level: number }> = [];
      if (of1) fireWindows.push({ start: of1.start, end: of1.end, level: 0.095 });
      if (of2) fireWindows.push({ start: of2.start, end: of2.end, level: 0.12 });
      if (of5) fireWindows.push({ start: of5.start + 4.1, end: of5.start + 6.2, level: 0.088 });
      if (fireWindows.length > 0) {
        const sizzleNoise = createPinkNoiseBuffer(off, 3.0, 6131);
        for (const fw of fireWindows) {
          if (fw.start >= duration) continue;
          const endT = Math.min(duration - 0.1, fw.end);
          if (endT - fw.start < 0.3) continue;
          const src = off.createBufferSource();
          src.buffer = sizzleNoise;
          src.loop = true;
          const hp = off.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(2500, fw.start);
          const lp = off.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(6200, fw.start);
          const fg = off.createGain();
          fg.gain.setValueAtTime(0.0001, fw.start);
          fg.gain.linearRampToValueAtTime(fw.level, fw.start + 0.25);
          fg.gain.setValueAtTime(fw.level, Math.max(fw.start + 0.26, endT - 0.25));
          fg.gain.exponentialRampToValueAtTime(0.0001, endT);
          src.connect(hp);
          hp.connect(lp);
          lp.connect(fg);
          fg.connect(sfxBus);
          src.start(fw.start);
          src.stop(endT + 0.05);
        }
      }
    }
  }

  const rendered = await off.startRendering();

  // Smooth per-sample soft-knee limiter (preserves crisp -0.8 dBTP broadcast vocal transients without clipping!)
  const knee = 0.9;
  const ceiling = 0.98;
  const headroom = ceiling - knee;
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      const x = data[i];
      const ax = Math.abs(x);
      if (ax > knee) {
        const excess = (ax - knee) / headroom;
        data[i] = Math.sign(x) * (knee + headroom * Math.tanh(excess));
      }
    }
  }

  // Gentle 80ms end-tail fade-to-zero so MP4 & preview audio never click or clip on stop
  const fadeSamples = Math.min(rendered.length, Math.floor(sampleRate * 0.08));
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < fadeSamples; i++) {
      data[rendered.length - 1 - i] *= i / fadeSamples;
    }
  }

  return rendered;
}
