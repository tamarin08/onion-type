import type { OnionAlignmentId } from "./constants";

export interface SeedManuscript {
  title: string;
  subtitle: string;
  inactiveFont: string;
  activeFont: string;
  fontSize: number;
  lineHeight: number;
  onionSoftness: number;
  onionTint: string;
  onionAlignment: OnionAlignmentId;
  passNumber: number;
  isPinned: boolean;
  inactiveContent: string;
  activeContent: string;
}

export const SEED_MANUSCRIPTS: SeedManuscript[] = [
  {
    title: "Tutorial",
    subtitle: "",
    inactiveFont: "Newsreader",
    activeFont: "Newsreader",
    fontSize: 18,
    lineHeight: 1.78,
    onionSoftness: 52,
    onionTint: "theme",
    onionAlignment: "perfect",
    passNumber: 1,
    isPinned: false,
    inactiveContent:
      "<p>Welcome to Onion Type. This left pane is the Inactive layer—double-click it to edit, then click anywhere outside to put it back to sleep.</p><p>Everything written in the Inactive pane appears on the right pane as an untouchable onion-skin layer. You can write directly over it in the Active pane without altering the original text.</p><p>Use the toolbar above to format prose, change each pane’s font independently, adjust ghost softness, or switch ghost alignment between <strong>Perfect</strong>, <strong>Small Over</strong>, <strong>Small Under</strong>, <strong>Full Over</strong>, and <strong>Full Under</strong>.</p><hr /><p>When you finish a draft, select <strong>Pass 1</strong> in the title bar to archive your layers and move your Active text into the Inactive pane for the next pass.</p>",
    activeContent:
      "<p>Welcome to Onion Type. Try writing over this line, or change the ghost text alignment in the toolbar to compare modes.</p>",
  },
];
