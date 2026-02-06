
export interface DictionaryResult {
  english: string;
  chinese: string;
  pos: string[];
  example: string;
  exampleChinese: string;
  mnemonic?: string;
}

/**
 * 解析有道词典的解释字符串
 * 例如: "n. 苹果；[植] 苹果树" -> { pos: ["n."], chinese: "苹果" }
 */
const parseYoudaoExplain = (explain: string) => {
  const parts = explain.split(/[；;]/);
  const posSet = new Set<string>();
  let chinese = "";

  parts.forEach(p => {
    const match = p.match(/^([a-z]+\.)\s*(.*)$/);
    if (match) {
      posSet.add(match[1].trim());
      if (!chinese) chinese = match[2].trim();
    } else if (!chinese) {
      chinese = p.trim();
    }
  });

  return {
    pos: posSet.size > 0 ? Array.from(posSet) : ["n."],
    chinese: chinese || "未知释义"
  };
};

export const fetchWordData = async (word: string): Promise<DictionaryResult | null> => {
  try {
    // 使用有道公开的建议接口
    const url = `https://dict.youdao.com/suggest?q=${encodeURIComponent(word)}&num=1&doctype=json`;
    const response = await fetch(url);
    const data = await response.json();

    if (data && data.data && data.data.entries && data.data.entries.length > 0) {
      const entry = data.data.entries[0];
      const { pos, chinese } = parseYoudaoExplain(entry.explain);

      return {
        english: entry.entry || word,
        chinese: chinese,
        pos: pos,
        example: `I can read the word "${word}".`, 
        exampleChinese: `我会读 "${chinese}" 这个词。`,
        mnemonic: "好记性不如烂笔头，多拼几次就会啦！"
      };
    }
    
    throw new Error("Word not found");
  } catch (error) {
    console.warn("有道查询失败，进入手动修复模式:", error);
    return {
      english: word,
      chinese: "解析失败",
      pos: ["n."],
      example: "",
      exampleChinese: "",
      mnemonic: "手动补全，印象更深刻！"
    };
  }
};
