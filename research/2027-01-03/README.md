# Nemotroniks research update — 3 January 2027

## Research question and boundaries

Nemotroniks is a CPU-oriented experimental study of small, interconnected, recurrent neural networks in a closed simulated environment. We investigate whether specialized networks with shared neurons can learn adaptive behavior from continuous sensorimotor experience, without a language model or a prewritten search policy controlling their body.

The present tissue has 25 neurons, 243 delayed connections and 278 original scalar parameters. It contains overlapping sensory, internal-state, motor and shared coordination groups. The simulated body has a finite energy reserve, food storage, receptors and continuous motion. This is a functional toy model, not a biological brain reconstruction or a claim of consciousness.

Native organism checkpoints were retained. Parameter-only tests use diagnostic forks, while designated continuation tests start from complete trained snapshots. Three lineages are not a population-scale sample.

## What we tested

The main local series summarized here contains **1,571 physical runs, 4,507,533 simulated physical ticks**, plus separately recorded neural probes. Counts refer to the named experimental runs, not independent organisms; third-party tests and smoke runs are excluded. The latest software suite passed 57/57 checks. These are implementation/invariant checks, not statistical proof of intelligence.

| Experiment | Observation | Limitation |
|---|---|---|
| Combined causal readout | A learned direct sensory readout was viable on 9/9 held-out cases. Removing hidden tissue activations did not remove this performance. | A bypass is not evidence of learned sensorimotor processing in the tissue. Associative weight-increment recall gave no established benefit. |
| Causal neuron microscope | 27 checkpoints, 216 states, 648 interventions; selected nodes had larger effects than matched random groups. | Repeated snapshots from the same three lineages are correlated; the original checkpoint weights were frozen. |
| Signal pathways | A joint receptor response of lineage 1408 was ~62 times greater than its isolated difference-channel response. Inverting one gain corrected the sign in lineage 1407. | Neither fixed modification established reliable food acquisition. |
| Consequence learning | Lineage 1405 issued 1,742 apparently correct commands after losing all usable energy. | Scoring only powered situations reversed the apparent benefit: trained local controller 36.8% versus frozen 48.7% correct commands in the focal diagnostic. |
| Hunger and hypometabolism | Separate reserve warning; reversible internal activity reduction decreased average internal activation ~14.8% and transmission expenditure ~2.5%. | An imposed reserve warning or constant bias is not learned interpretation of hunger. |
| Cyclic scarcity and recovery | 45/45 scarcity periods reached low reserves without power loss; 60/60 recovery periods restored reserve. On new focal maps, cyclic both-mode training survived 5/6 versus 2/6 for the equal-budget balanced-food both-mode control. | Mirrored and blind controls often survived; the schedule improved resilience, not necessarily directed search. |
| Energy mobilization | An existing motor neuron could request a bounded increase in actuator amplitude, with actual effort charged to the same reserve. | With identical learned weights, disabling mobilization still gave 5/6 viable cases and essentially the same balance. No demonstrated benefit from the request itself. |
| Outcome prediction and credit assignment | A learned immediate-outcome predictor plus local eligibility trace gave one strict 1405 success; immediate credit plus predictor increased powered movement alignment from 12.14% to 29.87% across six cases. | The latter did not improve survival; methods did not reliably exceed all controls. |

## Latest causal case study: lineage 1405

The successful configuration was learned with a scalar expected-outcome predictor and an eligibility trace. Only 16 of the original 278 parameters changed (14 motor-input synapses and two biases). The two largest changes were:

- Edge **23 → 12**: −0.28520753 to −0.15179568.
- Bias of node **12**: −0.10866443 to +0.01859994.

At the same probe state, the joint sensory response changed from +0.02873 to +0.04051, while mean motor offset decreased from +0.14468 to +0.06124. This measures a causal motor response, not understanding or intent.

We exactly reproduced the historical successful trial (environment seed 663000), then used six previously unused maps. Transferring only the trained weights into an identical original diagnostic body yielded 4/6 viable trials, the same count as the coarse-baseline control. Mean energy balance was −2.6898 versus −2.7547. **There were no strict directional wins in that six-map weight-only cohort.**

