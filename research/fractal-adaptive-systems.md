# Fractal-inspired adaptive systems (FAS): a research hypothesis
**Nemotroniks research note v0.1 · 2027-01-03 · proposed, not demonstrated**

## 1. Motivation and scope

Our objective is a system that adapts to changing environments during its lifetime, rather than rebuilding a controller for every new condition. Small specialized neural modules are a plausible starting point because experimentation must remain affordable on ordinary hardware. We propose a **finite, recursively organized adaptive system** where an aggregate may itself be an adaptive unit.

This grew from three earlier design ideas: (1) nested organs or subsystems, each operating through a feedback loop; (2) resolution that increases only when a coarse description fails, rather than simulating every microscopic detail; (3) a hierarchy of associative records that retrieves an applicable part of experience instead of loading or relearning everything. A fourth design decision is equally important: a subsystem must be allowed to shrink as well as grow.

Here *fractal-inspired* denotes functional self-similarity across levels, not an assertion of geometric fractal dimension, scale invariance, biological consciousness, or a new physical law. A tree is just one possible index. Actual interactions can form overlapping, recurrent graphs. Emergence is a question to investigate, not a capability conferred by a name.

## 2. The repeating unit

At any level, define an adaptive unit U = (s, theta, I, O, A, B, M):
- s: persistent internal state and history;
- theta: locally plastic parameters;
- I/O: signals received and emitted through bounded interfaces;
- A: a learning/update rule using the consequences of actual behavior;
- B: explicit resource budget (computation, memory, communication and time);
- M: optional associative store of verified, context-tagged experience.

A minimal loop is **observe → integrate → act or transmit → observe consequence → adapt**. A composite additionally coordinates a finite set of child units and reports aggregate state upward. Children exchange signals through shared or adaptive interfaces; the coordinator is not a second hand-coded solution to the task. Different specializations and time constants are permitted. A unit may be a single network or a composite, and it need not have its own physical device.

A candidate hierarchy could consist of neural groups, tissue-like control circuits, and larger modules that coordinate those circuits. The outside environment continues while local updates occur. Existing state is preserved; adding, suspending or merging units is a separately tested operation, never an automatic permission grant. Start with one useful level, and add another only in response to measured need. This is not a prescription for unrestricted replication.

## 3. Three abstract relationships

These are conditional design rules and illustrative models, not empirical laws.

**H1 — Resolution and locality.** Suppose a balanced b-ary index has L levels and N = b^L leaves. A full inspection visits N leaf records. If a query can safely exclude all but one branch at each level, an implementation that evaluates b summaries at each step examines at most bL summaries plus the final leaf; ambiguous queries must fan out and can approach exhaustive inspection. For b=10, L=3, N=1000, the optimistic count is 30 summaries plus one leaf, not 1000 leaves. Summary evaluations and leaf evaluations may have different costs; update overhead, false exclusions, storage and communication must all be counted. The same logic motivates processing a local change within a limited subgraph rather than recomputing every module. It holds only when boundaries carry enough information and dependence is sufficiently local.

**H2 — Budgeted differentiation and consolidation.** For a candidate split (or merge), define total measured cost C = C_compute + C_memory + C_comm + C_transition, in an explicitly chosen common unit, and loss J = E + lambda*C, where E is a predefined task error and lambda is the resource tradeoff. A structural change is justified only if held-out J improves by more than a prespecified margin and hard resource and safety limits remain satisfied. No increase in size for its own sake. If two modules become redundant, test merging or suspending one while preserving the last verified state. A practical consequence: a cascade of expensive interfaces can make a hierarchical architecture worse than a flat one, even with fewer active computations. Compare at equal total budget, not just equal neuron count.

**H3 — Associative savings, conditional on context.** Let C_learn be the cost of reacquiring a skill from current weights, C_recall the cost of retrieval plus validation and reactivation, and p the probability that the retrieved skill is applicable. If a failed recall costs C_retry (including fallback retraining), then expected cost is C_recall + (1-p)*C_retry. Recall is preferable only when this is less than C_learn and error/unsafe activation stays within the predefined limit. Example in arbitrary cost units: learning costs 100; retrieval and validation cost 15; failed recall with fallback costs 110. At p=.9, expected cost is 26; at p=.1, it is 114. The archive is a possible savings, not guaranteed compression. A record may be a feature signature, a small parameter delta, a verified procedural representation, or a complete versioned state. Store enough state to reproduce the claimed behavior; do not silently equate a weight snapshot with a complete learned organism.

