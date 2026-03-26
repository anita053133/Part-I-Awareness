import React from 'react';
import { motion, HTMLMotionProps } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { Info, CheckCircle2, Star } from './Icons';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'secondary' | 'outline';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', children, className, ...props }) => {
  const baseStyles = "px-6 py-2.5 rounded-full font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-primary text-white hover:bg-opacity-90 shadow-md hover:shadow-lg",
    secondary: "bg-secondary text-white hover:bg-opacity-90 shadow-md hover:shadow-lg",
    outline: "border-2 border-primary text-primary hover:bg-primary hover:text-white",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`${baseStyles} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
};

interface WorkshopGuideProps {
  title: string;
  purpose: string;
  instruction: string;
}

export const WorkshopGuide: React.FC<WorkshopGuideProps> = ({ title, purpose, instruction }) => {
  return (
    <div className="mb-8 p-6 bg-white rounded-2xl shadow-sm border-l-8 border-primary">
      <div className="flex items-start gap-4">
        <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0">
          <Info className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-primary mb-4">{title}</h2>
          <div className="space-y-3">
            <div className="flex gap-2">
              <span className="shrink-0">🎯</span>
              <p className="text-dark/70 font-bold text-sm leading-relaxed whitespace-pre-wrap">
                工具用途：{purpose}
              </p>
            </div>
            <div className="flex gap-2">
              <span className="shrink-0">📝</span>
              <p className="text-dark/60 text-sm leading-relaxed whitespace-pre-wrap">
                執行說明：{instruction}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WorkshopSummary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="mt-8 p-6 bg-secondary/10 rounded-2xl border border-secondary/20 flex gap-4 items-center">
      <CheckCircle2 className="w-8 h-8 text-secondary shrink-0" />
      <div className="text-primary font-medium leading-relaxed">
        {children}
      </div>
    </div>
  );
};

export const CatAdviceBox: React.FC<{ advice?: string; loading?: boolean }> = ({ advice, loading }) => {
  return (
    <div className="mt-10 bg-dark text-white p-8 rounded-3xl relative overflow-hidden">
      <div className="flex items-start gap-6 relative z-10">
        <div className="w-16 h-16 bg-warm rounded-full flex items-center justify-center shrink-0 shadow-inner">
          <span className="text-3xl">🐈‍⬛</span>
        </div>
        <div className="flex-1">
          <h4 className="text-warm font-bold mb-3 flex items-center gap-2">
            小黑貓貓的建議
            {loading && (
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-warm rounded-full animate-bounce-dot" style={{ animationDelay: '0s' }}></div>
                <div className="w-1.5 h-1.5 bg-warm rounded-full animate-bounce-dot" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-1.5 h-1.5 bg-warm rounded-full animate-bounce-dot" style={{ animationDelay: '0.4s' }}></div>
              </div>
            )}
          </h4>
          <div className="text-white/90 leading-relaxed min-h-[3rem] prose prose-invert prose-sm max-w-none">
            {loading ? (
              <p className="italic text-white/50">小黑貓正在思考中...</p>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                {advice ? (
                  <ReactMarkdown
                    components={{
                      h3: ({ node, ...props }) => <h3 className="text-warm font-bold text-xl mt-6 mb-3 border-b border-warm/20 pb-2" {...props} />,
                      p: ({ node, ...props }) => <p className="mb-4 text-white/80 leading-relaxed" {...props} />,
                      ul: ({ node, ...props }) => <ul className="list-disc list-inside mb-4 space-y-2 text-white/80" {...props} />,
                      li: ({ node, ...props }) => <li className="ml-2" {...props} />,
                      strong: ({ node, ...props }) => <strong className="text-warm font-bold" {...props} />,
                    }}
                  >
                    {advice}
                  </ReactMarkdown>
                ) : (
                  <p>點擊下方按鈕，聽聽小黑貓怎麼說喵～</p>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>
      <div className="absolute -bottom-4 -right-4 text-white/5 opacity-10 rotate-12">
        <Star className="w-32 h-32" />
      </div>
    </div>
  );
};
