/**
 * Beginner → advanced logic-gate curriculum used by the Simmulations lab.
 *
 * Every lesson ships a real, evaluable starter circuit. The challenge's expected
 * truth table is generated from that circuit, so a lesson can never disagree
 * with the engine: what the example proves is exactly what the student must
 * reproduce.
 */
import {
  circuitTruthTable,
  type Bit,
  type Circuit,
  type GateKind,
  type LogicNode,
  type LogicWire,
  type TruthRow,
} from "@/lib/simmulations/logicGates";

export type LessonLevel = "Beginner" | "Intermediate" | "Advanced";

export type StoryBlock = { heading: string; body: string };

export type GateLesson = {
  id: string;
  title: string;
  level: LessonLevel;
  tagline: string;
  concept: string;
  minutes: number;
  story: StoryBlock[];
  gates: GateKind[];
  starter: Circuit;
  goal: { description: string; rows: TruthRow[] };
  quiz: { prompt: string; choices: string[]; answer: number; why: string };
};

const n = (
  id: string,
  kind: GateKind,
  x: number,
  y: number,
  label?: string,
  value?: Bit,
): LogicNode => ({ id, kind, x, y, label, value });

const w = (from: string, to: string, input: number): LogicWire => ({
  id: `w-${from}-${to}-${input}`,
  from,
  to,
  input,
});

function lesson(
  data: Omit<GateLesson, "goal"> & { goalText: string },
): GateLesson {
  const { goalText, ...rest } = data;
  return {
    ...rest,
    goal: { description: goalText, rows: circuitTruthTable(data.starter).rows },
  };
}

const BASIC: GateKind[] = ["INPUT", "OUTPUT", "AND", "OR", "NOT", "XOR"];
const ALL_GATES: GateKind[] = [
  "INPUT", "OUTPUT", "AND", "OR", "NOT", "NAND", "NOR", "XOR", "XNOR",
];

