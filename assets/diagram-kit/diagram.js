/* diagram-kit — icons, decision shapes and auto-routed orthogonal connectors.
 *
 * Edges are declared as JSON inside the figure:
 *   <script type="application/json" class="dg-edges-data">
 *     [{"from": "a", "to": "b", "label": "query", "tone": "blue"}]
 *   </script>
 * Edge fields:
 *   from, to        element ids (required)
 *   fromSide/toSide "l" | "r" | "t" | "b"   (default: chosen from relative position)
 *   fromAt/toAt     0..1 position along that side (default 0.5) — fan out parallel edges
 *   mid             0..1 where the middle bend sits between the two anchors (default 0.5)
 *   label           text drawn on a pill at the middle of the path
 *   labelAt         0..1 position of the label along the path (default 0.5)
 *   tone            blue | teal | violet | amber | rose | slate (default slate)
 *   style           solid | dashed | dotted
 *   arrow           end | start | both | none (default end)
 *   gap             px between the arrow tip and the box (default 3)
 *   snap            false to keep exact fromAt/toAt even when a straight line is possible
 *                   (by default edges between overlapping boxes are straightened)
 *   loop            px a same-side connection (l→l, r→r, t→t, b→b) bulges outward (default 14);
 *                   use it for residual / skip connections
 * When everything is drawn, <html data-diagram="ready"> is set (render.mjs waits for it).
 */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const TONES = {
    blue: ['#2563EB', '#BFDBFE'], teal: ['#0D9488', '#99F6E4'], violet: ['#7C3AED', '#DDD6FE'],
    amber: ['#D97706', '#FDE68A'], rose: ['#E11D48', '#FECDD3'], slate: ['#64748B', '#CBD5E1'], ink: ['#0F172A', '#CBD5E1'],
  };
  // Academic theme: outline colours of the classic paper palette; default edges are near-black.
  const CONF_TONES = {
    blue: ['#3B6FB6'], amber: ['#E07B39'], teal: ['#2A9D8F'], violet: ['#7B5BB6'], rose: ['#C8463D'],
    green: ['#3E9B5A'], yellow: ['#C9961A'], slate: ['#55606B'], ink: ['#2B3138'],
  };
  const ILLUS_TONES = {
    blue: ['#2F6DB5'], teal: ['#1E8C82'], amber: ['#D9772B'], rose: ['#C7475E'], violet: ['#7457B3'],
    green: ['#3F9145'], slate: ['#8792A2'], ink: ['#1D2430'],
  };
  const ACADEMIC_TONES = {
    blue: ['#6C8EBF'], teal: ['#82B366'], violet: ['#9673A6'], amber: ['#D79B00'],
    rose: ['#B85450'], yellow: ['#D6B656'], slate: ['#666666'], ink: ['#222222'],
  };

  // 16×16 stroke icons drawn for this kit (stroke = currentColor).
  const ICONS = {
    user: '<circle cx="8" cy="5.5" r="2.75"/><path d="M2.75 14c.6-2.9 2.7-4.5 5.25-4.5s4.65 1.6 5.25 4.5"/>',
    users: '<circle cx="6" cy="6" r="2.4"/><path d="M1.5 13.5c.5-2.4 2.2-3.7 4.5-3.7s4 1.3 4.5 3.7"/><path d="M10.5 3.8a2.3 2.3 0 0 1 0 4.4M12 9.9c1.4.4 2.3 1.6 2.6 3.6"/>',
    monitor: '<rect x="1.75" y="2.5" width="12.5" height="8.5" rx="1.5"/><path d="M5.5 14h5M8 11v3"/>',
    window: '<rect x="1.75" y="2.25" width="12.5" height="11.5" rx="1.5"/><path d="M1.75 5.5h12.5"/><circle cx="4" cy="3.9" r=".4" fill="currentColor"/>',
    server: '<rect x="2" y="2" width="12" height="5" rx="1.2"/><rect x="2" y="9" width="12" height="5" rx="1.2"/><path d="M4.5 4.5h.01M4.5 11.5h.01"/>',
    cpu: '<rect x="4" y="4" width="8" height="8" rx="1.2"/><path d="M6.5 1.5v2.5M9.5 1.5v2.5M6.5 12v2.5M9.5 12v2.5M1.5 6.5H4M1.5 9.5H4M12 6.5h2.5M12 9.5h2.5"/>',
    cloud: '<path d="M4.5 12.5h7.25a2.75 2.75 0 0 0 .3-5.48A4 4 0 0 0 4.3 6.4 3.05 3.05 0 0 0 4.5 12.5z"/>',
    database: '<ellipse cx="8" cy="3.75" rx="5.25" ry="1.9"/><path d="M2.75 3.75v8.5c0 1.05 2.35 1.9 5.25 1.9s5.25-.85 5.25-1.9v-8.5"/><path d="M2.75 8c0 1.05 2.35 1.9 5.25 1.9s5.25-.85 5.25-1.9"/>',
    file: '<path d="M4 1.75h5.25L12.5 5v9.25H4z"/><path d="M9 1.75V5.25h3.5"/>',
    files: '<path d="M5.5 4.5V1.75h5L13.5 4.75V11.5H11"/><path d="M2.5 4.5h5.25L10.5 7.25v7H2.5z"/>',
    search: '<circle cx="7" cy="7" r="4.25"/><path d="M10.2 10.2l3.55 3.55"/>',
    sparkles: '<path d="M7 1.75l1.3 3.45L11.75 6.5 8.3 7.8 7 11.25 5.7 7.8 2.25 6.5 5.7 5.2z"/><path d="M12.5 10.25l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55z"/>',
    brain: '<path d="M6 2.25a2.25 2.25 0 0 0-2.2 2.75A2.5 2.5 0 0 0 3 9.5a2.25 2.25 0 0 0 3 3.5V2.25z"/><path d="M10 2.25a2.25 2.25 0 0 1 2.2 2.75A2.5 2.5 0 0 1 13 9.5a2.25 2.25 0 0 1-3 3.5V2.25z"/>',
    shield: '<path d="M8 1.75l5 1.9v4c0 3.1-2.1 5.55-5 6.6-2.9-1.05-5-3.5-5-6.6v-4z"/><path d="M5.75 8l1.6 1.6L10.5 6.5"/>',
    lock: '<rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2"/>',
    code: '<path d="M5.5 4.25L2 8l3.5 3.75M10.5 4.25L14 8l-3.5 3.75"/>',
    terminal: '<rect x="1.75" y="2.5" width="12.5" height="11" rx="1.5"/><path d="M4.5 6.25L6.75 8.25 4.5 10.25M8.5 10.5h3"/>',
    layers: '<path d="M8 1.75l6.25 3.25L8 8.25 1.75 5z"/><path d="M1.75 8.25L8 11.5l6.25-3.25M1.75 11.25L8 14.5l6.25-3.25"/>',
    box: '<path d="M8 1.75l6 3v6.5l-6 3-6-3v-6.5z"/><path d="M2 4.75l6 3 6-3M8 7.75v6.5"/>',
    plug: '<path d="M5.5 1.75v3M10.5 1.75v3"/><path d="M3.75 4.75h8.5v2.5a4.25 4.25 0 0 1-8.5 0z"/><path d="M8 11.5v2.75"/>',
    globe: '<circle cx="8" cy="8" r="6.25"/><path d="M1.75 8h12.5M8 1.75c1.8 1.7 2.7 3.8 2.7 6.25S9.8 12.55 8 14.25C6.2 12.55 5.3 10.45 5.3 8S6.2 3.45 8 1.75z"/>',
    flask: '<path d="M6 1.75h4M6.5 1.75v4.5L2.75 12.6a1.1 1.1 0 0 0 .95 1.65h8.6a1.1 1.1 0 0 0 .95-1.65L9.5 6.25v-4.5"/><path d="M4.5 9.75h7"/>',
    chart: '<path d="M2 2v12h12"/><path d="M4.75 10.5l2.75-3 2.25 2 3.5-4.5"/>',
    gear: '<circle cx="8" cy="8" r="2.25"/><path d="M8 1.75v1.7M8 12.55v1.7M14.25 8h-1.7M3.45 8h-1.7M12.42 3.58l-1.2 1.2M4.78 11.22l-1.2 1.2M12.42 12.42l-1.2-1.2M4.78 4.78l-1.2-1.2"/>',
    check: '<circle cx="8" cy="8" r="6.25"/><path d="M5.25 8.25l1.9 1.9 3.6-3.9"/>',
    x: '<circle cx="8" cy="8" r="6.25"/><path d="M5.75 5.75l4.5 4.5M10.25 5.75l-4.5 4.5"/>',
    alert: '<path d="M8 2l6.25 11H1.75z"/><path d="M8 6.5v3M8 11.5h.01"/>',
    refresh: '<path d="M13.5 6.5A5.75 5.75 0 0 0 3 5M2.5 9.5A5.75 5.75 0 0 0 13 11"/><path d="M3 2v3h3M13 14v-3h-3"/>',
    arrowRight: '<path d="M2.5 8h11M9.5 4l4 4-4 4"/>',
    message: '<path d="M2 3.25h12v8H6.5L3.5 13.75v-2.5H2z"/>',
    book: '<path d="M2.25 3c2-.6 3.95-.4 5.75.75v10C6.2 12.6 4.25 12.4 2.25 13z"/><path d="M13.75 3c-2-.6-3.95-.4-5.75.75v10c1.8-1.15 3.75-1.35 5.75-.75z"/>',
    image: '<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5"/><circle cx="5.5" cy="6.25" r="1.25"/><path d="M14.25 10.5l-3.5-3.5-7 6.25"/>',
    key: '<circle cx="5" cy="10.75" r="2.75"/><path d="M7 8.75l6.25-6.25M11 4.75l1.75 1.75"/>',
    zap: '<path d="M9 1.75L3.25 9.25H8L7 14.25l5.75-7.5H8z"/>',
    dna: '<path d="M4.5 1.75c0 4.5 7 4.5 7 12.5M11.5 1.75c0 4.5-7 4.5-7 12.5M5.5 4.5h5M5.5 11.5h5M6.5 8h3"/>',
    snowflake: '<path d="M8 1.5v13M2.4 4.75l11.2 6.5M2.4 11.25l11.2-6.5M6.2 2.6L8 4.2l1.8-1.6M6.2 13.4L8 11.8l1.8 1.6"/>',
    flame: '<path d="M8 14.5c-2.9 0-4.75-1.9-4.75-4.5 0-2.4 1.6-3.6 2.4-5.6.4 1.3 1.1 2 1.9 2.3C7.4 4.6 8.3 2.6 10 1.5c-.3 2.4 2.75 4.4 2.75 8.5 0 2.6-1.85 4.5-4.75 4.5z"/>',
    cell: '<circle cx="8" cy="8" r="6.25"/><circle cx="8.75" cy="7.25" r="2.25"/><circle cx="4.75" cy="10.5" r=".6" fill="currentColor"/><circle cx="11.25" cy="11" r=".6" fill="currentColor"/>',
  };

  // 64×64 flat two-tone illustrations (journal / graphical-abstract style). Classes:
  // .f1 strong fill (--c), .f2 mid fill (--cb), .f3 light fill (--ct), .fw white, .s outline stroke.
  const ILLUS = {
    cell: '<circle class="f3 s" cx="32" cy="32" r="24"/><circle class="f2" cx="35" cy="29" r="9"/><circle class="f1" cx="37" cy="27" r="3"/><ellipse class="f2" cx="20" cy="40" rx="4" ry="2.5"/><ellipse class="f2" cx="42" cy="45" rx="3.5" ry="2"/><circle class="f2" cx="22" cy="23" r="2"/>',
    cells: '<circle class="f3 s" cx="20" cy="22" r="12"/><circle class="f2" cx="21" cy="21" r="4.5"/><circle class="f3 s" cx="44" cy="26" r="11"/><circle class="f2" cx="45" cy="25" r="4"/><circle class="f3 s" cx="30" cy="46" r="12"/><circle class="f2" cx="31" cy="45" r="4.5"/>',
    tissue: '<path class="f3 s" d="M10 38c-4-12 4-26 18-28 10-2 14 4 22 4 8 1 12 9 10 18-2 10-10 18-22 19-14 2-24-3-28-13z"/><g class="f2"><circle cx="22" cy="24" r="4"/><circle cx="33" cy="20" r="4"/><circle cx="44" cy="26" r="4"/><circle cx="18" cy="36" r="4"/><circle cx="29" cy="32" r="4"/><circle cx="40" cy="38" r="4"/><circle cx="27" cy="45" r="4"/><circle cx="50" cy="38" r="3.5"/></g><g class="f1"><circle cx="22" cy="24" r="1.5"/><circle cx="33" cy="20" r="1.5"/><circle cx="44" cy="26" r="1.5"/><circle cx="18" cy="36" r="1.5"/><circle cx="29" cy="32" r="1.5"/><circle cx="40" cy="38" r="1.5"/><circle cx="27" cy="45" r="1.5"/></g>',
    droplet: '<circle class="f3 s" cx="32" cy="32" r="22"/><circle class="fw s" cx="25" cy="36" r="8.5"/><circle class="f2" cx="26" cy="35" r="3.5"/><circle class="f1" cx="41" cy="25" r="6.5"/><g style="stroke:var(--c);stroke-width:1.6;stroke-linecap:round"><path d="M41 18.5v-4M46.6 21.2l3-2.6M47.5 27.5l4 1M35.4 21.2l-3-2.6M44.5 31l2.2 3.4"/></g>',
    sequencer: '<rect class="f3 s" x="8" y="14" width="48" height="38" rx="5"/><rect class="f1" x="14" y="20" width="22" height="14" rx="2"/><g style="stroke:#fff;stroke-width:1.6;stroke-linecap:round"><path d="M17 24h4M23 24h8M17 28h10M29 28h4"/></g><rect class="f2" x="40" y="20" width="10" height="4" rx="1.5"/><rect class="f2" x="40" y="27" width="10" height="4" rx="1.5"/><rect class="fw s" x="14" y="40" width="36" height="6" rx="2"/><rect class="f1" x="12" y="52" width="6" height="3" rx="1"/><rect class="f1" x="46" y="52" width="6" height="3" rx="1"/>',
    matrix: '<rect class="fw s" x="10" y="10" width="44" height="44" rx="3"/><g class="f1"><rect x="14" y="14" width="7" height="7"/><rect x="32" y="23" width="7" height="7"/><rect x="41" y="41" width="7" height="7"/><rect x="23" y="32" width="7" height="7"/></g><g class="f2"><rect x="23" y="14" width="7" height="7"/><rect x="41" y="23" width="7" height="7"/><rect x="14" y="32" width="7" height="7"/><rect x="32" y="41" width="7" height="7"/><rect x="41" y="14" width="7" height="7"/></g><g class="f3"><rect x="32" y="14" width="7" height="7"/><rect x="14" y="23" width="7" height="7"/><rect x="23" y="23" width="7" height="7"/><rect x="32" y="32" width="7" height="7"/><rect x="41" y="32" width="7" height="7"/><rect x="14" y="41" width="7" height="7"/><rect x="23" y="41" width="7" height="7"/></g>',
    clusters: '<rect class="fw s" x="6" y="6" width="52" height="52" rx="4"/><g fill="#2F6DB5"><circle cx="18" cy="20" r="2.4"/><circle cx="22" cy="16" r="2.4"/><circle cx="15" cy="25" r="2.4"/><circle cx="23" cy="23" r="2.4"/><circle cx="19" cy="29" r="2.4"/></g><g fill="#D9772B"><circle cx="42" cy="18" r="2.4"/><circle cx="47" cy="22" r="2.4"/><circle cx="40" cy="24" r="2.4"/><circle cx="45" cy="28" r="2.4"/><circle cx="50" cy="16" r="2.4"/></g><g fill="#3F9145"><circle cx="28" cy="42" r="2.4"/><circle cx="33" cy="47" r="2.4"/><circle cx="37" cy="41" r="2.4"/><circle cx="31" cy="37" r="2.4"/><circle cx="40" cy="48" r="2.4"/><circle cx="25" cy="48" r="2.4"/></g><g fill="#C7475E"><circle cx="13" cy="46" r="2.4"/><circle cx="17" cy="51" r="2.4"/><circle cx="11" cy="52" r="2.4"/></g>',
    celltypes: '<circle cx="18" cy="20" r="10" fill="#E6F0FB" stroke="#2F6DB5" stroke-width="2"/><circle cx="18" cy="20" r="4" fill="#2F6DB5"/><path d="M38 12c6-2 12 2 12 8s-4 9-10 9-9-4-8-9c0-4 2-7 6-8z" fill="#FDF0E4" stroke="#D9772B" stroke-width="2"/><circle cx="42" cy="20" r="3.5" fill="#D9772B"/><path d="M14 40l8-4 8 4v8l-8 4-8-4z" fill="#ECF7EC" stroke="#3F9145" stroke-width="2"/><circle cx="22" cy="44" r="3.5" fill="#3F9145"/><ellipse cx="44" cy="45" rx="11" ry="7" fill="#FCEBEE" stroke="#C7475E" stroke-width="2"/><circle cx="44" cy="45" r="3" fill="#C7475E"/>',
    dna: '<path class="s" style="stroke-width:2.6" d="M22 6c0 13 20 13 20 26S22 45 22 58"/><path class="s" style="stroke-width:2.6;stroke:var(--cb)" d="M42 6c0 13-20 13-20 26s20 13 20 26"/><g class="s" style="stroke-width:1.8;stroke:var(--cb)"><path d="M25 12h14M28 19h8M28 45h8M25 52h14M27 32h10"/></g>',
    microscope: '<rect class="f1" x="27" y="8" width="9" height="22" rx="2" transform="rotate(-20 31 19)"/><rect class="f3 s" x="17" y="40" width="30" height="5" rx="2"/><path class="s" d="M24 52h26M40 52c6-6 6-16-2-22"/><rect class="f2" x="18" y="52" width="34" height="5" rx="2"/><circle class="f2" cx="27" cy="34" r="3"/>',
    flask: '<path class="fw s" d="M26 8h12M28 8v16L14 50a4 4 0 0 0 3.6 6h28.8A4 4 0 0 0 50 50L36 24V8"/><path class="f2" d="M19.5 42h25l4 8.5a2 2 0 0 1-1.8 2.9H17.3a2 2 0 0 1-1.8-2.9z"/><circle class="f1" cx="27" cy="47" r="2"/><circle class="f1" cx="36" cy="45" r="1.6"/>',
    mouse: '<ellipse class="f3 s" cx="30" cy="38" rx="18" ry="11"/><circle class="f3 s" cx="47" cy="30" r="7"/><circle class="f2 s" cx="45" cy="22" r="4.5"/><circle class="f1" cx="50" cy="29" r="1.4"/><path class="s" d="M12 40c-6 2-8 8-4 12"/><path class="s" d="M22 49v4M36 49v4"/>',
    molecule: '<g class="s" style="stroke-width:2.2"><path d="M20 22l12 8 12-8M32 30v14M32 44l-12 8M32 44l12 8"/></g><circle class="f1" cx="32" cy="30" r="6"/><circle class="f2 s" cx="20" cy="22" r="5"/><circle class="f2 s" cx="44" cy="22" r="5"/><circle class="f1" cx="32" cy="44" r="5"/><circle class="f3 s" cx="20" cy="52" r="4.5"/><circle class="f3 s" cx="44" cy="52" r="4.5"/>',
    network: '<g class="s" style="stroke-width:1.2;stroke:var(--cb)"><path d="M12 18l20 -4M12 18l20 14M12 18l20 32M12 46l20-32M12 46l20-14M12 46l20 4M32 14l20 18M32 32l20 0M32 50l20-18"/></g><g><circle class="f2 s" cx="12" cy="18" r="5"/><circle class="f2 s" cx="12" cy="46" r="5"/><circle class="f3 s" cx="32" cy="14" r="5"/><circle class="f3 s" cx="32" cy="32" r="5"/><circle class="f3 s" cx="32" cy="50" r="5"/><circle class="f1" cx="52" cy="32" r="6"/></g>',
    chart: '<rect class="fw s" x="8" y="8" width="48" height="48" rx="4"/><rect class="f2" x="16" y="34" width="7" height="14"/><rect class="f1" x="28" y="22" width="7" height="26"/><rect class="f2" x="40" y="28" width="7" height="20"/><path class="s" d="M14 48h36"/>',
    human: '<circle class="f2 s" cx="32" cy="14" r="7"/><path class="f3 s" d="M20 56V34a12 12 0 0 1 24 0v22"/><path class="s" d="M32 34v22"/>',
    // AI4S additions
    protein: '<path class="s" style="stroke-width:5;stroke:var(--c)" d="M7 20q4.5-13 9 0t9 0 9 0"/><path class="s" style="stroke-width:2.2;stroke:var(--cb)" d="M34 20c10 0 16 8 10 16"/><path class="f2" d="M12 36h24v-3.5l8 6-8 6V41H12z"/><path class="f1" d="M52 50H28v-3.5l-8 6 8 6V55h24z"/><path class="s" style="stroke-width:2.2;stroke:var(--cb)" d="M12 38.5c-6 2-6 12 0 14"/>',
    crystal: '<g class="s" style="stroke-width:1.5;stroke:var(--cb)"><path d="M22 14h28v28H22zM14 22l8-8M42 22l8-8M14 50l8-8M42 50l8-8"/></g><path class="s" style="stroke-width:1.8" d="M14 22h28v28H14z"/><circle class="f2" cx="32" cy="32" r="5.5"/><g class="f1"><circle cx="22" cy="14" r="3.2"/><circle cx="50" cy="14" r="3.2"/><circle cx="50" cy="42" r="3.2"/><circle cx="22" cy="42" r="3.2"/><circle cx="14" cy="22" r="3.8"/><circle cx="42" cy="22" r="3.8"/><circle cx="14" cy="50" r="3.8"/><circle cx="42" cy="50" r="3.8"/></g>',
    atom: '<g class="s" style="stroke-width:1.8;stroke:var(--cb)"><ellipse cx="32" cy="32" rx="25" ry="9"/><ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(-60 32 32)"/></g><circle class="f1" cx="32" cy="32" r="5.5"/><circle class="f2 s" cx="57" cy="32" r="3"/><circle class="f2 s" cx="19.5" cy="53.6" r="3"/><circle class="f2 s" cx="19.5" cy="10.4" r="3"/>',
    earth: '<circle class="f3 s" cx="32" cy="32" r="24"/><path class="f2" d="M14 24c4-6 10-8 15-5 3 2 1 6-3 7s-4 6-8 7-6-4-4-9zM36 14c6 0 12 4 14 10-3 1-6-1-8 1s0 6-3 7-5-3-4-7-3-5 1-11zM34 42c4-2 9 0 12 3-2 5-6 7-10 8-3-3-5-8-2-11z"/><g class="s" style="stroke-width:1;stroke:var(--c);opacity:.45"><path d="M8 32h48M32 8c-9 7-9 41 0 48M32 8c9 7 9 41 0 48"/></g><path class="s" style="stroke-width:2.2" d="M44 6c8 3 14 10 15 18M58 22l1 3.5-3.5-1"/>',
    field: '<rect class="fw s" x="8" y="8" width="48" height="48" rx="3"/><path class="f3" d="M10 10h44v44H10z"/><path class="f2" d="M18 46c-6-10 0-26 14-28s22 8 20 18-12 16-22 15c-6 0-10-1-12-5z"/><path class="f1" d="M26 40c-3-6 1-14 8-14s11 5 9 10-7 8-11 7c-3 0-5-1-6-3z"/><g class="s" style="stroke-width:1.2;stroke:#fff"><path d="M14 30c6-4 12-4 18 0s12 4 18 0"/></g>',
    robot: '<rect class="f2" x="10" y="50" width="26" height="6" rx="2"/><rect class="f1" x="18" y="40" width="10" height="10" rx="2"/><path class="s" style="stroke-width:6;stroke:var(--c)" d="M23 40L30 22 46 16"/><circle class="fw s" cx="23" cy="40" r="3.2"/><circle class="fw s" cx="30" cy="22" r="3.2"/><circle class="fw s" cx="46" cy="16" r="3"/><path class="s" style="stroke-width:2.4" d="M49 18l4 6M46 20l2 7"/><path class="fw s" d="M48 38h10l-1.5 14a2 2 0 0 1-2 1.8h-3a2 2 0 0 1-2-1.8z"/><path class="f2" d="M49.4 46h7.2l-.6 6h-6z"/>',
    pill: '<g transform="rotate(-40 30 30)"><rect class="f3 s" x="12" y="22" width="36" height="16" rx="8"/><path class="f1" d="M30 22h10a8 8 0 0 1 0 16H30z"/><path class="s" d="M30 22v16"/></g><circle class="f2 s" cx="46" cy="48" r="8"/><path class="s" d="M41 48h10"/>',
    battery: '<rect class="f3 s" x="10" y="18" width="40" height="28" rx="4"/><rect class="f1" x="50" y="26" width="5" height="12" rx="1.5"/><rect class="f1" x="15" y="23" width="8" height="18" rx="1.5"/><rect class="f1" x="25" y="23" width="8" height="18" rx="1.5"/><rect class="f2" x="35" y="23" width="8" height="18" rx="1.5"/>',
    mesh: '<g class="s" style="stroke-width:1.2;stroke:var(--cb)"><path d="M10 14L28 10 46 16 56 30 50 48 32 54 14 48 8 30zM10 14L24 26 28 10M28 10L38 28 46 16M46 16L56 30 38 28M56 30L50 48 38 28 32 40 50 48M32 54L32 40 14 48 24 26 8 30 14 48M24 26L38 28 32 40 24 26"/></g><g class="f1"><circle cx="24" cy="26" r="2.4"/><circle cx="38" cy="28" r="2.4"/><circle cx="32" cy="40" r="2.4"/></g><g class="f2"><circle cx="10" cy="14" r="2"/><circle cx="28" cy="10" r="2"/><circle cx="46" cy="16" r="2"/><circle cx="56" cy="30" r="2"/><circle cx="50" cy="48" r="2"/><circle cx="32" cy="54" r="2"/><circle cx="14" cy="48" r="2"/><circle cx="8" cy="30" r="2"/></g>',
    mpnn: '<g class="s" style="stroke-width:1.4;stroke:var(--cb)"><path d="M12 14L32 32M52 12L32 32M56 44L32 32M30 56L32 32M8 40L32 32M12 14L8 40M52 12L56 44"/></g><g class="s" style="stroke-width:2;stroke:var(--c)"><path d="M17 18.5l8 7M47 17l-8 8M51 41.5l-11-5M30.5 51l1-10M13 38.5l11-3.5"/></g><g class="f2"><circle cx="12" cy="14" r="5"/><circle cx="52" cy="12" r="5"/><circle cx="56" cy="44" r="5"/><circle cx="30" cy="56" r="5"/><circle cx="8" cy="40" r="5"/></g><circle class="f1" cx="32" cy="32" r="8"/><circle class="fw" cx="32" cy="32" r="3"/>',
    chip: '<rect class="f3 s" x="16" y="16" width="32" height="32" rx="4"/><rect class="f1" x="24" y="24" width="16" height="16" rx="2"/><g class="s"><path d="M24 8v8M32 8v8M40 8v8M24 48v8M32 48v8M40 48v8M8 24h8M8 32h8M8 40h8M48 24h8M48 32h8M48 40h8"/></g>',
    // lab and data glyphs (own work, CC0)
    tube: '<path class="fw s" d="M24 15h16v34a8 8 0 0 1-16 0z"/><path class="f2" d="M25 31h14v18a7 7 0 0 1-14 0z"/><rect class="f1" x="21" y="7" width="22" height="8" rx="2"/>',
    pipette: '<rect class="f1" x="27" y="4" width="10" height="5" rx="2"/><path class="s" d="M32 9v5"/><path class="f3 s" d="M24 14h16v22l-4 6h-8l-4-6z"/><path class="s" d="M28 21h8"/><path class="fw s" d="M29 42h6l-2 15h-2z"/><circle class="f2" cx="32" cy="61" r="2"/>',
    plate: '<rect class="fw s" x="6" y="14" width="52" height="38" rx="4"/><circle class="f1" cx="15" cy="23" r="2.7"/><circle class="f2" cx="22" cy="23" r="2.7"/><circle class="f3" cx="29" cy="23" r="2.7"/><circle class="f1" cx="36" cy="23" r="2.7"/><circle class="f2" cx="43" cy="23" r="2.7"/><circle class="f3" cx="50" cy="23" r="2.7"/><circle class="f3" cx="15" cy="30" r="2.7"/><circle class="f1" cx="22" cy="30" r="2.7"/><circle class="f2" cx="29" cy="30" r="2.7"/><circle class="f3" cx="36" cy="30" r="2.7"/><circle class="f1" cx="43" cy="30" r="2.7"/><circle class="f2" cx="50" cy="30" r="2.7"/><circle class="f2" cx="15" cy="37" r="2.7"/><circle class="f3" cx="22" cy="37" r="2.7"/><circle class="f1" cx="29" cy="37" r="2.7"/><circle class="f2" cx="36" cy="37" r="2.7"/><circle class="f3" cx="43" cy="37" r="2.7"/><circle class="f1" cx="50" cy="37" r="2.7"/><circle class="f1" cx="15" cy="44" r="2.7"/><circle class="f2" cx="22" cy="44" r="2.7"/><circle class="f3" cx="29" cy="44" r="2.7"/><circle class="f1" cx="36" cy="44" r="2.7"/><circle class="f2" cx="43" cy="44" r="2.7"/><circle class="f3" cx="50" cy="44" r="2.7"/>',
    scissors: '<path class="s" d="M23.5 22.5L54 46M23.5 41.5L54 18"/><circle class="fw s" cx="18" cy="18" r="7"/><circle class="fw s" cx="18" cy="46" r="7"/><circle class="f1" cx="38.5" cy="32" r="2.5"/>',
    spectrum: '<path class="s" d="M10 8v46h46"/><g class="s"><path d="M16 54V42M22 54V22M28 54V46M34 54V12M40 54V36M46 54V28M51 54V47"/></g><circle class="f1" cx="34" cy="12" r="2.5"/>',
    chromatogram: '<path class="f3" d="M12 52h6c3 0 3-22 6-22s3 22 6 22c2 0 3-34 6-34s4 34 6 34c2 0 3-14 5-14s3 14 5 14h4z"/><path class="s" d="M10 8v46h46"/><path class="s" d="M12 52h6c3 0 3-22 6-22s3 22 6 22c2 0 3-34 6-34s4 34 6 34c2 0 3-14 5-14s3 14 5 14h4"/>',
    volcano: '<path class="s" d="M10 8v46h46"/><path class="s" style="stroke-width:1;stroke-dasharray:2 2;stroke:var(--cb)" d="M10 32h46M24 8v46M40 8v46"/><g class="f2"><circle cx="30" cy="50" r="2"/><circle cx="34" cy="49" r="2"/><circle cx="32" cy="45" r="2"/><circle cx="28" cy="46" r="2"/><circle cx="36" cy="45" r="2"/><circle cx="31" cy="41" r="2"/><circle cx="33" cy="38" r="2"/><circle cx="27" cy="42" r="2"/><circle cx="37" cy="41" r="2"/><circle cx="29" cy="36" r="2"/><circle cx="35" cy="35" r="2"/></g><g class="f1"><circle cx="18" cy="28" r="2.4"/><circle cx="14" cy="20" r="2.4"/><circle cx="20" cy="22" r="2.4"/><circle cx="16" cy="14" r="2.4"/><circle cx="46" cy="26" r="2.4"/><circle cx="50" cy="16" r="2.4"/><circle cx="44" cy="20" r="2.4"/><circle cx="52" cy="24" r="2.4"/></g>',
    boxplot: '<path class="s" d="M10 8v46h46"/><path class="s" d="M20 24v6M20 44v6M42 12v6M42 34v8"/><rect class="f3 s" x="14" y="30" width="12" height="14" rx="1"/><path class="s" d="M14 38h12"/><rect class="f2 s" x="36" y="18" width="12" height="16" rx="1"/><path class="s" d="M36 25h12"/>',
    roc: '<path class="f3" d="M10 54C12 26 24 14 56 10V54z"/><path class="s" d="M10 8v46h46"/><path class="s" style="stroke-width:1;stroke-dasharray:3 3" d="M10 54L56 8"/><path class="s" d="M10 54C12 26 24 14 56 10"/>',
    checklist: '<rect class="fw s" x="14" y="10" width="36" height="46" rx="4"/><rect class="f1" x="24" y="6" width="16" height="8" rx="2"/><path class="s" d="M20 25l3 3 5-6M20 36l3 3 5-6M20 47l3 3 5-6"/><g class="f2"><rect x="31" y="24" width="13" height="3" rx="1.5"/><rect x="31" y="35" width="13" height="3" rx="1.5"/><rect x="31" y="46" width="10" height="3" rx="1.5"/></g>',
    target: '<circle class="f3 s" cx="32" cy="32" r="22"/><circle class="fw s" cx="32" cy="32" r="14"/><circle class="f1" cx="32" cy="32" r="6"/>',
  };

  function icon(name) {
    const body = ICONS[name];
    if (!body) return `<svg viewBox="0 0 16 16"><title>missing icon ${name}</title><rect x="2" y="2" width="12" height="12" fill="none" stroke="currentColor" stroke-dasharray="2 2"/></svg>`;
    return `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  // Deterministic pseudo-random numbers so mini visualisations are identical on every render.
  function rng(seed) { let s = (seed * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  const RAMP = {
    blue: ['#F2F7FD', '#C9DDF4', '#8DB6E6', '#4D86CF', '#24589E'],
    amber: ['#FEF5EC', '#FBD9B9', '#F5AF73', '#E07B39', '#A9531D'],
    violet: ['#F6F2FC', '#DCCFF1', '#B79EE0', '#8A66C4', '#5C3D96'],
    teal: ['#EFFAF8', '#C2EAE4', '#7FCDC2', '#2A9D8F', '#1B6B61'],
    rose: ['#FDF1F0', '#F7CBC7', '#EC958E', '#C8463D', '#8E2B24'],
    green: ['#F0F8F2', '#C6E6CF', '#8ECB9F', '#3E9B5A', '#28683B'],
    slate: ['#F5F6F8', '#DADEE3', '#AEB5BE', '#7A838E', '#4B535C'],
  };

  function hydrate(root) {
    root.querySelectorAll('.ill[data-illus]').forEach((el) => {
      if (el.querySelector('svg')) return;
      const body = ILLUS[el.dataset.illus];
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 64 64');
      svg.innerHTML = body || '<rect x="4" y="4" width="56" height="56" fill="none" stroke="#999" stroke-dasharray="4 3"/>';
      if (!body) console.warn('diagram-kit: unknown illustration', el.dataset.illus);
      el.prepend(svg);
    });
    root.querySelectorAll('.heat').forEach((el) => {
      if (el.children.length) return;
      const r = +el.dataset.rows || 6, c = +el.dataset.cols || 6, rand = rng(+el.dataset.seed || 1);
      const ramp = RAMP[el.dataset.tone] || RAMP.blue;
      el.style.gridTemplateColumns = `repeat(${c}, auto)`;
      for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
        // attention-like: strong near the diagonal and on a few "key" columns, plus noise
        const v = Math.min(0.999, 0.55 * Math.exp(-Math.abs(i - j) / 1.4) + (j % 4 === 1 ? 0.25 : 0) + 0.35 * rand());
        const cell = document.createElement('i');
        cell.style.background = ramp[Math.floor(v * ramp.length)];
        el.appendChild(cell);
      }
    });
    root.querySelectorAll('.vec').forEach((el) => {
      if (el.children.length) return;
      const n = +el.dataset.n || 6, rand = rng(+el.dataset.seed || 2), ramp = RAMP[el.dataset.tone] || RAMP.blue;
      if (el.dataset.tone && ![...el.classList].some((c) => c.startsWith("t-"))) el.classList.add(`t-${el.dataset.tone}`);
      for (let k = 0; k < n; k++) {
        const cell = document.createElement('i');
        cell.style.background = ramp[Math.floor(rand() * ramp.length * 0.999)];
        el.appendChild(cell);
      }
    });
    root.querySelectorAll('.badge').forEach((el) => {
      if (el.children.length) return;
      el.innerHTML = icon(el.classList.contains('frz') ? 'snowflake' : 'flame');
      el.title = el.classList.contains('frz') ? 'frozen' : 'trainable';
    });
    root.querySelectorAll('.toks').forEach((el) => {
      if (el.children.length) return;
      const n = +el.dataset.n || 6;
      for (let k = 0; k < n; k++) {
        const tok = document.createElement('i');
        const tone = k === 0 && el.dataset.first ? el.dataset.first : el.dataset.tone;
        if (tone) tok.className = `t-${tone}`;
        el.appendChild(tok);
      }
    });
    root.querySelectorAll('i[data-icon]').forEach((el) => {
      const span = document.createElement('span');
      span.className = el.className;
      span.style.display = 'contents';
      span.innerHTML = icon(el.dataset.icon);
      el.replaceWith(span.firstChild);
    });
    root.querySelectorAll('.decision').forEach((d) => {
      if (d.querySelector('svg.dia')) return;
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('class', 'dia');
      s.setAttribute('viewBox', '0 0 100 100');
      s.setAttribute('preserveAspectRatio', 'none');
      s.innerHTML = '<polygon points="50,1 99,50 50,99 1,50" fill="var(--ct, #FFFFFF)" stroke="var(--c, #333333)" stroke-width="1" vector-effect="non-scaling-stroke"/>';
      d.prepend(s);
    });
  }

  function box(el, origin) {
    const r = el.getBoundingClientRect();
    return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height, cx: r.left - origin.left + r.width / 2, cy: r.top - origin.top + r.height / 2 };
  }

  function autoSides(a, b) {
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const xOverlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const yOverlap = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (yOverlap > 6 || (xOverlap <= 0 && Math.abs(dx) > Math.abs(dy))) return dx >= 0 ? ['r', 'l'] : ['l', 'r'];
    return dy >= 0 ? ['b', 't'] : ['t', 'b'];
  }

  function anchor(b, side, at, gap) {
    switch (side) {
      case 'l': return { x: b.x - gap, y: b.y + b.h * at, h: true, side: 'l' };
      case 'r': return { x: b.x + b.w + gap, y: b.y + b.h * at, h: true, side: 'r' };
      case 't': return { x: b.x + b.w * at, y: b.y - gap, h: false, side: 't' };
      default: return { x: b.x + b.w * at, y: b.y + b.h + gap, h: false, side: 'b' };
    }
  }

  function route(A, B, mid, loop) {
    // Same-side connections (e.g. residual/skip paths) loop outward by `loop` px.
    if (A.side === B.side) {
      const off = loop ?? 14;
      if (A.side === 'l' || A.side === 'r') {
        const x = A.side === 'l' ? Math.min(A.x, B.x) - off : Math.max(A.x, B.x) + off;
        return [A, { x, y: A.y }, { x, y: B.y }, B];
      }
      const y = A.side === 't' ? Math.min(A.y, B.y) - off : Math.max(A.y, B.y) + off;
      return [A, { x: A.x, y }, { x: B.x, y }, B];
    }
    if (A.h && B.h) {
      if (Math.abs(A.y - B.y) < 0.5) return [A, B];
      const mx = A.x + (B.x - A.x) * mid;
      return [A, { x: mx, y: A.y }, { x: mx, y: B.y }, B];
    }
    if (!A.h && !B.h) {
      if (Math.abs(A.x - B.x) < 0.5) return [A, B];
      const my = A.y + (B.y - A.y) * mid;
      return [A, { x: A.x, y: my }, { x: B.x, y: my }, B];
    }
    if (A.h) return [A, { x: B.x, y: A.y }, B];
    return [A, { x: A.x, y: B.y }, B];
  }

  function roundedPath(pts, r) {
    let d = `M${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      const l1 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const l2 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const rr = Math.min(r, l1 / 2, l2 / 2);
      const a = { x: p1.x - ((p1.x - p0.x) / l1) * rr, y: p1.y - ((p1.y - p0.y) / l1) * rr };
      const b = { x: p1.x + ((p2.x - p1.x) / l2) * rr, y: p1.y + ((p2.y - p1.y) / l2) * rr };
      d += ` L${a.x.toFixed(2)},${a.y.toFixed(2)} Q${p1.x.toFixed(2)},${p1.y.toFixed(2)} ${b.x.toFixed(2)},${b.y.toFixed(2)}`;
    }
    const last = pts[pts.length - 1];
    return `${d} L${last.x.toFixed(2)},${last.y.toFixed(2)}`;
  }

  function pointAt(pts, t) {
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      segs.push(l);
      total += l;
    }
    let target = total * t;
    for (let i = 0; i < segs.length; i++) {
      if (target <= segs[i] || i === segs.length - 1) {
        const f = segs[i] ? target / segs[i] : 0;
        return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
      }
      target -= segs[i];
    }
    return pts[0];
  }

  function draw(fig) {
    fig.querySelectorAll(':scope > svg.dg-edges, :scope > .edge-label').forEach((n) => n.remove());
    const data = fig.querySelector('script.dg-edges-data');
    if (!data) return;
    let edges;
    try { edges = JSON.parse(data.textContent); } catch (e) { console.error('diagram-kit: edge JSON is invalid', e); return; }
    const origin = fig.getBoundingClientRect();
    const academic = fig.classList.contains('academic');
    const conf = fig.classList.contains('conf');
    const illus = fig.classList.contains('illus');
    const PAL = academic ? ACADEMIC_TONES : conf ? CONF_TONES : illus ? ILLUS_TONES : TONES;
    const DEFAULT_TONE = academic || conf ? 'ink' : 'slate';
    const colorOf = (tone) => (PAL[tone] || PAL[DEFAULT_TONE])[0];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'dg-edges');
    svg.setAttribute('width', fig.scrollWidth);
    svg.setAttribute('height', fig.scrollHeight);
    const defs = document.createElementNS(NS, 'defs');
    svg.appendChild(defs);
    const made = new Set();
    const marker = (tone) => {
      const id = `dg-arrow-${tone}`;
      if (!made.has(id)) {
        made.add(id);
        const m = document.createElementNS(NS, 'marker');
        m.setAttribute('id', id);
        m.setAttribute('viewBox', '0 0 10 10');
        m.setAttribute('refX', '8.5');
        m.setAttribute('refY', '5');
        m.setAttribute('markerWidth', academic ? '5.5' : '6.5');
        m.setAttribute('markerHeight', academic ? '5.5' : '6.5');
        m.setAttribute('markerUnits', 'userSpaceOnUse');
        m.setAttribute('orient', 'auto-start-reverse');
        m.innerHTML = academic || conf
          ? `<path d="M0.5,1 L9.5,5 L0.5,9 z" fill="${colorOf(tone)}"/>`
          : `<path d="M1,1.2 L9,5 L1,8.8 Q2.6,5 1,1.2 z" fill="${colorOf(tone)}"/>`;
        defs.appendChild(m);
      }
      return `url(#${id})`;
    };
    for (const e of edges) {
      const a = document.getElementById(e.from);
      const b = document.getElementById(e.to);
      if (!a || !b) { console.warn('diagram-kit: missing element for edge', e); continue; }
      const A0 = box(a, origin);
      const B0 = box(b, origin);
      const [sa, sb] = autoSides(A0, B0);
      const gap = e.gap ?? 3;
      const A = anchor(A0, e.fromSide || sa, e.fromAt ?? 0.5, e.arrow === 'start' || e.arrow === 'both' ? gap : 0);
      const B = anchor(B0, e.toSide || sb, e.toAt ?? 0.5, e.arrow === 'none' || e.arrow === 'start' ? 0 : gap);
      // Snap to a straight line whenever the two boxes overlap along the connecting axis
      // (opposite sides only). Kinks of a few pixels are the most common ugliness in diagrams.
      if (e.snap !== false) {
        const opp = { l: 'r', r: 'l', t: 'b', b: 't' };
        if (opp[A.side] === B.side) {
          const inside = (v, lo, len) => v >= lo + 2 && v <= lo + len - 2;
          if (!A.h) {
            if (inside(A.x, B0.x, B0.w)) B.x = A.x; else if (inside(B.x, A0.x, A0.w)) A.x = B.x;
          } else {
            if (inside(A.y, B0.y, B0.h)) B.y = A.y; else if (inside(B.y, A0.y, A0.h)) A.y = B.y;
          }
        }
      }
      const pts = route(A, B, e.mid ?? 0.5, e.loop);
      const tone = e.tone || DEFAULT_TONE;
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', roundedPath(pts, academic ? 2 : 7));
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', colorOf(tone));
      path.setAttribute('stroke-width', e.width || (academic ? 0.9 : conf ? 1.2 : illus ? 1.8 : 1.25));
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      if (e.style === 'dashed') path.setAttribute('stroke-dasharray', academic ? '3 2' : '4 3');
      if (e.style === 'dotted') path.setAttribute('stroke-dasharray', '0.5 3');
      const arrow = e.arrow || 'end';
      if (arrow === 'end' || arrow === 'both') path.setAttribute('marker-end', marker(tone));
      if (arrow === 'start' || arrow === 'both') path.setAttribute('marker-start', marker(tone));
      svg.appendChild(path);
      if (e.label) {
        const p = pointAt(pts, e.labelAt ?? 0.5);
        const lab = document.createElement('div');
        lab.className = academic ? 'edge-label' : `edge-label t-${tone}`;
        lab.textContent = e.label;
        lab.style.left = `${p.x}px`;
        lab.style.top = `${p.y}px`;
        fig.appendChild(lab);
      }
    }
    fig.appendChild(svg);
  }

  async function run() {
    const figs = [...document.querySelectorAll('.dg')];
    figs.forEach(hydrate);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    figs.forEach(draw);
    // Size the printed page to the figure, so Ctrl+P → "Save as PDF" gives an exact vector PDF
    // even where render.mjs is not available.
    if (figs[0] && !document.getElementById('dg-page')) {
      const r = figs[0].getBoundingClientRect();
      const st = document.createElement('style');
      st.id = 'dg-page';
      st.textContent = `@page { size: ${Math.ceil(r.right)}px ${Math.ceil(r.bottom)}px; margin: 0; }
        @media print { html, body { margin: 0; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`;
      document.head.appendChild(st);
    }
    document.documentElement.dataset.diagram = 'ready';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  window.addEventListener('resize', () => document.querySelectorAll('.dg').forEach(draw));
})();
