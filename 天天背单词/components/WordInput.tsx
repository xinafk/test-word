
import React, { useState } from 'react';
import { WordData } from '../types';
import { fetchWordData } from '../services/dictionaryService';

interface WordInputProps {
  onAdd: (words: WordData[]) => void;
  onCancel: () => void;
}

interface PendingWord {
  id: string;
  english: string;
  chinese: string;
  pos: string[];
  example?: string;
  exampleChinese?: string;
}

export const WordInput: React.FC<WordInputProps> = ({ onAdd, onCancel }) => {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingWords, setPendingWords] = useState<PendingWord[]>([]);
  const [finalProcessed, setFinalProcessed] = useState<WordData[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const wordsToProcess = inputText
      .split(/[\s,，\n]+/)
      .map(w => w.trim())
      .filter(w => w.length > 0 && /^[a-zA-Z-]+$/.test(w));

    if (wordsToProcess.length === 0) {
      setError("请输入有效的英文单词。");
      return;
    }

    setLoading(true);
    try {
      const parsedResults: PendingWord[] = [];
      const successfulWords: WordData[] = [];

      for (const wordStr of wordsToProcess) {
        try {
          const data = await fetchWordData(wordStr);
          if (data) {
            const isFailed = data.chinese === "解析失败";
            const newWord: PendingWord = {
              id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
              english: data.english,
              chinese: data.chinese,
              pos: data.pos,
              example: data.example,
              exampleChinese: data.exampleChinese,
            };

            if (isFailed) {
              parsedResults.push(newWord);
            } else {
              successfulWords.push({
                ...newWord,
                level: 0,
                nextReview: Date.now(),
                wrongCount: 0
              });
            }
          }
        } catch (innerErr) {
          parsedResults.push({
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            english: wordStr,
            chinese: "解析失败",
            pos: ["n."],
          });
        }
      }

      if (parsedResults.length > 0) {
        setPendingWords(parsedResults);
        setFinalProcessed(successfulWords);
      } else {
        onAdd(successfulWords);
        setInputText('');
      }
    } catch (err) {
      setError("添加过程中发生错误，请检查网络或重试。");
    } finally {
      setLoading(false);
    }
  };

  const handleFixWordChange = (id: string, field: keyof PendingWord, value: any) => {
    setPendingWords(prev => prev.map(w => w.id === id ? { ...w, [field]: value } : w));
  };

  const handleCompleteManualFix = () => {
    const fixedWords: WordData[] = pendingWords.map(pw => ({
      ...pw,
      level: 0,
      nextReview: Date.now(),
      wrongCount: 0
    }));
    onAdd([...finalProcessed, ...fixedWords]);
    setPendingWords([]);
    setFinalProcessed([]);
    setInputText('');
  };

  if (pendingWords.length > 0) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white rounded-[2.5rem] shadow-2xl mt-12 border border-orange-100 animate-in zoom-in duration-300">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center text-2xl">
            <i className="fas fa-magic"></i>
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800">修复无法解析的词</h2>
            <p className="text-xs text-slate-400 font-bold">由于词典未查到或拼写错误，未能自动获取意思。请手动补全：</p>
          </div>
        </div>

        <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
          {pendingWords.map((pw) => (
            <div key={pw.id} className="p-5 bg-slate-50 rounded-3xl space-y-4 border border-slate-100">
               <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1">
                   <p className="text-[10px] font-black text-slate-300 uppercase">英文 (检查拼写)</p>
                   <input 
                     type="text" 
                     value={pw.english} 
                     onChange={(e) => handleFixWordChange(pw.id, 'english', e.target.value)}
                     className="w-full px-4 py-2 bg-white rounded-xl border border-slate-200 font-black text-slate-700 outline-none focus:border-indigo-400"
                   />
                 </div>
                 <div className="space-y-1">
                   <p className="text-[10px] font-black text-slate-300 uppercase">词性 (n., v., adj...)</p>
                   <input 
                     type="text" 
                     value={pw.pos.join(', ')} 
                     onChange={(e) => handleFixWordChange(pw.id, 'pos', e.target.value.split(/[,\s，]+/))}
                     className="w-full px-4 py-2 bg-white rounded-xl border border-slate-200 font-black text-slate-700 outline-none focus:border-indigo-400"
                   />
                 </div>
               </div>
               <div className="space-y-1">
                 <p className="text-[10px] font-black text-slate-300 uppercase">中文释义</p>
                 <input 
                   type="text" 
                   value={pw.chinese === "解析失败" ? "" : pw.chinese} 
                   placeholder="请输入中文意思"
                   onChange={(e) => handleFixWordChange(pw.id, 'chinese', e.target.value)}
                   className="w-full px-4 py-3 bg-white rounded-xl border border-slate-200 font-black text-slate-700 outline-none focus:border-indigo-400"
                 />
               </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex space-x-4">
          <button onClick={() => setPendingWords([])} className="flex-1 py-4 text-slate-400 font-black hover:bg-slate-50 rounded-2xl transition-all">取消录入</button>
          <button 
            onClick={handleCompleteManualFix} 
            disabled={pendingWords.some(pw => !pw.english || !pw.chinese || pw.chinese === "解析失败")}
            className="flex-2 px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-100 active:scale-95 disabled:opacity-30 transition-all"
          >
            保存并开启挑战
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-6 bg-white rounded-3xl shadow-xl mt-12 border border-slate-100">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center">
          <i className="fas fa-plus-circle text-indigo-500 mr-2"></i> 录入新词
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition-all text-xl font-bold text-slate-700 h-40 resize-none"
          placeholder="输入英文单词，多个单词用空格或回车隔开"
          required
          disabled={loading}
        />
        
        {error && <p className="text-red-500 text-sm font-bold">{error}</p>}
        
        <div className="flex space-x-4">
          <button type="button" onClick={onCancel} className="flex-1 py-4 text-slate-500 font-bold hover:bg-slate-50 rounded-2xl transition-colors">
            返回
          </button>
          <button type="submit" disabled={loading} className="flex-1 py-4 bg-slate-800 text-white font-bold rounded-2xl hover:bg-slate-900 transition-all shadow-lg">
            {loading ? "正在查询中..." : "确认添加"}
          </button>
        </div>
      </form>
    </div>
  );
};
