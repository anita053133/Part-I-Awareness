/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ALL_VALUES, getValueCategory, CATEGORIES } from './constants';
import { Button, WorkshopGuide, WorkshopSummary, CatAdviceBox } from './components/Common';
import { ArrowRight, Star, ArrowDownUp, ChevronRight, Download, RefreshCw, ArrowLeft } from './components/Icons';
import { GoogleGenAI } from "@google/genai";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface ActionPlan {
  target: string;
  goal: string;
  action: string;
}

export default function App() {
  const [step, setStep] = useState<Step>(0);
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const [rationalRank, setRationalRank] = useState<string[]>([]);
  const [intuitiveRank, setIntuitiveRank] = useState<string[]>([]);
  const [round, setRound] = useState(0);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [satisfaction, setSatisfaction] = useState<Record<string, number>>({});
  const [actionPlans, setActionPlans] = useState<ActionPlan[]>([
    { target: '', goal: '', action: '' },
    { target: '', goal: '', action: '' }
  ]);
  const [catAdvice, setCatAdvice] = useState('');
  const [isCatLoading, setIsCatLoading] = useState(false);

  // Scroll to top on step change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const resetExploration = () => {
    setStep(0);
    setSelectedValues([]);
    setRationalRank([]);
    setIntuitiveRank([]);
    setRound(0);
    setPairs([]);
    setScores({});
    setSatisfaction({});
    setActionPlans([
      { target: '', goal: '', action: '' },
      { target: '', goal: '', action: '' }
    ]);
    setCatAdvice('');
  };

  const prevStep = () => {
    if (step > 0) setStep((step - 1) as Step);
  };

  const downloadResults = async () => {
    const reportElement = document.getElementById('workshop-report');
    if (!reportElement) return;

    // Position off-screen instead of display: none for better capturing
    reportElement.style.display = 'block';
    reportElement.style.position = 'fixed';
    reportElement.style.left = '-9999px';
    reportElement.style.top = '0';
    
    try {
      // Wait a bit for rendering
      await new Promise(resolve => setTimeout(resolve, 500));

      const canvas = await html2canvas(reportElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#FAF9F6',
        windowWidth: 800,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const canvasHeight = (canvas.height * pdfWidth) / canvas.width;
      
      let heightLeft = canvasHeight;
      let position = 0;

      // Add first page
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, canvasHeight);
      heightLeft -= pdfHeight;

      // Add subsequent pages if needed
      while (heightLeft > 0) {
        position = heightLeft - canvasHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, canvasHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`LifeDesign_Results_${new Date().getTime()}.pdf`);
    } catch (error) {
      console.error('PDF generation failed:', error);
      alert('PDF 生成失敗，請稍後再試。');
    } finally {
      reportElement.style.display = 'none';
      reportElement.style.position = 'static';
    }
  };

  // Step 1: Selection Logic
  const toggleValue = (val: string) => {
    if (selectedValues.includes(val)) {
      setSelectedValues(selectedValues.filter(v => v !== val));
    } else if (selectedValues.length < 10) {
      setSelectedValues([...selectedValues, val]);
    }
  };

  // Step 2: Drag and Drop Logic
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('index', index.toString());
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    const sourceIndex = parseInt(e.dataTransfer.getData('index'));
    const newRank = [...rationalRank];
    const [movedItem] = newRank.splice(sourceIndex, 1);
    newRank.splice(targetIndex, 0, movedItem);
    setRationalRank(newRank);
  };

  // Step 3: Intuitive Comparison Logic
  const startIntuitiveTest = () => {
    const newPairs: [string, string][] = [];
    const values = [...selectedValues];
    // Generate 25 random pairs
    for (let i = 0; i < 25; i++) {
      const idx1 = Math.floor(Math.random() * values.length);
      let idx2 = Math.floor(Math.random() * values.length);
      while (idx1 === idx2) {
        idx2 = Math.floor(Math.random() * values.length);
      }
      newPairs.push([values[idx1], values[idx2]]);
    }
    setPairs(newPairs);
    setRound(0);
    setScores(Object.fromEntries(selectedValues.map(v => [v, 0])));
    setStep(3);
  };

  const handleChoice = (winner: string) => {
    const newScores = { ...scores, [winner]: scores[winner] + 1 };
    setScores(newScores);
    if (round < 24) {
      setRound(round + 1);
    } else {
      // End test, calculate intuitive rank
      const sorted = [...selectedValues].sort((a, b) => newScores[b] - newScores[a]);
      setIntuitiveRank(sorted);
      setSatisfaction(Object.fromEntries(sorted.map(v => [v, 5])));
      setStep(4);
    }
  };

  // Step 4: Consistency Logic
  const consistencyStatus = useMemo(() => {
    if (rationalRank.length === 0 || intuitiveRank.length === 0) return { title: '', desc: '' };
    
    let samePosCount = 0;
    for (let i = 0; i < 10; i++) {
      if (rationalRank[i] === intuitiveRank[i]) samePosCount++;
    }

    const top3Rational = new Set(rationalRank.slice(0, 3));
    const top3Intuitive = new Set(intuitiveRank.slice(0, 3));
    const isTop3Same = top3Rational.size === top3Intuitive.size && 
                       [...top3Rational].every(v => top3Intuitive.has(v));

    if (samePosCount >= 8) {
      return {
        title: '變動極小',
        desc: '只有 1~2 個價值觀有變動，表示一致性高，狀態很不錯，不容易受他人影響，通常能堅持自己的想法。'
      };
    }
    if (isTop3Same) {
      return {
        title: '核心穩定',
        desc: '雖然有變動，但前三個沒有跑掉，表示核心價值觀沒變；知道什麼對自己最重要，平時雖容易受人影響，但遇到重大決策時還是能夠踩住底線。'
      };
    }
    return {
      title: '變動較大',
      desc: '前後洗牌；表示缺乏核心價值觀，容易受他人影響；要多多練習傾聽自己的聲音。'
    };
  }, [rationalRank, intuitiveRank]);

  // Step 5: Radar Chart Logic
  const radarPoints = useMemo(() => {
    const center = 150;
    const radius = 100;
    const points: string[] = [];
    intuitiveRank.forEach((val, i) => {
      const angle = (i * 360) / 10 - 90;
      const rad = (angle * Math.PI) / 180;
      const score = satisfaction[val] || 5;
      const r = (score / 10) * radius;
      const x = center + r * Math.cos(rad);
      const y = center + r * Math.sin(rad);
      points.push(`${x},${y}`);
    });
    return points.join(' ');
  }, [intuitiveRank, satisfaction]);

  // Step 6: Category Analysis Logic
  const categoryStats = useMemo(() => {
    const stats: Record<string, number> = {
      [CATEGORIES.INTRINSIC]: 0,
      [CATEGORIES.INTERPERSONAL]: 0,
      [CATEGORIES.LIFESTYLE]: 0,
      [CATEGORIES.MATERIAL]: 0,
    };
    intuitiveRank.forEach(v => {
      const cat = getValueCategory(v);
      if (stats[cat] !== undefined) stats[cat]++;
    });
    return stats;
  }, [intuitiveRank]);

  const getCatAdvice = async () => {
    setIsCatLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const prompt = `
        你是一位溫暖、有洞察力且帶點幽默感的「生涯導航小黑貓」教練。
        請針對使用者的生涯價值觀探索結果進行「總結性」與「複盤性」的分析，並給予後續工作坊的引導。

        使用者資料：
        1. 理性排序 (腦袋想的): ${rationalRank.join(', ')}
        2. 直覺排序 (心裡要的): ${intuitiveRank.join(', ')}
        3. 一致性診斷: ${consistencyStatus.title}
        4. 能量分佈: ${JSON.stringify(categoryStats)}
        5. 行動計畫: ${actionPlans.map(p => `${p.target}: 從 ${satisfaction[p.target!]} 分提升到 ${p.goal} 分，行動是 ${p.action}`).join('; ')}

        請依照以下結構撰寫建議，並務必使用 Markdown 標題格式（###）：
        ### 1. 核心洞察 :

        [分析理性與直覺的差異，以及這反映了使用者什麼樣的內在衝突或渴望。]

        ### 2. 能量盤點 :

        [針對四大維度的分佈，給予複盤性的回饋（例如：是否過度追求世俗成就而忽略了內在價值？）。]

        ### 3. 行動指引 :

        [針對「加一分行動」給予鼓勵與具體的執行建議。]

        最後請務必以這段話作為結尾：
        「恭喜你找回了自己的指南針！接下來的工作坊中，這將是你最重要的導航工具。準備好檢視你的現實生活了嗎？」
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      setCatAdvice(response.text || "喵嗚～小黑貓累了，請稍後再試。");
    } catch (error) {
      console.error('AI Advice failed:', error);
      setCatAdvice("喵嗚～連線好像有點問題，小黑貓暫時無法給你建議喵。");
    } finally {
      setIsCatLoading(false);
    }
  };

  const updateActionPlan = (index: number, field: keyof ActionPlan, value: string) => {
    const newPlans = [...actionPlans];
    newPlans[index] = { ...newPlans[index], [field]: value };
    setActionPlans(newPlans);
  };

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-4 py-12">
      <header className="text-center mb-12">
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-bold text-primary mb-4"
        >
          Life Design 生涯導航工作坊
        </motion.h1>
        <p className="text-dark/60 font-medium mb-8">Part 1：覺察 (Awareness) - 卸下防備，揪出內耗源頭</p>
        
        {/* Navigation Index */}
        {step > 0 && (
          <div className="flex justify-center">
            <div className="inline-flex items-center bg-white rounded-full shadow-md border border-dark/5 p-1">
              {[
                { id: 1, label: '初選' },
                { id: 2, label: '理性' },
                { id: 3, label: '直覺' },
                { id: 4, label: '對照' },
                { id: 5, label: '行動' },
                { id: 6, label: '建議' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStep(s.id as Step)}
                  className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 ${
                    step === s.id 
                      ? 'bg-primary text-white shadow-lg' 
                      : 'text-dark/40 hover:text-dark/60'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div 
            key="step0"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="text-center py-20 bg-white rounded-3xl shadow-xl border border-dark/5"
          >
            <div className="mb-8">
              <span className="text-6xl">🧭</span>
            </div>
            <h2 className="text-3xl font-bold text-primary mb-6">解決你的生涯內耗，找出實踐路徑</h2>
            <p className="text-dark/60 max-w-md mx-auto mb-10 leading-relaxed">
              歡迎來到生涯導航工作坊。在這裡，我們將透過科學的互動引導，
              幫助你撥開迷霧，看見內心深處真正的渴望。
            </p>
            <Button onClick={() => setStep(1)} className="px-12 py-4 text-lg">
              開始探索旅程 <ChevronRight className="w-6 h-6" />
            </Button>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <WorkshopGuide 
              title="價值觀初選"
              purpose="我們常常感到迷惘，是因為「大腦覺得應該做的」跟「心裡真正渴望的」打架了。這個階段，我們將幫你找出最重要的 10 個核心引擎。"
              instruction="請從下方的 48 個詞彙中，挑選出 10 個你目前最有感、最重視的價值觀。"
            />
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-primary">挑選你的核心價值</h3>
              <div className="px-4 py-1 rounded-full text-primary font-bold border border-primary/20">
                已選 {selectedValues.length} / 10
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {ALL_VALUES.map(val => {
                const isSelected = selectedValues.includes(val);
                return (
                  <motion.button
                    key={val}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleValue(val)}
                    className={`p-3 rounded-xl text-sm font-medium transition-all duration-300 border-2 ${
                      isSelected 
                        ? 'bg-secondary border-secondary text-white shadow-lg scale-105' 
                        : 'bg-white border-transparent text-dark/70 hover:border-secondary/30'
                    }`}
                  >
                    {val}
                  </motion.button>
                );
              })}
            </div>
            <div className="mt-12 flex justify-between items-center">
              <Button variant="outline" onClick={prevStep}>
                <ArrowLeft className="w-5 h-5" /> 返回上一步
              </Button>
              <Button 
                disabled={selectedValues.length < 10}
                onClick={() => {
                  setRationalRank([...selectedValues]);
                  setStep(2);
                }}
              >
                進行重要性排序 <ArrowRight className="w-5 h-5" />
              </Button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div 
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <WorkshopGuide 
              title="Step 2：價值觀理性排序"
              purpose="將選出的 10 個價值觀，依照重要程度排序。"
              instruction="請拖曳方塊，將最重要的放在最上方（第 1 名）。這是你「以為」自己最重視的順序。"
            />
            <div className="space-y-3 max-w-md mx-auto">
              {rationalRank.map((val, idx) => (
                <div
                  key={val}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, idx)}
                  className="bg-white p-4 rounded-2xl shadow-sm border border-dark/5 flex items-center gap-4 cursor-move hover:border-secondary transition-colors"
                >
                  <div className="w-8 h-8 bg-warm/20 rounded-full flex items-center justify-center text-primary font-bold">
                    {idx + 1}
                  </div>
                  <span className="font-bold text-dark/80">{val}</span>
                  <ArrowDownUp className="w-5 h-5 text-dark/20 ml-auto" />
                </div>
              ))}
            </div>
            <div className="mt-12 flex justify-between items-center">
              <Button variant="outline" onClick={prevStep}>
                <ArrowLeft className="w-5 h-5" /> 返回上一步
              </Button>
              <Button onClick={startIntuitiveTest}>
                下一步：直覺盲測 <ArrowRight className="w-5 h-5" />
              </Button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div 
            key="step3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="text-center"
          >
            <WorkshopGuide 
              title="Step 3：直覺兩兩比較"
              purpose="潛意識的力量是意識的三萬倍。為了繞過大腦防備，我們透過循環盲測，幫你精準計算出內心深處真正的渴望排名。"
              instruction="請完全放下邏輯思考！請在【3秒內】憑第一秒的直覺，點擊畫面中你覺得更重要的那一個。"
            />
            <div className="mb-8">
              <div className="w-full bg-dark/5 h-2 rounded-full overflow-hidden mb-2">
                <motion.div 
                  className="bg-accent h-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${(round / 25) * 100}%` }}
                />
              </div>
              <p className="text-dark/40 font-bold">Round {round + 1} / 25</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {pairs[round]?.map((val, i) => (
                <motion.button
                  key={`${val}-${i}`}
                  whileHover={{ scale: 1.05, y: -5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleChoice(val)}
                  className="h-48 bg-white rounded-3xl shadow-xl border-2 border-transparent hover:border-accent flex items-center justify-center text-3xl font-bold text-primary transition-all"
                >
                  {val}
                </motion.button>
              ))}
            </div>
            <div className="mt-12 flex justify-between items-center">
              <Button variant="outline" onClick={prevStep}>
                <ArrowLeft className="w-5 h-5" /> 返回上一步
              </Button>
              <p className="text-dark/50 italic">不要思考，選就對了！</p>
            </div>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div 
            key="step4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <WorkshopGuide 
              title="Step 4：內外一致性對照"
              purpose="所謂的理想狀態，就是「內外一致」。對比大腦理性（第一次）與內心直覺（第二次）落差。一致性越高，越能自信愉快。"
              instruction="請觀察左右兩側的排序變化，看看有哪些選項被潛意識拉高了，又有哪些被放低了？"
            />
            <div className="grid grid-cols-2 gap-8 mb-12">
              <div className="space-y-4">
                <h4 className="text-center font-bold text-primary mb-4 flex items-center justify-center gap-2">
                  <span className="p-1 bg-primary/10 rounded">🧠</span> 理性排序
                </h4>
                {rationalRank.map((val, idx) => (
                  <div key={val} className="bg-white p-3 rounded-xl shadow-sm border border-dark/5 flex items-center gap-3">
                    <span className="text-xs font-bold text-dark/30">{idx + 1}</span>
                    <span className="font-bold">{val}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-4">
                <h4 className="text-center font-bold text-accent mb-4 flex items-center justify-center gap-2">
                  <span className="p-1 bg-accent/10 rounded">✨</span> 直覺排序
                </h4>
                {intuitiveRank.map((val, idx) => {
                  const oldIdx = rationalRank.indexOf(val);
                  const diff = oldIdx - idx;
                  return (
                    <div key={val} className="bg-white p-3 rounded-xl shadow-sm border border-accent/20 flex items-center gap-3 relative overflow-hidden">
                      <span className="text-xs font-bold text-accent/50">{idx + 1}</span>
                      <span className="font-bold">{val}</span>
                      {diff !== 0 && (
                        <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded ${diff > 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                          {diff > 0 ? `↑ ${diff}` : `↓ ${Math.abs(diff)}`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            
            <WorkshopSummary>
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xl">
                  診斷結果：你的價值觀狀態為 <span className="text-accent font-bold px-2">「{consistencyStatus.title}」</span>
                </div>
                <div className="bg-white/50 p-4 rounded-xl text-sm space-y-2 border border-secondary/20">
                  <p className="font-bold text-primary">【三種價值觀狀態】</p>
                  <ul className="list-decimal list-inside space-y-3 text-dark/70">
                    <li>
                      <span className="font-bold text-primary">變動極小：</span>
                      只有 1~2 個價值觀有變動，表示一致性高，狀態很不錯，不容易受他人影響，通常能堅持自己的想法。
                    </li>
                    <li>
                      <span className="font-bold text-primary">雖然有變動，但前三個沒有跑掉：</span>
                      表示核心價值觀沒變；知道什麼對自己最重要，平時雖容易受人影響，但遇到重大決策時還是能夠踩住底線。
                    </li>
                    <li>
                      <span className="font-bold text-primary">變動較大：</span>
                      前後洗牌；表示缺乏核心價值觀，容易受他人影響；要多多練習傾聽自己的聲音。
                    </li>
                  </ul>
                </div>
                <div className="pt-4 p-4 bg-accent/5 rounded-xl border-l-4 border-accent">
                  <p className="font-bold text-accent mb-1">小黑貓的診斷回饋：</p>
                  <p className="text-dark/80 leading-relaxed">
                    {consistencyStatus.desc}
                  </p>
                </div>
              </div>
            </WorkshopSummary>

            <div className="mt-12 flex justify-between items-center">
              <Button variant="outline" onClick={prevStep}>
                <ArrowLeft className="w-5 h-5" /> 返回上一步
              </Button>
              <Button onClick={() => setStep(5)}>
                價值觀雷達圖 <ArrowRight className="w-5 h-5" />
              </Button>
            </div>
          </motion.div>
        )}

        {step === 5 && (
          <motion.div 
            key="step5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <WorkshopGuide 
              title="Step 5：價值觀雷達圖與行動收斂"
              purpose="雷達圖能將抽象的感受具象化。透過評分，清楚看到目前生活在哪些面向得到滿足，進而找到最需要調整的施力點。"
              instruction="請先針對左側 10 個核心價值觀，依據「目前的滿意度」評分（1-10分）。評分完成後，在右下角填寫你想提升的目標與「最小行動」。"
            />
            
            <div className="flex flex-col items-center mb-12">
              <div className="bg-white p-12 rounded-3xl shadow-xl flex flex-col items-center w-full max-w-4xl">
                <div className="relative w-full aspect-square max-w-[600px]">
                  <svg width="100%" height="100%" viewBox="0 0 300 300" className="drop-shadow-lg">
                    {/* Background circles */}
                    {[2, 4, 6, 8, 10].map(r => (
                      <circle key={r} cx="150" cy="150" r={(r / 10) * 100} fill="none" stroke="#eee" strokeWidth="1" />
                    ))}
                    {/* Axis lines */}
                    {intuitiveRank.map((_, i) => {
                      const angle = (i * 360) / 10 - 90;
                      const rad = (angle * Math.PI) / 180;
                      return (
                        <line key={i} x1="150" y1="150" x2={150 + 100 * Math.cos(rad)} y2={150 + 100 * Math.sin(rad)} stroke="#eee" strokeWidth="1" />
                      );
                    })}
                    {/* Radar polygon */}
                    <polygon points={radarPoints} fill="rgba(163, 177, 138, 0.5)" stroke="#A3B18A" strokeWidth="2" />
                    {/* Labels and Scores */}
                    {intuitiveRank.map((val, i) => {
                      const angle = (i * 360) / 10 - 90;
                      const rad = (angle * Math.PI) / 180;
                      const score = satisfaction[val] || 5;
                      const r = (score / 10) * 100;
                      const x = 150 + 125 * Math.cos(rad);
                      const y = 150 + 125 * Math.sin(rad);
                      const scoreX = 150 + r * Math.cos(rad);
                      const scoreY = 150 + r * Math.sin(rad);
                      return (
                        <g key={val}>
                          <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="text-[12px] font-bold fill-primary">
                            {val}
                          </text>
                          <circle cx={scoreX} cy={scoreY} r="3" fill="#A3B18A" />
                          <text x={scoreX} y={scoreY - 8} textAnchor="middle" className="text-[10px] font-bold fill-secondary">
                            {score}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
                <p className="mt-8 text-dark/40 text-sm font-bold">目前的滿意度分佈圖</p>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm mb-12">
              <h5 className="font-bold text-primary text-xl mb-6 border-b pb-4">現況滿意度評分 (1-10)</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                {intuitiveRank.map(val => (
                  <div key={val} className="flex items-center gap-4">
                    <span className="w-20 text-sm font-bold truncate text-dark/70">{val}</span>
                    <input 
                      type="range" min="1" max="10" 
                      value={satisfaction[val]} 
                      onChange={(e) => setSatisfaction({...satisfaction, [val]: parseInt(e.target.value)})}
                      className="flex-1 accent-secondary h-2 bg-bg rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="w-6 text-sm font-bold text-secondary text-right">{satisfaction[val]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-8">
              <h5 className="font-bold text-primary text-2xl text-center">加一分行動制定</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {actionPlans.map((plan, idx) => (
                  <div key={idx} className="bg-white p-8 rounded-3xl shadow-lg space-y-6 border-t-8 border-secondary">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-secondary text-white rounded-full flex items-center justify-center font-bold">
                        {idx + 1}
                      </div>
                      <h6 className="font-bold text-xl text-primary">行動計畫 {idx + 1}</h6>
                    </div>
                    <div className="space-y-5">
                      <div>
                        <label className="block text-sm font-bold text-dark/60 mb-2">想要提升哪一個價值觀？</label>
                        <select 
                          className="w-full p-3 rounded-xl border border-dark/10 bg-bg focus:ring-2 focus:ring-secondary outline-none font-medium"
                          value={plan.target}
                          onChange={(e) => updateActionPlan(idx, 'target', e.target.value)}
                        >
                          <option value="">請選擇...</option>
                          {intuitiveRank.map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-bold text-dark/60 mb-2">目標分數</label>
                          <input 
                            type="number" min="1" max="10" 
                            className="w-full p-3 rounded-xl border border-dark/10 bg-bg focus:ring-2 focus:ring-secondary outline-none font-medium"
                            placeholder="例如：8"
                            value={plan.goal}
                            onChange={(e) => updateActionPlan(idx, 'goal', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-dark/60 mb-2">目前分數</label>
                          <div className="w-full p-3 rounded-xl border border-dark/5 bg-dark/5 text-dark/40 font-bold">
                            {plan.target ? satisfaction[plan.target] : '-'}
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-dark/60 mb-2">加一分行動是什麼呢？</label>
                        <textarea 
                          className="w-full p-3 rounded-xl border border-dark/10 bg-bg focus:ring-2 focus:ring-secondary outline-none h-32 resize-none font-medium"
                          placeholder="例如：每天睡前寫下一件感恩的事。"
                          value={plan.action}
                          onChange={(e) => updateActionPlan(idx, 'action', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-16 flex justify-between items-center">
              <Button variant="outline" onClick={prevStep}>
                <ArrowLeft className="w-5 h-5" /> 返回上一步
              </Button>
              <Button 
                disabled={actionPlans.some(p => !p.target || !p.goal || !p.action)}
                onClick={() => setStep(6)}
                className="px-12 py-4"
              >
                下一步：分類分析 <ArrowRight className="w-5 h-5" />
              </Button>
            </div>
          </motion.div>
        )}

        {step === 6 && (
          <motion.div 
            key="step6"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <WorkshopGuide 
              title="價值觀分類(能量分佈)"
              purpose="這裡自動幫你將直覺選出的 10 個價值觀，歸類到四大維度中。讓你看見自己的驅動力是偏向向內探索、向外連結、生活風格還是世俗成就。"
              instruction="請觀看圓餅圖的比重，以及下方各維度所包含的項目，了解自己目前的人生重心。"
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-12">
              <div className="flex justify-center flex-col items-center">
                <div className="relative w-72 h-72">
                  <svg viewBox="0 0 32 32" className="w-full h-full transform -rotate-90">
                    {Object.entries(categoryStats).reduce((acc, [cat, count], i) => {
                      const total = 10;
                      const percentage = ((count as number) / total) * 100;
                      if (percentage === 0) return acc;

                      const colors = ['#A3B18A', '#E07A5F', '#F2CC8F', '#3D5A80'];
                      
                      // Calculate label position
                      const angle = (acc.offset + percentage / 2) * 3.6;
                      const rad = (angle * Math.PI) / 180;
                      const labelR = 11; // Position labels inside the pie
                      const lx = 16 + labelR * Math.cos(rad);
                      const ly = 16 + labelR * Math.sin(rad);

                      acc.elements.push(
                        <g key={cat}>
                          <circle
                            cx="16" cy="16" r="8"
                            fill="transparent"
                            stroke={colors[i]}
                            strokeWidth="16"
                            strokeDasharray={`${percentage} 100`}
                            strokeDashoffset={-acc.offset}
                            pathLength="100"
                            className="transition-all duration-1000"
                          />
                          <text 
                            x={lx} y={ly} 
                            className="text-[3px] font-black fill-white transform rotate-90 origin-center"
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {percentage}%
                          </text>
                        </g>
                      );
                      acc.offset += percentage;
                      return acc;
                    }, { elements: [] as React.ReactNode[], offset: 0 }).elements}
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                    <span className="text-4xl font-black text-primary/20">10</span>
                    <span className="text-[10px] text-dark/20 font-black uppercase tracking-widest">核心價值</span>
                  </div>
                </div>
                <div className="mt-8 grid grid-cols-2 gap-4 w-full">
                  {Object.entries(categoryStats).map(([cat, count], i) => {
                    const colors = ['bg-primary', 'bg-secondary', 'bg-accent', 'bg-warm'];
                    return (
                      <div key={cat} className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${colors[i]}`} />
                        <span className="text-sm font-bold text-dark/60">{cat}</span>
                        <span className="text-sm font-bold text-primary ml-auto">{(count as number) * 10}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                {Object.entries(categoryStats).map(([cat, count], i) => {
                  const colors = ['bg-primary', 'bg-secondary', 'bg-accent', 'bg-warm'];
                  const valuesInCat = intuitiveRank.filter(v => getValueCategory(v) === cat);
                  return (
                    <div key={cat} className="bg-white p-4 rounded-2xl shadow-sm border border-dark/5 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${colors[i]}`} />
                          <span className="font-bold text-dark/70">{cat}</span>
                        </div>
                        <span className="font-bold text-dark/40">{(count as number) * 10}%</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {valuesInCat.map(v => (
                          <span key={v} className="text-xs bg-dark/5 px-2 py-1 rounded-md text-dark/60 font-medium">{v}</span>
                        ))}
                        {valuesInCat.length === 0 && <span className="text-xs text-dark/20 italic">無</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <CatAdviceBox advice={catAdvice} loading={isCatLoading} />

            <div className="mt-12 flex flex-col items-center gap-6">
              <Button variant="secondary" onClick={getCatAdvice} disabled={isCatLoading} className="w-full max-w-xs">
                ✨ 聽聽小黑貓貓的建議
              </Button>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
                <Button variant="outline" onClick={prevStep} className="w-full">
                  <ArrowLeft className="w-5 h-5" /> 返回上一步
                </Button>
                <Button variant="outline" onClick={resetExploration} className="w-full">
                  <RefreshCw className="w-5 h-5" /> 重返探索
                </Button>
                <Button variant="outline" onClick={downloadResults} className="w-full">
                  <Download className="w-5 h-5" /> 下載測驗結果
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-20 text-center text-dark/20 text-sm border-t pt-8">
        <p>© 2026 Life Design 生涯導航工作坊</p>
        <p>探索自我，設計人生</p>
      </footer>

      {/* Hidden Report for PDF Generation */}
      <div id="workshop-report" style={{ display: 'none', width: '800px', padding: '40px', background: '#FAF9F6', fontFamily: '"Zen Maru Gothic", sans-serif' }}>
        <h1 style={{ color: '#4A5D4E', textAlign: 'center', fontSize: '32px', marginBottom: '30px' }}>Life Design 生涯導航工作坊 - 測驗結果報告</h1>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
          <div style={{ padding: '20px', background: 'white', borderRadius: '20px' }}>
            <h2 style={{ color: '#4A5D4E', borderBottom: '2px solid #4A5D4E', paddingBottom: '10px', fontSize: '18px' }}>🧠 理性排序 vs ✨ 直覺排序</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '15px' }}>
              <div>
                <h3 style={{ fontSize: '14px', color: '#4A5D4E' }}>理性排序</h3>
                {rationalRank.map((v, i) => <div key={i} style={{ fontSize: '12px', padding: '2px 0' }}>{i+1}. {v}</div>)}
              </div>
              <div>
                <h3 style={{ fontSize: '14px', color: '#E07A5F' }}>直覺排序</h3>
                {intuitiveRank.map((v, i) => <div key={i} style={{ fontSize: '12px', padding: '2px 0' }}>{i+1}. {v}</div>)}
              </div>
            </div>
            <p style={{ marginTop: '15px', fontWeight: 'bold', color: '#E07A5F' }}>一致性：{consistencyStatus.title}</p>
          </div>

          <div style={{ padding: '20px', background: 'white', borderRadius: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h2 style={{ color: '#4A5D4E', borderBottom: '2px solid #4A5D4E', paddingBottom: '10px', fontSize: '18px', width: '100%' }}>📊 滿意度雷達圖</h2>
            <div style={{ width: '250px', height: '250px', marginTop: '10px' }}>
              <svg width="250" height="250" viewBox="0 0 300 300">
                {[2, 4, 6, 8, 10].map(r => (
                  <circle key={r} cx="150" cy="150" r={(r / 10) * 100} fill="none" stroke="#eee" strokeWidth="1" />
                ))}
                {intuitiveRank.map((_, i) => {
                  const angle = (i * 360) / 10 - 90;
                  const rad = (angle * Math.PI) / 180;
                  return <line key={i} x1="150" y1="150" x2={150 + 100 * Math.cos(rad)} y2={150 + 100 * Math.sin(rad)} stroke="#eee" strokeWidth="1" />;
                })}
                <polygon points={radarPoints} fill="rgba(163, 177, 138, 0.5)" stroke="#A3B18A" strokeWidth="2" />
                {intuitiveRank.map((val, i) => {
                  const angle = (i * 360) / 10 - 90;
                  const rad = (angle * Math.PI) / 180;
                  const score = satisfaction[val] || 5;
                  const r = (score / 10) * 100;
                  const x = 150 + 125 * Math.cos(rad);
                  const y = 150 + 125 * Math.sin(rad);
                  const scoreX = 150 + r * Math.cos(rad);
                  const scoreY = 150 + r * Math.sin(rad);
                  return (
                    <g key={val}>
                      <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: '12px', fontWeight: 'bold', fill: '#4A5D4E' }}>{val}</text>
                      <circle cx={scoreX} cy={scoreY} r="3" fill="#A3B18A" />
                      <text x={scoreX} y={scoreY - 8} textAnchor="middle" style={{ fontSize: '10px', fontWeight: 'bold', fill: '#567EBB' }}>{score}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
          <div style={{ padding: '20px', background: 'white', borderRadius: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h2 style={{ color: '#4A5D4E', borderBottom: '2px solid #4A5D4E', paddingBottom: '10px', fontSize: '18px', width: '100%' }}>🥧 能量分佈圓餅圖</h2>
            <div style={{ width: '200px', height: '200px', marginTop: '10px' }}>
              <svg viewBox="0 0 32 32" style={{ transform: 'rotate(-90deg)' }}>
                {Object.entries(categoryStats).reduce((acc, [cat, count], i) => {
                  const total = 10;
                  const percentage = ((count as number) / total) * 100;
                  if (percentage === 0) return acc;
                  const colors = ['#A3B18A', '#E07A5F', '#F2CC8F', '#3D5A80'];
                  
                  const startAngle = acc.offset * 3.6;
                  const endAngle = (acc.offset + percentage) * 3.6;
                  const midAngle = (startAngle + endAngle) / 2;
                  const rad = (midAngle * Math.PI) / 180;
                  
                  const lx = 16 + 11 * Math.cos(rad);
                  const ly = 16 + 11 * Math.sin(rad);
                  acc.elements.push(
                    <g key={cat}>
                      <circle 
                        cx="16" cy="16" r="8" 
                        fill="transparent" 
                        stroke={colors[i]} 
                        strokeWidth="16" 
                        strokeDasharray={`${percentage} 100`} 
                        strokeDashoffset={-acc.offset} 
                        pathLength="100"
                      />
                      <text x={lx} y={ly} style={{ fontSize: '3px', fontWeight: '900', fill: 'white', transform: 'rotate(90deg)', transformOrigin: 'center' }} textAnchor="middle" dominantBaseline="middle">{percentage}%</text>
                    </g>
                  );
                  acc.offset += percentage;
                  return acc;
                }, { elements: [] as React.ReactNode[], offset: 0 }).elements}
                <text x="16" y="15" style={{ fontSize: '4px', fontWeight: '900', fill: 'rgba(26, 54, 93, 0.2)' }} textAnchor="middle">10</text>
                <text x="16" y="18" style={{ fontSize: '1.2px', fontWeight: '900', fill: 'rgba(44, 62, 80, 0.2)' }} textAnchor="middle">核心價值</text>
              </svg>
            </div>
          </div>

          <div style={{ padding: '20px', background: 'white', borderRadius: '20px' }}>
            <h2 style={{ color: '#4A5D4E', borderBottom: '2px solid #4A5D4E', paddingBottom: '10px', fontSize: '18px' }}>🚀 加一分行動制定</h2>
            {actionPlans.map((plan, i) => (
              <div key={i} style={{ marginTop: '10px', padding: '10px', borderLeft: '4px solid #A3B18A', background: '#f9f9f9', fontSize: '12px' }}>
                <p><strong>{plan.target}</strong> (現況: {plan.target ? satisfaction[plan.target] : '-'}分 -&gt; 目標: {plan.goal}分)</p>
                <p>行動：{plan.action}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: '20px', background: 'white', borderRadius: '20px' }}>
          <h2 style={{ color: '#4A5D4E', borderBottom: '2px solid #4A5D4E', paddingBottom: '10px', fontSize: '18px' }}>🐈‍⬛ 小黑貓的生涯導航建議</h2>
          <div style={{ marginTop: '15px', lineHeight: '1.6', color: '#2C3E50', fontSize: '14px', whiteSpace: 'pre-wrap' }}>
            {catAdvice}
          </div>
        </div>
        
        <div style={{ marginTop: '40px', textAlign: 'center', borderTop: '1px solid #eee', paddingTop: '20px' }}>
          <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#4A5D4E' }}>
            恭喜你找回了自己的指南針！接下來的工作坊中，這將是你最重要的導航工具。<br/>
            準備好檢視你的現實生活了嗎？
          </p>
        </div>
      </div>
    </div>
  );
}
