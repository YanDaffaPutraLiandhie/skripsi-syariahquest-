export type CharacterId =
  | "teacher_male"
  | "teacher_female"
  | "student_male"
  | "student_female"
  | "npc_pedagang"
  | "npc_banker"
  | "npc_umkm"
  | "npc_klien"
  | "npc_mahasiswa"
  | "npc_koperasi";

export type Expression =
  | "normal"
  | "happy"
  | "smile"
  | "sad"
  | "confused"
  | "thinking"
  | "surprised"
  | "serious"
  | "disappointed";

export type CharacterDef = {
  id: CharacterId;
  name: string;
  role: "player_avatar" | "npc" | "mentor";
  avatar: string;
  expressions: Partial<Record<Expression, string>>;
  expressionPortraits?: Partial<Record<Expression, string>>;
};

function getNpcExpressionPortraits(character: string): Partial<Record<Expression, string>> {
  const portrait = (expression: string) => `/game/expressions/${character}-${expression}.png`;
  const confused = portrait("confused");
  const happy = portrait("happy");
  const serious = portrait("serious");

  return {
    normal: portrait("normal"),
    smile: happy,
    happy,
    sad: confused,
    confused,
    thinking: serious,
    surprised: confused,
    serious,
    disappointed: confused,
  };
}