When starting instead from the complete trained snapshot, the same configuration was viable in 5/6, with two strict wins on new maps:

| Environment | True receptors | Blind | Mirrored | Coarse baseline, true |
|---|---:|---:|---:|---:|
| 673000 | ~0 | −2.7459 | −0.9768 | −2.7999 |
| 679000 | ~0 | −3.2376 | −3.2077 | −3.3664 |

The other maps did not meet the criterion. In a separate parameter-ablation series (historical map plus two new maps), the full configuration also strictly won on 685000. Retaining only the two largest changes, or only the parameters feeding motor neuron 12, produced 3/3 viable runs, but mirrored receptors survived those too. Removing the two largest changes from the full configuration produced 0/3 viable runs. These are causal clues, not a general-purpose search policy. Differences between full-state and weight-only trials may reflect multiple components of state, including body and recurrent activity; we have not isolated which component is responsible.

Public data extracts with no local paths or personal records accompany this report: [206 trial rows](forensics_runs.csv) of the 1405 case study, [37 timestamped weight-only probes](weight_trajectory.csv) and [16 changed parameters](changed_weights.csv). They are results, not an executable reproduction package; the older standalone lab remains separate.

## Thanks to Glassbox Lonk

We want to explicitly thank the author of [GLASSBOX_LONK](https://github.com/probablyapigeon/GLASSBOX_LONK) for making the original training evidence available in the [research handoff archive at the reviewed commit](https://github.com/probablyapigeon/GLASSBOX_LONK/blob/e5bf4d29b09ef5b25b91eb3f6c44318fcaae5799/Codex_Lonk_Research_Handoff.zip). Having training source, a full 3,200-update decision/update journal, and 33 checkpoints including the starting state made an unusually useful causal analysis possible.

The successful native pilot learns a choice among four programmed actions from independently sampled blocked/has-item states. The update uses the immediate observed reward minus its predicted value, rather than a demonstrated long-horizon temporal credit mechanism. The archive records 17/54 correct stops after pickup in the first 100 decisions versus 91/91 in the last 200 decisions (which also contain 109/109 appropriate pickup choices). The successful recorded evaluation completed 12/12 episodes; the forced-action negative pilot did not. The author records a one-ULP replay divergence; we do not claim bit-identical reproduction.

We are interested in two distinct applications:
1. **Nemotroniks:** adapt the experimental method — choice, observed consequence, expected outcome and a weight/activation chronology — to continuous native neural tissue. Do not import a programmed SEARCH action or treat the published task as evidence of open-ended learning.
2. **Local information tools:** experiment later with a bounded learned selector of reversible, explicitly permitted tool actions for a librarian and injection-defense workflow. The permission graph, data provenance, and execution authority must remain outside the learned selector; neither selection nor learning grants new rights. These are planned experiments, not deployed integrations.

No third-party code or archive content is redistributed here. We also reviewed Lyra and MemGraphRAG as useful reference points for sensory associations and structured memory, respectively; they address different tasks.

## Next experiments and invitation

Keep the organism's body and environment stable while isolating the learning rule and state components. Replicate the result using independent lineages and independently chosen maps; compare powered motion, energy balance and causal receptor ablations, rather than survival alone. Test whether complete recurrent state rather than parameter weights explains the transfer difference, then explore adaptive specialization and a minimal bounded learned tool selector.

We welcome independent replication, criticism and references for low-compute continual learning, recurrent credit assignment and embodied adaptive control. Negative results are as useful as positive ones. Please identify your experiment settings and what controls were used.

Existing public companion projects: [Nemotroniks standalone lab](https://github.com/drakehalickar/nemotroniks-lab-standalone), [associative memory toolkit](https://github.com/drakehalickar/nemotroniks-memory-toolkit), and [knowledge stack](https://github.com/drakehalickar/nemotroniks-knowledge-stack).
