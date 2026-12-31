# Nemotroniks Lab

Offline experiments with synthetic signals and simulated cells. Download and extract the entire tree, then open START.html in any folder below. Russian controls. No server, account or package installation needed. GitHub's source viewer does not run HTML.

| Folder | Experiment |
|---|---|
| [tm/0.1](tm/0.1/) | Modular learning and observational versus interventional information |
| [tm/0.2](tm/0.2/) | Width scaling up to 500× |
| [tm/0.3](tm/0.3/) | Prediction of noisy multichannel sequences |
| [tm/0.4](tm/0.4/) | Closed sensor–motor loop and plasticity |
| [tm/0.5](tm/0.5/) | Energy foraging and controller selection |
| [tm/0.6](tm/0.6/) | Independent cells and local signals |
| [tm/0.7](tm/0.7/) | CellLife port and bundled 0.6 colony |
| [dsh/0.7](dsh/0.7/) | DeepSeek Harness branch from 0.6 with generational selection |
| [dsh/0.8](dsh/0.8/) | DeepSeek Harness branch with partial sensing and a raw channel |

The two 0.7 experiments are different. The Harness 0.6 source matched tm/0.6 byte for byte and is listed once. Relative paths in optional cross-version tests were adjusted for this layout.

## Checks

Run `node tests.js` inside each version. All nine suites exited 0 on Node 26.15.1. All nine START.html#test pages returned their test arrays in headless Edge. Additional passing checks were `node scale-tests.js --baseline` in tm/0.2 and `node tests.js --old` in tm/0.6. In probe25, `node run.js` prints 45 rows of key and speed at 25, 30 and 50 simulated seconds using a copy of the 0.4 core. Samples at impulse times precede the kick. Keys encode seed, mode and kick count (none, 25 s only, or 25 and 30 s).

Example observations from the checks
* TM 0.7 seed 42 at 60 s recorded 72 births, 72 living cells and 139 edges.
* DSH 0.7 passed five generations in its test. DSH 0.8's deliberately designed pair recorded 1817 fed ticks with the channel and 690 without it. This demonstrates a constructed communication control. It does not establish spontaneous communication.

JSON files are synthetic fixtures and historical outputs. Timing and memory depend on the machine. Full selection campaigns were not rerun for packaging. Optional experiment scripts can rewrite results, so run those in a disposable copy. DSH 0.8 experiment.js accepts GENS, COLLECTIVES and SEEDS environment overrides.

## Scope and attribution

Engineered sensors, learning rules, selection and physics constrain what can emerge. These toy experiments do not establish intelligence, biological accuracy or tissue formation.

The JavaScript CellLife adaptation in tm/0.7 derives from [ArtemOnigiri/CellLife](https://github.com/ArtemOnigiri/CellLife/tree/ebd57dc7e147dd57443c5f9404f97f4a724f063a), copyright (c) 2020 Artem Yashin, [MIT notice](tm/0.7/LICENSE). Fixed-step disk contacts, spring links and seeded randomness approximate Unity physics. Unity parity was not tested. See the local README for genome and energy-transfer quirks. No blanket license is added to the collection.
