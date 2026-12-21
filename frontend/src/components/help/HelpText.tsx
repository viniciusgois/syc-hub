import React from 'react';

const inline = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={i} className="font-semibold text-slate-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );

/** Texto da Ajuda: parágrafos, passos numerados, listas com "-" e **negrito** (sem HTML vindo da IA) */
export const HelpText: React.FC<{ text: string }> = ({ text }) => (
  <div className="space-y-1.5">
    {text.split('\n').map((raw, i) => {
      const line = raw.trim();
      if (!line) return null;
      const item = /^(\d+[.)]|[-•*])\s+(.*)$/.exec(line);
      if (!item) return <p key={i}>{inline(line.replace(/^#+\s*/, ''))}</p>;
      const numbered = /^\d/.test(item[1]);
      return (
        <div key={i} className={`flex gap-2 ${raw.startsWith('  ') ? 'pl-5' : ''}`}>
          <span className={`shrink-0 ${numbered ? 'w-5 text-right font-semibold text-nibo-blue' : 'w-5 text-right text-slate-400'}`}>{numbered ? item[1].replace(')', '.') : '•'}</span>
          <span className="min-w-0">{inline(item[2])}</span>
        </div>
      );
    })}
  </div>
);