export const CHARACTER_REGISTRY: Record<CharacterId, CharacterDef> = {
  teacher_female: {
    id: "teacher_female",
    name: "Aisyah (Mentor Konsultan)",
    role: "mentor",
    avatar: "/game/npc-2.png",
    expressions: {
      normal: "/game/npc-2.png",
      happy: "/game/npc-2.png",
      smile: "/game/npc-2.png",
      sad: "/game/npc-2.png",
      confused: "/game/npc-2.png",
      thinking: "/game/npc-2.png",
      surprised: "/game/npc-2.png",
      serious: "/game/npc-2.png",
      disappointed: "/game/npc-2.png",
    },
    expressionPortraits: {
      normal: "/game/expressions/aisyah-normal.png",
      smile: "/game/expressions/aisyah-happy.png",
      happy: "/game/expressions/aisyah-happy.png",
      confused: "/game/expressions/aisyah-confused.png",
      thinking: "/game/expressions/aisyah-confused.png",
      surprised: "/game/expressions/aisyah-confused.png",
      serious: "/game/expressions/aisyah-confused.png",
      sad: "/game/expressions/aisyah-normal.png",
      disappointed: "/game/expressions/aisyah-confused.png",
    },
  },
  teacher_male: {
    id: "teacher_male",
    name: "Ustadz Rayhan (Mentor Fiqih)",
    role: "mentor",
    avatar: "/game/npc-1.png",
    expressions: {
      normal: "/game/npc-1.png",
      happy: "/game/npc-1.png",
      smile: "/game/npc-1.png",
      sad: "/game/npc-1.png",
      confused: "/game/npc-1.png",
      thinking: "/game/npc-1.png",
      surprised: "/game/npc-1.png",
      serious: "/game/npc-1.png",
      disappointed: "/game/npc-1.png",
    },
    expressionPortraits: {
      normal: "/game/expressions/rayhan-normal.png",
      smile: "/game/expressions/rayhan-happy.png",
      happy: "/game/expressions/rayhan-happy.png",
      sad: "/game/expressions/rayhan-confused.png",
      confused: "/game/expressions/rayhan-confused.png",
      thinking: "/game/expressions/rayhan-confused.png",
      surprised: "/game/expressions/rayhan-confused.png",
      serious: "/game/expressions/rayhan-confused.png",
      disappointed: "/game/expressions/rayhan-confused.png",
    },
  },
  student_male: {
    id: "student_male",
    name: "Ahmad Fauzi (Mahasiswa)",
    role: "player_avatar",
    avatar: "/game/student-1.png",
    expressions: {
      normal: "/game/student-1.png",
      happy: "/game/student-1.png",
      smile: "/game/student-1.png",
      sad: "/game/student-1.png",
      thinking: "/game/student-1.png",
    },
    expressionPortraits: getNpcExpressionPortraits("mahasiswa"),
  },
  student_female: {
    id: "student_female",
    name: "Siti Rahma (Mahasiswi)",
    role: "player_avatar",
    avatar: "/game/student-2.png",
    expressions: {
      normal: "/game/student-2.png",
      happy: "/game/student-2.png",
      smile: "/game/student-2.png",
      sad: "/game/student-2.png",
      thinking: "/game/student-2.png",
    },
    expressionPortraits: getNpcExpressionPortraits("banker"),
  },
  npc_pedagang: {
    id: "npc_pedagang",
    name: "Pak Hasan (Pedagang Pasar)",
    role: "npc",
    avatar: "/game/npc-5.png",
    expressions: {
      normal: "/game/npc-5.png",
      smile: "/game/npc-5.png",
    },
    expressionPortraits: getNpcExpressionPortraits("pedagang"),
  },
  npc_banker: {
    id: "npc_banker",
    name: "Nasabah Bank",
    role: "npc",
    avatar: "/game/npc-4.png",
    expressions: {
      normal: "/game/npc-4.png",
      smile: "/game/npc-4.png",
    },
    expressionPortraits: getNpcExpressionPortraits("banker"),
  },
  npc_umkm: {
    id: "npc_umkm",
    name: "Bu Halimah (Pemilik Usaha)",
    role: "npc",
    avatar: "/game/npc-6.png",
    expressions: {
      normal: "/game/npc-6.png",
      smile: "/game/npc-6.png",
    },
    expressionPortraits: getNpcExpressionPortraits("umkm"),
  },
  npc_klien: {
    id: "npc_klien",
    name: "Mas Dimas (Klien Konsultasi)",
    role: "npc",
    avatar: "/game/npc-6-alt.png",
    expressions: {
      normal: "/game/npc-6-alt.png",
      smile: "/game/npc-6-alt.png",
    },
    expressionPortraits: getNpcExpressionPortraits("klien"),
  },
  npc_mahasiswa: {
    id: "npc_mahasiswa",
    name: "Mahasiswa (Klien)",
    role: "npc",
    avatar: "/game/npc-3.png",
    expressions: {
      normal: "/game/npc-3.png",
      happy: "/game/npc-3.png",
      smile: "/game/npc-3.png",
      sad: "/game/npc-3.png",
      confused: "/game/npc-3.png",
      thinking: "/game/npc-3.png",
      surprised: "/game/npc-3.png",
      serious: "/game/npc-3.png",
      disappointed: "/game/npc-3.png",
    },
    expressionPortraits: getNpcExpressionPortraits("mahasiswa"),
  },
  npc_koperasi: {
    id: "npc_koperasi",
    name: "Pengelola Koperasi",
    role: "npc",
    avatar: "/game/npc-6b.png",
    expressions: {
      normal: "/game/npc-6b.png",
      happy: "/game/npc-6b.png",
      smile: "/game/npc-6b.png",
      sad: "/game/npc-6b.png",
      confused: "/game/npc-6b.png",
      thinking: "/game/npc-6b.png",
      surprised: "/game/npc-6b.png",
      serious: "/game/npc-6b.png",
      disappointed: "/game/npc-6b.png",
    },
    expressionPortraits: getNpcExpressionPortraits("koperasi"),
  },
};

export function getCharacter(id: CharacterId): CharacterDef | undefined {
  return CHARACTER_REGISTRY[id] || CHARACTER_REGISTRY.teacher_female;
}

export function getExpressionSrc(id: CharacterId | string | null | undefined, expr: Expression = "normal"): string {
  if (!id) return "/game/npc-2.png";
  const c = CHARACTER_REGISTRY[id as CharacterId];
  if (!c) return "/game/npc-2.png";
  return c.expressions[expr] ?? c.avatar ?? "/game/npc-2.png";
}

export function getExpressionPortraitSrc(
  id: CharacterId | string | null | undefined,
  expr: Expression = "normal",
): string | undefined {
  if (!id) return undefined;
  const character = CHARACTER_REGISTRY[id as CharacterId];
  if (!character) return undefined;
  return character.expressionPortraits?.[expr] ?? character.expressionPortraits?.normal;
}
