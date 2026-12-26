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
  drawings: { en: 'I drew the little guy. AI drew more of him in my style.', zh: '小人是我畫的，後來請 AI 照我的畫風多畫了幾張。' } as L,
  play: { en: 'Play or pause', zh: '播放或暫停' } as L,
};

export type Work = {
  id: string;
  name: string;
  line: L; // what it is for
  // What Victor made of it: the little man says one after another. from: the second of the recording that shows it.
  // The last work has only one, for its sheet does not hold still any longer.
  tells: (L & { from?: number })[];
  stack: string[]; // names from logos.ts
  note?: L; // only what a viewer would otherwise get wrong about the picture
  link?: string;
  ground: string; // taken from the product's own screen
  dark?: boolean; // the ground needs light text
  size: [width: number, height: number];
  drawn?: boolean; // an animation from tools/capture/scenes, one per language
  focus: string; // which part of the still shows in its narrow strip on the first screen
};

const drawn: L = { en: 'Drawn for this page. The data is made up.', zh: '這是照著重畫的動畫，資料是假的。' };

export const works: Work[] = [
  {
    id: 'cypherlab',
    name: 'CypherLab',
    line: { en: 'Back office for live sports betting. Odds move with the match, and closing a market takes a second person.', zh: '體育博彩的營運後台。賠率跟著比賽跳，要關盤得有第二個人同意。' },
    tells: [
      { from: 0, en: 'I built the React console and worked on the Go services behind it.', zh: '我做操作員用的 React 畫面，也寫後面的 Go 服務。' },
      { from: 0, en: 'Odds arrive live. Each update is checked for its order, so an old price never replaces a new one.', zh: '賠率是即時推進來的。每一筆都先對順序，舊的不會蓋掉新的。' },
      { from: 15.2, en: 'We built it with AI agents. Tasks were handed over in Linear, and hooks stopped a wrong move.', zh: '我們跟 AI agent 一起開發。任務在 Linear 交接，做錯之前有 hooks 擋著。' },
    ],
    stack: ['React', 'TypeScript', 'Go', 'NATS', 'PostgreSQL', 'ClickHouse', 'Kubernetes', 'Claude Code', 'Linear'],
    note: drawn, drawn: true,
    ground: '#2b2f31', dark: true, size: [1600, 1000], focus: '37%',
  },
  {
    id: 'mediconcen',
    name: 'Mediconcen',
    line: { en: 'Health insurance claims in Hong Kong. Clinics and insurers each have their own system; this one joins them, and an LLM reads the papers.', zh: '香港的醫療保險理賠。診所和保險公司各有自己的系統，這裡把它們接在一起，再用 LLM 讀單據。' },
    tells: [
      { from: 0, en: 'I connected the systems of clinics and insurers to ours.', zh: '我把診所和保險公司的系統，接進我們的系統。' },
      { from: 7.4, en: 'One PDF can hold several receipts. I built the steps where an LLM splits and reads them.', zh: '一份 PDF 會混著好幾張單據。LLM 先拆開，再抓出項目和金額，這幾步是我做的。' },
      { from: 14.7, en: 'I kept wrong data out: an unverified doctor stays empty, a receipt paid elsewhere gets flagged.', zh: '我也把錯的資料擋在外面：醫生沒查證就空著，別家付過的單據會標出來。' },
    ],
    stack: ['NestJS', 'TypeScript', 'React', 'Gemini', 'Google Cloud', 'PostgreSQL', 'Kubernetes'],
    note: drawn, drawn: true,
    ground: '#ffc4b8', size: [1600, 1000], focus: '50%',
  },
  {
    id: 'vote',
    name: '開票所',
    line: { en: "Taiwan's local elections as a 3D map. The paper piles grow as votes are counted, and a red stamp means someone has won.", zh: '把地方選舉開票做成 3D 地圖。票開越多紙堆越高，蓋上紅章就是當選。' },
    tells: [
      { en: 'I made all of it, from the map to the program that collects the counts.', zh: '從地圖到抓票數的程式，都是我做的。' },
      { en: 'It is an MCP server too: ask Claude who won, and by how much.', zh: '我也做了 MCP server，可以直接問 Claude 誰贏、贏多少。' },
    ],
    stack: ['TypeScript', 'three.js', 'Vite', 'Node.js', 'Cloudflare'],
    note: { en: '2022 replay with simulated counts along the way. Not an official site.', zh: '2022 年重播，中途票數是模擬的，非官方網站。' },
    link: 'https://vote.outsider987.workers.dev/?source=replay',
    ground: '#c9d3ce', size: [1600, 1000], focus: '24%',
  },
  {
    id: '3ccash',
    name: '3C換金所',
    line: { en: 'A shop that buys used phones, laptops and cameras. A LINE bot asks about the item, then the owner makes an offer.', zh: '收購二手手機、筆電和相機的店。LINE 機器人先問好機況，店長再報價。' },
    tells: [{ en: 'I built the site, the admin and the bot.', zh: '官網、後台和機器人都是我做的。' }],
    stack: ['Nuxt', 'Vue', 'Cloudflare', 'LINE'],
    link: 'https://3ccash.com',
    ground: '#bfe3cb', size: [1600, 1000], focus: '78%',
  },
  {
    id: 'temple',
    name: '勇氣媽祖',
    line: { en: "A temple's site. People sign in with LINE to shop, give to the building fund and join events.", zh: '宮廟的網站。信眾用 LINE 登入，就能買東西、捐建廟基金、報名活動。' },
    tells: [{ en: 'I built the site, and the admin for orders and stock.', zh: '網站，還有管訂單和庫存的後台，都是我做的。' }],
    stack: ['Nuxt', 'Vue', 'Cloudflare', 'LINE'],
    link: 'https://courage-mazu.com',
    ground: '#f3cfa4', size: [1600, 1000], focus: '84%',
  },
  {
    id: 'xiyou',
    name: '西遊傳奇',
    line: { en: 'A slot game from Journey to the West. Winning symbols vanish and new ones drop in.', zh: '西遊記的老虎機。中獎的圖會消掉，上面再掉新的下來。' },
    tells: [{ en: 'I made the art, the math and the Go server.', zh: '美術、數值和 Go 伺服器都是我做的。' }],
    stack: ['TypeScript', 'Go', 'PostgreSQL'],
    link: 'https://xiyou-demo.outsider987.workers.dev/',
    ground: '#4a1518', dark: true, size: [1600, 900], focus: '4%',
  },
  {
    id: 'betcorgi',
    name: 'BetCorgi',
    line: { en: 'Twenty small casino games played for points, not money.', zh: '二十款賭場小遊戲，只玩點數，不碰錢。' },
    tells: [{ en: 'A team project. I worked on some of the games.', zh: '團隊專案，我參與了部分遊戲的開發。' }],
    stack: ['Nuxt', 'Vue', 'Socket.IO', 'Go', 'SQLite'],
    link: 'https://casino-ail.pages.dev',
    ground: '#2b2363', dark: true, size: [1600, 1000], focus: '53%',
  },
];