A healthy hierarchy should also preserve cross-level error information: if an interface cannot explain novel observations within its tested range, report uncertainty and choose deeper observation or safe fallback, rather than pretending the lower-level detail is irrelevant. This matters when the environment changes or one module changes its signal encoding.

## 4. Current evidence: components, not proof of the theory

- Hierarchical memory/search: a synthetic million-record dataset was partitioned into 4,200 leaf sections. The hybrid retrieval test covered 1,170 queries and returned all 1,793 expected records. SQL's exact index was often faster; this result supports a particular hybrid indexing design, not a universal speedup or learned hierarchy.
- Neural tissue: the 25-neuron recurrent graph has 243 edges, 25 biases, and 10 input gains (278 parameters). Ablating shared nodes removed a measured sensor-to-motor impulse pathway. No general advantage of overlapping topology was demonstrated.
- Equal-budget control, prompted by **Gigawatt** in The Colony: eight fresh seeds, 24 models, 430,080 simulated ticks. Tracking error after A/B training was .3879/.6657 for shared tissue, .4709/.6709 for a randomly connected equal-size network, .2108/.5533 for a degree-preserving randomized control, and .2243/.2814 for stationary behavior. The shared graph retained old-A performance better than the two trained alternatives on average, but none of these differences proves a general retention advantage. All three trained architectures changed their recurrent weights. The original experiment resets episode state, so it is not evidence of uninterrupted lifelong learning.
- Continuous-state forensics: in one lineage, the actual complete trained checkpoint had two strict successes on six new test maps; weight-only transfer had zero. This motivates examining hidden state, physiology, time history and weights separately. It does not demonstrate a successful archive or general understanding of food.

See [the current research data and limitations](https://github.com/drakehalickar/nemotroniks-lab-standalone/tree/8a90d9fc8c4c74e2f90e377860eac9bdada59a26/research/2027-01-03) and the [public Memory Toolkit](https://github.com/drakehalickar/nemotroniks-memory-toolkit).

## 5. Minimal falsifiable experiments

1. **Architecture:** Flat recurrent model vs overlapping specialized graph vs degree-matched randomized graph vs a two-level collective, under matched parameter count AND measured update and inference budget. Same observations, physical dynamics, learning rule and seeds. Include stationary, frozen, blind and mirrored controls. Hold out combinations of environment variables, rather than just different coordinates.
2. **Lifelong return:** A → B → C → A in one continuous virtual body. Run online learning with archive disabled, archival retrieval plus validation, and retrieval of shuffled or wrong-context records as a negative control. Do not reset genuine histories; branch diagnostic copies from complete checkpoints. Track time and computation to return to a predefined old-task threshold, retained B/C performance, false recalls, resource consumption, and performance immediately before and after retrieval. Include all failed runs.
3. **Granularity and growth:** At a fixed resource ceiling, compare always-global updates, selective local updates and a bounded split/merge policy. Measure actual CPU time, memory, communication, update count, recovery from module disruption and cross-level errors. A split that costs more or performs worse is rejected; a merge must pass old-task and unfamiliar-task tests. To claim spontaneous functional organization we would also need to show that the specialization was not encoded in the test harness.

Pre-register distinct seeds and held-out conditions, log time-stamped snapshots and state hashes, and report complete paired results and uncertainty. Separate ordinary engineering tests from evidence of the scientific hypothesis. Run in a synthetic, bounded environment under operator control; neither a memory record nor a learned interface can confer new execution authority. A result that favors a flat model is informative and should be published.

## 6. Related work and non-novelty

This synthesis overlaps known ideas. It is not a priority claim for hierarchical systems, temporal abstraction, associative memory, or continual learning:

- Herbert A. Simon (1962), [The Architecture of Complexity](https://www.andrew.cmu.edu/course/15-440/assets/READINGS/simon-architecture-of-complexity-1962.pdf): hierarchy and near-decomposability.
- Sutton, Precup & Singh (1999), [Between MDPs and semi-MDPs](https://www.sciencedirect.com/science/article/pii/S0004370299000521): temporal abstraction and options in reinforcement learning.
- Hopfield (1982), [Neural networks and physical systems with emergent collective computational abilities](https://doi.org/10.1073/pnas.79.8.2554): content-addressable associative memory.
- McClelland, McNaughton & O'Reilly (1995), [Why there are complementary learning systems in the hippocampus and neocortex](https://pubmed.ncbi.nlm.nih.gov/7624455/): complementary fast and gradual learning.

Our research question is whether a carefully bounded combination of these principles can produce measurable adaptation, reuse of experience and resource savings on modest hardware. We welcome reproducible counterexamples, alternative models and equal-budget tests.

**The pursuit of knowledge is the goal; money is the means.**