export const LESSONS: GateLesson[] = [
  lesson({
    id: "bit-and-wire",
    title: "The bit and the wire",
    level: "Beginner",
    tagline: "One switch, one wire, one lamp",
    concept: "A wire carries a single bit: HIGH (1) or LOW (0).",
    minutes: 4,
    gates: ["INPUT", "OUTPUT"],
    story: [
      { heading: "Everything begins with a bit", body: "Digital circuits do not deal in fuzzy values. A wire is either HIGH (1) or LOW (0), like a switch being on or off. We draw HIGH as a glowing cyan signal and LOW as a quiet dark one." },
      { heading: "The switch and the lamp", body: "An INPUT is a switch you control. An OUTPUT is a lamp that shows the bit arriving at the end of the wire. Connect them and the lamp simply mirrors the switch." },
      { heading: "Try it", body: "Click the input switch on the board to flip it, then press Run. Watch the signal travel along the wire in the 3D stage and read the step-by-step story underneath." },
    ],
    starter: {
      nodes: [n("a", "INPUT", 0, 2, "A", 0), n("y", "OUTPUT", 3, 2, "Y")],
      wires: [w("a", "y", 0)],
    },
    goalText: "Make the lamp Y follow switch A exactly: 0 → 0 and 1 → 1.",
    quiz: {
      prompt: "A wire carrying LOW represents which bit?",
      choices: ["1", "0", "Either, depending on colour", "A decimal number"],
      answer: 1,
      why: "LOW means 0 and HIGH means 1. That single choice is the foundation of all digital logic.",
    },
  }),

  lesson({
    id: "not-gate",
    title: "The NOT gate",
    level: "Beginner",
    tagline: "The inverter: flip every bit",
    concept: "NOT has one input and always returns the opposite bit.",
    minutes: 5,
    gates: ["INPUT", "OUTPUT", "NOT"],
    story: [
      { heading: "One input, opposite output", body: "NOT is the simplest gate. Feed it 1 and it returns 0; feed it 0 and it returns 1. It is also called an inverter because it inverts the signal." },
      { heading: "The little bubble", body: "In circuit diagrams an inversion is drawn as a small circle on the output. In our 3D stage an active NOT gate gets a bright halo so you can see where the flip happens." },
      { heading: "Try it", body: "Flip switch A and press Run. The explanation panel will show both the input bit and the inverted output bit for every step." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 2, "A", 0),
        n("inv", "NOT", 2, 2),
        n("y", "OUTPUT", 4, 2, "Y"),
      ],
      wires: [w("a", "inv", 0), w("inv", "y", 0)],
    },
    goalText: "Build an inverter: Y must be the opposite of A.",
    quiz: {
      prompt: "What does a NOT gate output when its input is 1?",
      choices: ["1", "0", "It keeps the bit unchanged", "Nothing"],
      answer: 1,
      why: "NOT always flips the bit, so an input of 1 produces an output of 0.",
    },
  }),

  lesson({
    id: "and-gate",
    title: "The AND gate",
    level: "Beginner",
    tagline: "Both inputs must be HIGH",
    concept: "AND outputs 1 only when every input is 1.",
    minutes: 6,
    gates: BASIC,
    story: [
      { heading: "A strict agreement", body: "AND is like a door with two locks: it opens only when both keys are turned. With two inputs A and B, the output is 1 only for A=1 and B=1." },
      { heading: "Boolean multiplication", body: "Engineers write AND as A·B. Multiplying bits follows the same rule: 1·1 = 1, and anything multiplied by 0 is 0." },
      { heading: "Try it", body: "Toggle A and B through all four combinations, then press Run. Compare what you see with the truth table beneath the board." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 1, "A", 0),
        n("b", "INPUT", 0, 3, "B", 0),
        n("gate", "AND", 2, 2),
        n("y", "OUTPUT", 4, 2, "Y"),
      ],
      wires: [w("a", "gate", 0), w("b", "gate", 1), w("gate", "y", 0)],
    },
    goalText: "Build a 2-input AND gate: the lamp lights only for A=1, B=1.",
    quiz: {
      prompt: "Which input pair makes an AND gate output 1?",
      choices: ["0, 0", "1, 0", "0, 1", "1, 1"],
      answer: 3,
      why: "AND requires every input to be HIGH, so only 1 and 1 produces a 1.",
    },
  }),

  lesson({
    id: "or-gate",
    title: "The OR gate",
    level: "Beginner",
    tagline: "Either input can say yes",
    concept: "OR outputs 1 when at least one input is 1.",
    minutes: 6,
    gates: BASIC,
    story: [
      { heading: "The generous gate", body: "OR is the opposite kind of rule: one HIGH input is enough. It outputs 0 only when both inputs are LOW." },
      { heading: "Boolean addition", body: "We write OR as A+B. With bits this is not ordinary arithmetic — 1+1 is still 1, because the answer is a logic value, not a number." },
      { heading: "AND versus OR", body: "Put AND and OR side by side in the truth table. The single difference is the row 1,1: AND says 0 unless both are 1, OR says 1 if either is 1." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 1, "A", 0),
        n("b", "INPUT", 0, 3, "B", 1),
        n("gate", "OR", 2, 2),
        n("y", "OUTPUT", 4, 2, "Y"),
      ],
      wires: [w("a", "gate", 0), w("b", "gate", 1), w("gate", "y", 0)],
    },
    goalText: "Build a 2-input OR gate: the lamp is 0 only for A=0, B=0.",
    quiz: {
      prompt: "Which input pair makes an OR gate output 0?",
      choices: ["0, 0", "1, 0", "0, 1", "1, 1"],
      answer: 0,
      why: "OR needs at least one HIGH input, so it is LOW only when both inputs are LOW.",
    },
  }),

  lesson({
    id: "xor-gate",
    title: "The XOR gate",
    level: "Intermediate",
    tagline: "Exactly one, never both",
    concept: "XOR outputs 1 when the two inputs differ.",
    minutes: 7,
    gates: BASIC,
    story: [
      { heading: "Exclusive OR", body: "XOR asks a sharper question than OR: are the inputs different? If one is HIGH and the other LOW, the output is HIGH. If they match, the output is LOW." },
      { heading: "Why it matters", body: "XOR is the heart of addition. It calculates the sum bit of two binary digits: 1+1 gives sum 0 with a carry of 1, which is exactly what XOR plus AND can produce." },
      { heading: "Try it", body: "Set A=1 and B=0, run the circuit, then set both to 1 and run again. The explanation tells you whether the inputs matched." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 1, "A", 1),
        n("b", "INPUT", 0, 3, "B", 0),
        n("gate", "XOR", 2, 2),
        n("y", "OUTPUT", 4, 2, "Y"),
      ],
      wires: [w("a", "gate", 0), w("b", "gate", 1), w("gate", "y", 0)],
    },
    goalText: "Build XOR: the lamp lights whenever A and B are different.",
    quiz: {
      prompt: "What is 1 XOR 1?",
      choices: ["1", "0", "2", "Undefined"],
      answer: 1,
      why: "Identical inputs make XOR output 0. It detects difference, not agreement.",
    },
  }),

  lesson({
    id: "nand-gate",
    title: "The NAND gate",
    level: "Intermediate",
    tagline: "The universal gate",
    concept: "NAND is AND followed by NOT; it can build every other gate.",
    minutes: 8,
    gates: ALL_GATES,
    story: [
      { heading: "One gate to rule them all", body: "NAND outputs 0 only when both inputs are 1. That tiny inversion is enough: with only NAND gates you can build NOT, AND, OR and therefore any circuit at all." },
      { heading: "Make a NOT from NAND", body: "Tie both inputs of a NAND to the same signal. If the signal is 0, both inputs are 0 and NAND gives 1. If it is 1, both inputs are 1 and NAND gives 0. That is a NOT gate." },
      { heading: "Try it", body: "Compare the NAND truth table with AND: every output is flipped. Watch the 3D stage to see the inversion happen at the gate body." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 1, "A", 1),
        n("b", "INPUT", 0, 3, "B", 1),
        n("gate", "NAND", 2, 2),
        n("y", "OUTPUT", 4, 2, "Y"),
      ],
      wires: [w("a", "gate", 0), w("b", "gate", 1), w("gate", "y", 0)],
    },
    goalText: "Build NAND: the lamp is LOW only for A=1, B=1.",
    quiz: {
      prompt: "Why is NAND called a universal gate?",
      choices: ["It has three inputs", "It can build any other logic gate", "It never outputs 0", "It stores memory"],
      answer: 1,
      why: "NAND alone can construct NOT, AND and OR, so any Boolean circuit can be made from NAND gates.",
    },
  }),

  lesson({
    id: "nor-gate",
    title: "The NOR gate",
    level: "Intermediate",
    tagline: "The other universal gate",
    concept: "NOR is OR followed by NOT; it is also universal.",
    minutes: 8,
    gates: ALL_GATES,
    story: [
      { heading: "OR with a flip", body: "NOR outputs 1 only when both inputs are 0. It is the exact mirror of NAND and is universal too: every other gate can be built from NOR alone." },
      { heading: "Where it appears", body: "NOR logic is common in memory circuits and control systems, where a condition must be true only when nothing is being asserted." },
      { heading: "Try it", body: "Run all four input combinations and watch the lamp: it glows only for the quiet case 0,0." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 1, "A", 0),
        n("b", "INPUT", 0, 3, "B", 0),
        n("gate", "NOR", 2, 2),
        n("y", "OUTPUT", 4, 2, "Y"),
      ],
      wires: [w("a", "gate", 0), w("b", "gate", 1), w("gate", "y", 0)],
    },
    goalText: "Build NOR: the lamp is HIGH only for A=0, B=0.",
    quiz: {
      prompt: "What is 0 NOR 0?",
      choices: ["0", "1", "Same as 0 AND 0", "It depends on the wire"],
      answer: 1,
      why: "OR of two LOW inputs is 0, and NOR inverts it to 1.",
    },
  }),

  lesson({
    id: "xnor-gate",
    title: "The XNOR gate",
    level: "Intermediate",
    tagline: "An equality detector",
    concept: "XNOR is NOT of XOR; it outputs 1 when inputs match.",
    minutes: 7,
    gates: ALL_GATES,
    story: [
      { heading: "The same-bit detector", body: "XNOR asks: are these two bits equal? If they are both 0 or both 1 it outputs 1; if they differ it outputs 0." },
      { heading: "Real uses", body: "Comparators, error checking and neural-network activations all use equality detection. One XNOR gate answers the question in a single step." },
      { heading: "Try it", body: "Set A and B to the same value and run. Then change one switch and run again — the lamp flips off." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 1, "A", 1),
        n("b", "INPUT", 0, 3, "B", 1),
        n("gate", "XNOR", 2, 2),
        n("y", "OUTPUT", 4, 2, "Y"),
      ],
      wires: [w("a", "gate", 0), w("b", "gate", 1), w("gate", "y", 0)],
    },
    goalText: "Build XNOR: the lamp lights when A and B are the same.",
    quiz: {
      prompt: "Which pair makes XNOR output 0?",
      choices: ["0, 0", "1, 1", "0, 1", "None"],
      answer: 2,
      why: "XNOR rewards equality, so different inputs produce 0.",
    },
  }),

  lesson({
    id: "half-adder",
    title: "The half adder",
    level: "Intermediate",
    tagline: "Your first real arithmetic circuit",
    concept: "XOR gives the sum bit; AND gives the carry bit.",
    minutes: 10,
    gates: ALL_GATES,
    story: [
      { heading: "Adding two bits", body: "In binary, 0+0=0, 0+1=1, 1+0=1 and 1+1=10. That last answer has two digits: a sum bit of 0 and a carry bit of 1." },
      { heading: "Two gates, two answers", body: "XOR produces the sum bit because it is 1 exactly when the inputs differ. AND produces the carry bit because a carry is needed only when both inputs are 1." },
      { heading: "Try it", body: "The example has two lamps: SUM and CARRY. Set A=1 and B=1, then press Run — you should see SUM=0 and CARRY=1, the binary number 10." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 1, "A", 1),
        n("b", "INPUT", 0, 3, "B", 1),
        n("sumGate", "XOR", 2, 1),
        n("carryGate", "AND", 2, 3),
        n("sum", "OUTPUT", 5, 1, "SUM"),
        n("carry", "OUTPUT", 5, 3, "CARRY"),
      ],
      wires: [
        w("a", "sumGate", 0), w("b", "sumGate", 1),
        w("a", "carryGate", 0), w("b", "carryGate", 1),
        w("sumGate", "sum", 0), w("carryGate", "carry", 0),
      ],
    },
    goalText: "Build a half adder: SUM = A XOR B and CARRY = A AND B.",
    quiz: {
      prompt: "For A=1 and B=1, what does a half adder output?",
      choices: ["SUM=0, CARRY=0", "SUM=1, CARRY=0", "SUM=0, CARRY=1", "SUM=1, CARRY=1"],
      answer: 2,
      why: "1+1 in binary is 10: sum bit 0 and carry bit 1.",
    },
  }),

  lesson({
    id: "full-adder",
    title: "The full adder",
    level: "Advanced",
    tagline: "Add a carry coming in",
    concept: "Two half adders plus an OR gate add three bits.",
    minutes: 12,
    gates: ALL_GATES,
    story: [
      { heading: "Why a third input?", body: "To add multi-bit numbers, each column must accept a carry from the column to its right. A full adder takes A, B and CARRY-IN and produces SUM and CARRY-OUT." },
      { heading: "The construction", body: "First XOR A and B for a partial sum. XOR that with CARRY-IN for the final SUM. In parallel, AND the pairs and OR the two carries to make CARRY-OUT." },
      { heading: "Try it", body: "Set A=1, B=1, CIN=1. The result is binary 11: SUM=1 and CARRY=1. Follow the eight steps in the explanation panel to see why." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 0, "A", 1),
        n("b", "INPUT", 0, 2, "B", 1),
        n("cin", "INPUT", 0, 4, "CIN", 1),
        n("x1", "XOR", 2, 0),
        n("x2", "XOR", 4, 0),
        n("sum", "OUTPUT", 6, 0, "SUM"),
        n("c1", "AND", 2, 2),
        n("c2", "AND", 2, 4),
        n("cOr", "OR", 4, 4),
        n("carry", "OUTPUT", 6, 4, "CARRY"),
      ],
      wires: [
        w("a", "x1", 0), w("b", "x1", 1),
        w("x1", "x2", 0), w("cin", "x2", 1),
        w("x2", "sum", 0),
        w("a", "c1", 0), w("b", "c1", 1),
        w("x1", "c2", 0), w("cin", "c2", 1),
        w("c1", "cOr", 0), w("c2", "cOr", 1),
        w("cOr", "carry", 0),
      ],
    },
    goalText: "Build a full adder: SUM = A ⊕ B ⊕ CIN and CARRY = AB + (A ⊕ B)·CIN.",
    quiz: {
      prompt: "How many input bits does a full adder accept?",
      choices: ["1", "2", "3", "4"],
      answer: 2,
      why: "A, B and CARRY-IN: three bits in, SUM and CARRY-OUT out.",
    },
  }),

  lesson({
    id: "decoder",
    title: "The 2-to-4 decoder",
    level: "Advanced",
    tagline: "Turn two bits into one-of-four",
    concept: "Two inputs select exactly one of four output lines.",
    minutes: 11,
    gates: ALL_GATES,
    story: [
      { heading: "Addressing made simple", body: "A decoder takes a binary address and turns on exactly one matching output line. Two input bits give four addresses: 00, 01, 10 and 11." },
      { heading: "Build each line", body: "For address 00 the line is (NOT A) AND (NOT B). For 01 it is (NOT A) AND B. For 10 it is A AND (NOT B). For 11 it is A AND B." },
      { heading: "Try it", body: "Run the example with different input bits. Exactly one of the four lamps should light — that is the signature of a correct decoder." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 0, "A", 1),
        n("b", "INPUT", 0, 4, "B", 1),
        n("na", "NOT", 2, 0),
        n("nb", "NOT", 2, 4),
        n("g00", "AND", 4, 0),
        n("g01", "AND", 4, 1),
        n("g10", "AND", 4, 3),
        n("g11", "AND", 4, 4),
        n("y0", "OUTPUT", 7, 0, "Y00"),
        n("y1", "OUTPUT", 7, 1, "Y01"),
        n("y2", "OUTPUT", 7, 3, "Y10"),
        n("y3", "OUTPUT", 7, 4, "Y11"),
      ],
      wires: [
        w("a", "na", 0), w("b", "nb", 0),
        w("na", "g00", 0), w("nb", "g00", 1),
        w("na", "g01", 0), w("b", "g01", 1),
        w("a", "g10", 0), w("nb", "g10", 1),
        w("a", "g11", 0), w("b", "g11", 1),
        w("g00", "y0", 0), w("g01", "y1", 0),
        w("g10", "y2", 0), w("g11", "y3", 0),
      ],
    },
    goalText: "Build a 2-to-4 decoder: for each A,B pair exactly one lamp is HIGH.",
    quiz: {
      prompt: "For address A=1, B=0 which decoder line goes HIGH?",
      choices: ["Y00", "Y01", "Y10", "Y11"],
      answer: 2,
      why: "A=1, B=0 is the binary address 10, so line Y10 is selected.",
    },
  }),

  lesson({
    id: "majority-voter",
    title: "The majority voter",
    level: "Advanced",
    tagline: "Two out of three wins",
    concept: "The output is 1 when at least two of three inputs are 1.",
    minutes: 10,
    gates: ALL_GATES,
    story: [
      { heading: "Consensus in hardware", body: "A majority voter outputs whatever most inputs say. With three inputs, the result is 1 when two or three of them are HIGH." },
      { heading: "The Boolean form", body: "The rule is (A AND B) OR (A AND C) OR (B AND C). Each AND catches one possible winning pair; the OR combines them." },
      { heading: "Try it", body: "Set any two switches HIGH and run. Then change only one switch and run again — the output should not change, which is why this circuit is fault-tolerant." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 0, "A", 1),
        n("b", "INPUT", 0, 2, "B", 1),
        n("c", "INPUT", 0, 4, "C", 0),
        n("ab", "AND", 2, 0),
        n("ac", "AND", 2, 2),
        n("bc", "AND", 2, 4),
        n("or1", "OR", 4, 1),
        n("or2", "OR", 4, 3),
        n("y", "OUTPUT", 6, 2, "VOTE"),
      ],
      wires: [
        w("a", "ab", 0), w("b", "ab", 1),
        w("a", "ac", 0), w("c", "ac", 1),
        w("b", "bc", 0), w("c", "bc", 1),
        w("ab", "or1", 0), w("ac", "or1", 1),
        w("or1", "or2", 0), w("bc", "or2", 1),
        w("or2", "y", 0),
      ],
    },
    goalText: "Build a majority voter: output 1 when two or more of A, B, C are 1.",
    quiz: {
      prompt: "A majority voter has inputs 1, 0, 1. What is the output?",
      choices: ["0", "1", "It stays unchanged", "It needs a fourth input"],
      answer: 1,
      why: "Two of the three inputs are HIGH, so the majority is HIGH.",
    },
  }),

  lesson({
    id: "parity-tree",
    title: "The parity tree",
    level: "Advanced",
    tagline: "Detect an odd number of ones",
    concept: "A tree of XOR gates computes the parity of four bits.",
    minutes: 12,
    gates: ALL_GATES,
    story: [
      { heading: "What parity means", body: "Parity asks a simple question: is the number of HIGH inputs odd or even? Odd parity outputs 1 for one or three ones; even parity outputs 1 for zero, two or four." },
      { heading: "XOR composes beautifully", body: "XOR of two bits gives their parity. XOR two of those results together and you have the parity of four bits. No other gate is needed." },
      { heading: "Try it", body: "This lesson has four switches and sixteen truth-table rows. Set an odd number of them HIGH, press Run, and watch the lamp light at the end of the tree." },
    ],
    starter: {
      nodes: [
        n("a", "INPUT", 0, 0, "A", 1),
        n("b", "INPUT", 0, 1, "B", 0),
        n("c", "INPUT", 0, 3, "C", 0),
        n("d", "INPUT", 0, 4, "D", 1),
        n("x1", "XOR", 2, 0),
        n("x2", "XOR", 2, 4),
        n("x3", "XOR", 4, 2),
        n("y", "OUTPUT", 6, 2, "ODD"),
      ],
      wires: [
        w("a", "x1", 0), w("b", "x1", 1),
        w("c", "x2", 0), w("d", "x2", 1),
        w("x1", "x3", 0), w("x2", "x3", 1),
        w("x3", "y", 0),
      ],
    },
    goalText: "Build odd parity: the lamp is HIGH when 1 or 3 of A,B,C,D are HIGH.",
    quiz: {
      prompt: "The parity tree uses only which gate?",
      choices: ["AND", "OR", "XOR", "NOT"],
      answer: 2,
      why: "XOR is addition modulo 2, so a tree of XOR gates computes parity directly.",
    },
  }),
];

export const LESSON_IDS = LESSONS.map((lessonItem) => lessonItem.id);

export function getLesson(index: number): GateLesson {
  return LESSONS[Math.max(0, Math.min(LESSONS.length - 1, index))]!;
}

export const SIMMULATION_STATS = {
  lessons: LESSONS.length,
  gates: Object.keys({
    INPUT: true, OUTPUT: true, AND: true, OR: true, NOT: true,
    NAND: true, NOR: true, XOR: true, XNOR: true,
  }).length,
  levels: ["Beginner", "Intermediate", "Advanced"] as LessonLevel[],
};
