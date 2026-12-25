// じゃんけんの札: 札の絵は public/janken/ の画像。持ち手と手はマスコットと同じ白黒
const INK = "#1f2421";

// (0,0) は札の中心。持ち手を握る手は (0,42) のあたり
export function sign(kind) {
  return `<path d="M0 24V60" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M0 24V60" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`
    + `<image href="/janken/${kind}.png" x="-30" y="-30" width="60" height="60"/>`
    + `<rect x="-11" y="33" width="22" height="21" rx="9" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-10 40h12M-10 47h12" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
}
