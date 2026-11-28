# Scientific simulation

The simulation lives in `src/physics/` and is completely separate from rendering.
`step(state, action)` is a pure function that returns the new state, a log event, and the
list of electron movements. The 3D scene, the 2D fallback and the status panel only *read* it.

## State

| Field | Meaning |
|---|---|
| `rod` | The rod in hand: `positive`, `negative` or none |
| `proximity` | 0 = far away (no effect); (0, 1] = near; 1 = closest approach without touching |
| `touching` | Rod touching the knob |
| `grounded` | Electroscope connected to Earth |
| `netCharge` | Net charge in **illustrative units** (positive = electron deficit) |

Charge values are never shown as numbers. The UI only shows signs and qualitative words
(*closed, slight, moderate, wide*). Leaf angles are an educational approximation.

## Model rules

**Only electrons move.** Positive charge on the metal is an electron deficit. Positive ions are
drawn at fixed positions (on the knob/rod, and riding on the leaves); only the blue electron
symbols ever travel through the knob, rod, Earth wire or onto/off the charged rod.

**Distribution.** The conductor has two regions: the *top* (knob + upper rod) and the *bottom*
(leaves). Without an outside influence the net charge is shared equally. A nearby rod shifts
electrons by an amount that grows with proximity:

- positive rod → electrons pulled up to the knob → leaves relatively positive
- negative rod → electrons pushed down to the leaves → leaves relatively negative

Induction never changes the net charge (verified by a randomized conservation test).

**Leaf divergence** depends only on the charge on the leaves: like charges on the two leaves
repel. The angle rises smoothly and saturates (`44° · (1 − e^(−|q|/3.2))`) — qualitative only.

**Contact.** Touching the knob brings the electroscope to the rod's sign (the rod is treated as a
large charged conductor). Negative rod: electrons flow *rod → electroscope*. Positive rod:
electrons flow *electroscope → rod*. Removing the rod leaves the same sign.

**Grounding.** While grounded, the electroscope and Earth form one large conductor; Earth acts as
the far end, so the leaves are neutral and any induced charge sits on the knob:
`Q = −sign(rod) · shift`. With no rod nearby this gives `Q = 0` (discharging).

**Charging by induction (correct order):** approach → ground → disconnect ground → remove rod.
The trapped charge is the **opposite** sign to the inducing rod.
If the rod is removed **while still grounded**, electrons flow back and the electroscope ends
neutral; the app logs this as a failed induction and explains why.

**Charge identification and the moderate range.** When the rod's sign is opposite to the
electroscope's existing charge, the model limits the effect so the leaf charge can fall to at
most 20 % of its resting value. So an opposite charge *decreases* divergence but never closes
and re-opens the leaves. In reality a strong or very close opposite charge can make the leaves
collapse and then re-open with the opposite charge; this model does not simulate that, and the
status panel says so whenever the limit is active. A **neutral** electroscope diverges equally
for either polarity, so it cannot identify a sign (tested).

## Guards against impossible states

- Touching while grounded is refused (the charge would drain straight to Earth).
- Connecting Earth while the rod touches the knob is refused.
- Switching rods while one is near is refused.
- Proximity is clamped and NaN-safe.
- `checkInvariants()` (touching ⇒ rod at contact distance; grounded ⇒ Earth equilibrium;
  regions sum to the net charge; electron counts ≥ 0) is asserted after every one of
  12 000 random actions in the test suite.

## Tests (`npm test`)

`src/physics/engine.test.ts` and `src/content/experiments.test.ts` — 39 tests, including:
negative/positive contact → same sign; induction without grounding preserves neutrality and is
reversible; negative/positive grounded induction → opposite sign; wrong grounding order → neutral;
grounding a charged electroscope neutralizes it with the correct electron direction;
same-sign approach increases divergence; opposite-sign approach decreases it without reversal;
reset restores the initial state; randomized invariant and conservation checks; and every guided
experiment replays without a rejected action and ends with the correct sign.
