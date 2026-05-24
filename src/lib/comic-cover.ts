const palette = {
  "胶片相机": ["#163d3a", "#f3c766", "#e9784f"],
  "腕表": ["#2f3a45", "#d8b05d", "#6fb1a6"],
  "茶器": ["#1f5b4d", "#d7ead4", "#c56b4d"],
  "旧书": ["#654321", "#f1dfb8", "#4b8b7a"],
  "饰品": ["#76435a", "#f3c6d3", "#2b8c7c"],
  "玩具": ["#285f91", "#f6d85f", "#e85d75"],
  "未分类": ["#2c635a", "#f4e1a6", "#d77955"],
} satisfies Record<string, string[]>;

type ComicCoverInput = {
  itemName?: string;
  category?: string;
  story?: string;
  copy?: string;
};

export function makeComicPrompt(input: ComicCoverInput) {
  const itemName = input.itemName?.trim() || "一件旧物";
  const category = input.category?.trim() || "未分类";
  const memory = (input.story || input.copy || "带着旧时光痕迹的温柔物件")
    .trim()
    .slice(0, 80);

  return [
    "忆青集市集笔记首页封面，移动端竖版构图，温暖手绘漫画风",
    `主体物件：${itemName}`,
    `物件类别：${category}`,
    `故事氛围：${memory}`,
    "旧物手帐质感，米黄色纸张纹理，青绿色市集点缀，细墨线勾边，轻微网点印刷颗粒",
    "主体居中清晰，背景简洁，有怀旧温度和交换市集的生活感",
    "不要文字，不要水印，不要真实人物脸部，适合做笔记卡片封面",
  ].join(", ");
}

export function makeComicCoverImage(input: ComicCoverInput) {
  const itemName = input.itemName?.trim() || "旧物";
  const category = input.category?.trim() || "未分类";
  const colors = palette[category as keyof typeof palette] ?? palette["未分类"];
  const initial = itemName.slice(0, 2);
  const accentLines = category === "胶片相机" ? "M160 270h180M180 300h140" : "M170 286h160";

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 800">
      <defs>
        <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.4" fill="${colors[2]}" opacity=".28"/>
        </pattern>
        <filter id="paper">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
          <feColorMatrix type="saturate" values=".18"/>
          <feBlend mode="multiply" in2="SourceGraphic"/>
        </filter>
      </defs>
      <rect width="640" height="800" fill="#f6e9c9"/>
      <rect width="640" height="800" fill="url(#dots)"/>
      <path d="M78 154c98-94 258-118 390-48 123 65 154 217 68 343-87 128-245 178-370 126C34 520-20 312 78 154Z" fill="${colors[1]}" opacity=".78"/>
      <path d="M98 172c86-82 234-102 350-42 105 55 130 186 58 298-75 116-220 160-332 114C61 494 13 313 98 172Z" fill="#fff8e8" stroke="${colors[0]}" stroke-width="10"/>
      <g transform="translate(145 224)">
        <rect x="48" y="95" width="304" height="198" rx="34" fill="${colors[0]}" stroke="#2b2018" stroke-width="9"/>
        <circle cx="202" cy="194" r="70" fill="#fff8e8" stroke="#2b2018" stroke-width="11"/>
        <circle cx="202" cy="194" r="39" fill="${colors[2]}" opacity=".9" stroke="#2b2018" stroke-width="7"/>
        <path d="M78 123h92l22-38h72l24 38h38" fill="none" stroke="#2b2018" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${accentLines}" fill="none" stroke="#fff8e8" stroke-width="13" stroke-linecap="round"/>
        <text x="200" y="210" text-anchor="middle" font-family="serif" font-size="42" font-weight="700" fill="#2b2018">${escapeSvg(initial)}</text>
      </g>
      <path d="M111 621c106 44 302 53 424-8" fill="none" stroke="${colors[0]}" stroke-width="8" stroke-linecap="round" opacity=".7"/>
      <text x="320" y="676" text-anchor="middle" font-family="serif" font-size="36" font-weight="700" fill="${colors[0]}">${escapeSvg(category)}</text>
      <text x="320" y="718" text-anchor="middle" font-family="serif" font-size="24" fill="#6e5b46">${escapeSvg(itemName.slice(0, 12))}</text>
      <rect x="22" y="22" width="596" height="756" rx="28" fill="none" stroke="#2b2018" stroke-width="4" opacity=".22"/>
      <rect width="640" height="800" filter="url(#paper)" opacity=".12"/>
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeSvg(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
