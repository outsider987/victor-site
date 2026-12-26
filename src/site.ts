// Everything the page says, in both languages. Facts follow the résumé PDF in public/resume.
export type Lang = 'en' | 'zh';
export type L = Record<Lang, string>;

export const person = {
  name: 'Victor Chang',
  role: { en: 'Senior Full-Stack Engineer', zh: '資深全端工程師' } as L,
  line: { en: '8+ years. Based in Taiwan, working remotely.', zh: '8 年以上經驗，人在台灣，遠端工作。' } as L,
  aside: { en: 'And I work out, too 😳', zh: '而且我有在健身 😳' } as L,
  email: 't7902195204@gmail.com',
  linkedin: 'https://linkedin.com/in/yao-hsien-chang',
  github: 'https://github.com/outsider987',
  resume: 'resume/Victor_Chang_Resume.pdf',
};

export const site = {
  title: { en: 'Victor Chang, Senior Full-Stack Engineer', zh: 'Victor Chang，資深全端工程師' } as L,
  description: { en: 'Senior Full-Stack Engineer in Taiwan. TypeScript, React, Node.js, Go and AWS.', zh: '台灣的資深全端工程師。TypeScript、React、Node.js、Go、AWS。' } as L,
  skip: { en: 'Skip to content', zh: '跳到內容' } as L,
  resume: { en: 'Résumé', zh: '履歷' } as L,
  email: { en: 'Email', zh: '寄信' } as L,
  visit: { en: 'Open', zh: '打開' } as L,
  play: { en: 'Play or pause the recording', zh: '播放或暫停錄影' } as L,
};

export type Work = {
  id: string;
  name: string;
  line: L;
  note?: L; // only what a viewer would otherwise get wrong about the picture
  link?: string;
  ground: string; // taken from the product's own screen
  dark?: boolean; // the ground needs light text
  image: string; // the still, and the clip's first frame
  size: [width: number, height: number];
  clip?: string;
  phone: string;
  focus: string; // which part of the still shows in its narrow strip on the first screen
};

export const works: Work[] = [
  {
    id: 'cypherlab',
    name: 'CypherLab',
    line: { en: 'Back office for live sports betting', zh: '即時體育博彩的營運後台' },
    note: { en: 'Development data', zh: '開發環境的資料' },
    ground: '#26292b', dark: true,
    image: 'works/cypherlab/markets.webp', size: [1760, 1100], phone: 'works/cypherlab/phone.webp', focus: '38%',
  },
  {
    id: 'mediconcen',
    name: 'Mediconcen',
    line: { en: 'Hong Kong insurance claims, with an LLM pipeline reading the documents', zh: '香港醫療保險理賠，用 LLM 讀單據' },
    note: { en: 'Demo data', zh: '示範資料' },
    ground: '#ffc4b8',
    image: 'works/mediconcen/portal.webp', size: [2048, 1280], phone: 'works/mediconcen/phone.webp', focus: '46%',
  },
  {
    id: 'vote',
    name: '開票所',
    line: { en: "Taiwan's election results on a 3D map", zh: '台灣選舉的 3D 開票地圖' },
    note: { en: '2022 replay with simulated counts along the way. Not an official site.', zh: '2022 年重播，中途票數是模擬的，非官方網站' },
    link: 'https://vote.outsider987.workers.dev/?source=replay',
    ground: '#c9d3ce',
    image: 'works/vote/poster.webp', size: [1600, 1000], clip: 'works/vote/clip.mp4', phone: 'works/vote/phone.webp', focus: '24%',
  },
  {
    id: '3ccash',
    name: '3C換金所',
    line: { en: 'Electronics buyback store with quotes over LINE', zh: '3C 收購店，用 LINE 估價' },
    link: 'https://3ccash.com',
    ground: '#bfe3cb',
    image: 'works/3ccash/poster.webp', size: [1600, 1000], clip: 'works/3ccash/clip.mp4', phone: 'works/3ccash/phone.webp', focus: '78%',
  },
  {
    id: 'temple',
    name: '勇氣媽祖',
    line: { en: "A temple's shop, building fund and calendar", zh: '宮廟的商城、建廟基金和行事曆' },
    link: 'https://courage-mazu.com',
    ground: '#f3cfa4',
    image: 'works/temple/poster.webp', size: [1600, 1000], clip: 'works/temple/clip.mp4', phone: 'works/temple/phone.webp', focus: '84%',
  },
  {
    id: 'xiyou',
    name: '西遊傳奇',
    line: { en: 'Slot game: new art, math and Go server on an existing client', zh: '老虎機：沿用現成的客戶端，重做美術、數值和 Go 伺服器' },
    link: 'https://xiyou-demo.outsider987.workers.dev/',
    ground: '#4a1518', dark: true,
    image: 'works/xiyou/poster.webp', size: [1600, 900], clip: 'works/xiyou/clip.mp4', phone: 'works/xiyou/phone.webp', focus: '4%',
  },
  {
    id: 'betcorgi',
    name: 'BetCorgi',
    line: { en: 'Twenty casino games played with virtual points', zh: '二十款遊戲，只用虛擬點數' },
    link: 'https://casino-ail.pages.dev',
    ground: '#2b2363', dark: true,
    image: 'works/betcorgi/poster.webp', size: [1600, 1000], clip: 'works/betcorgi/clip.mp4', phone: 'works/betcorgi/phone.webp', focus: '53%',
  },
];

export const agents = {
  title: { en: 'How I work with AI agents', zh: '我怎麼用 AI agent' } as L,
  secret: '.env',
  change: { en: 'code', zh: '程式' } as L,
  gates: [
    { name: 'Hooks', line: { en: 'Passwords stay unreadable', zh: '讀不到密碼和金鑰' } as L },
    { name: 'Skills', line: { en: 'Every new API is made the same way', zh: '新的 API 都照同一套做' } as L },
    { name: 'Model', line: { en: 'Picked by how hard the task is', zh: '看任務難度選模型' } as L },
    { name: 'Review', line: { en: 'A second model reads the code', zh: '換一個模型審程式' } as L },
    { name: 'Tests', line: { en: 'End to end, before I accept it', zh: '端到端測試過了才收' } as L },
  ],
};

export const toolsTitle: L = { en: 'Tools', zh: '工具' };

export const experience = {
  title: { en: 'Experience', zh: '經歷' } as L,
  // months draws the bar to scale
  jobs: [
    { org: 'ULIC TEK', role: { en: 'Software Engineer', zh: '軟體工程師' } as L, when: '2018 – 2021', months: 42, color: '#b9c0c4' },
    { org: 'Paradromix', role: { en: 'Frontend Engineer', zh: '前端工程師' } as L, when: '2021 – 2022', months: 7, color: '#7d888e' },
    { org: 'Mediconcen', role: { en: 'Senior Full-Stack Engineer', zh: '資深全端工程師' } as L, when: '2022 – 2026', months: 48, color: '#ff9584' },
    { org: 'CypherLab', role: { en: 'Senior Full-Stack Engineer', zh: '資深全端工程師' } as L, when: '2026', months: 7, color: '#26292b' },
  ],
  education: { en: 'BSc Chemistry, Chia Nan University of Pharmacy and Science, 2017', zh: '嘉南藥理大學化學學士，2017' } as L,
  languages: { en: 'English (C1), Mandarin (native)', zh: '中文（母語）、英文（C1）' } as L,
};