// The \u200b marks are where a Chinese line may break.
export const agents = {
  title: { en: 'How I work with AI agents', zh: '我怎麼用 AI agent' } as L,
  secret: '.env',
  gates: [
    { name: 'Hooks', line: { en: 'Passwords stay unreadable', zh: '讀不到\u200b密碼和金鑰' } as L },
    { name: 'Skills', line: { en: 'Every new API is made the same way', zh: '新的 API \u200b都照同一套做' } as L },
    { name: 'Review', line: { en: 'A second model reads the code', zh: '換一個模型\u200b審程式' } as L },
    { name: 'Tests', line: { en: 'End to end, before I accept it', zh: '端到端測試\u200b過了才收' } as L },
    { name: 'Linear', line: { en: 'People and agents swap tasks here', zh: '人和 agent \u200b在這裡交換\u200b任務和資訊' } as L },
  ],
};

export const toolsTitle: L = { en: 'Tools', zh: '工具' };

export const experience = {
  title: { en: 'Experience', zh: '經歷' } as L,
  // months draws the bar to scale, 0 where the years are not known; story is what the little man says about it
  jobs: [
    { org: { en: 'Taiwan Army', zh: '陸軍' } as L, role: { en: 'Tank Commander', zh: '戰車車長' } as L, when: { en: 'Armor, Corporal', zh: '下士退伍' } as L, me: ['tank'], months: 0, color: '#6f7f5c',
      story: { en: 'Before I wrote code I was a career soldier. I commanded a tank and answered for its crew.', zh: '寫程式之前，我是職業軍人，在陸軍當戰車車長。一台戰車和車上的人都歸我管。' } as L },
    { org: 'ULIC TEK', role: { en: 'Software Engineer', zh: '軟體工程師' } as L, when: '2018 – 2021', me: ['flask', 'crt'], months: 42, color: '#b9c0c4',
      story: { en: 'I studied chemistry, then wrote C++ that works on images and gave old desktop programs a web interface.', zh: '我念化學，結果跑去寫 C++ 處理影像，還幫舊的桌面軟體加上網頁介面。' } as L },
    { org: 'Paradromix', role: { en: 'Frontend Engineer', zh: '前端工程師' } as L, when: '2021 – 2022', me: [], months: 7, color: '#7d888e',
      story: { en: 'I led the front end, and built an admin so people who don’t code could update the site themselves.', zh: '我帶前端，也做了一套後台，讓不會寫程式的人自己更新網站。' } as L },
    { org: 'Mediconcen', role: { en: 'Senior Full-Stack Engineer', zh: '資深全端工程師' } as L, when: '2022 – 2026', me: ['walk'], months: 48, color: '#ff9584',
      story: { en: 'I spent four years joining up the systems of clinics and insurers in Hong Kong. Then an LLM started reading the papers. When it isn’t sure, a person looks.', zh: '香港的診所和保險公司，系統都不一樣，我花了四年把它們接起來。後來再讓 LLM 讀單據，沒把握的就交給人看。' } as L },
    { org: 'CypherLab', role: { en: 'Senior Full-Stack Engineer', zh: '資深全端工程師' } as L, when: '2026', me: [], months: 7, color: '#26292b',
      story: { en: 'The odds keep moving, so the screen can’t be late or wrong. Closing a market takes two people, so nobody does it by accident.', zh: '比賽在跑，賠率一直跳，畫面不能慢也不能錯。關盤要兩個人同意，才不會有人手滑。' } as L },
  ],
  education: { en: 'BSc Chemistry, Chia Nan University of Pharmacy and Science, 2017', zh: '嘉南藥理大學化學學士，2017' } as L,
  languages: { en: 'English (C1), Mandarin (native)', zh: '中文（母語）、英文（C1）' } as L,
};
