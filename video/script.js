/* The narration, one line to a caption. Every figure in it is one that
   analysis/verify_claims.py already checks on the page, the deck or the form.
   Lines are paced at a speaking rate, so the captions double as the prompter
   when the voice is recorded. `hold` is extra time for something to be read. */
const LINES = [
  { id: "1a", part: 1, text: "This is VIGIL, a clip-on sensor that tells a mechanic which part of a machine is wearing out." },
  { id: "1b", part: 1, text: "I am Amaya Kavya, an electronics and telecommunication student in Navi Mumbai, building it solo as team HEISENBUG." },
  { id: "2a", part: 2, text: "Police and defence posts depend on generators and pumps, and service them by the calendar." },
  { id: "2b", part: 2, text: "A bearing that starts failing between two services goes unnoticed until the machine stops." },
  { id: "2c", part: 2, text: "The analysers that could catch it often cost over 50,000 dollars and need a trained analyst." },
  { id: "3a", part: 3, text: "VIGIL records one second of vibration every ten minutes, and spends its first day learning that machine's normal." },
  { id: "3b", part: 3, text: "Each part of a bearing rings at its own pitch when it is damaged. VIGIL works that pitch out from the bearing's dimensions and watches for it." },
  { id: "3c", part: 3, text: "When the line appears, it names the part and writes the mechanic a job card.", hold: 2.2 },
  { id: "4a", part: 4, text: "It needs no failure records to start with, and no internet, so the data stays on the site." },
  { id: "4b", part: 4, text: "On NASA's recordings of bearings run to failure, it warned of all four failures, 40 to 256 hours ahead, with no alarm on a healthy bearing before any fault." },
  { id: "4c", part: 4, text: "The pilot I propose is about 60 machines at one Maharashtra Police establishment." },
  { id: "4d", part: 4, text: "The US Department of Energy reports 70 to 75% fewer breakdowns from this kind of maintenance.", hold: 0.8 },
  { id: "5a", part: 5, text: "Today it is a proof of concept. The method, the app and the firmware work on recorded data. The sensor board is not built yet." },
  { id: "5b", part: 5, text: "The bench build comes next, then the pilot. You can run the app now, at this address.", hold: 1.5 },
];
const PARTS = ["", "Name and team", "The problem", "The solution", "Innovation and impact", "Stage today"];
const RATE = 2.5, GAP = 0.55;                 // words a second, and the breath between lines
{
  let t = 0.6;
  for (const l of LINES) {
    l.start = t;
    l.end = t + l.text.split(/\s+/).length / RATE + GAP + (l.hold || 0);
    t = l.end;
  }
}
const DURATION = LINES[LINES.length - 1].end + 0.6;
if (typeof module !== "undefined") module.exports = { LINES, PARTS, DURATION };
