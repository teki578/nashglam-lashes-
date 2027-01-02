/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface BeautyFaqsProps {
  isDarkMode?: boolean;
}

export default function BeautyFaqs({ isDarkMode = false }: BeautyFaqsProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const { t } = useLanguage();
  const f = t.faqs;

  return (
    <div className={`transition-colors duration-300 border p-6 sm:p-8 rounded-2xl space-y-6 ${
      isDarkMode ? 'bg-stone-900 border-stone-800/80 text-stone-100 shadow-stone-950/20' : 'bg-[#f0ede6]/50 border-stone-200 text-stone-800'
    }`}>
      
      {/* Header */}
      <div className="text-center space-y-1.5 max-w-xl mx-auto">
        <h2 className={`font-serif text-2xl sm:text-3xl tracking-tight font-medium ${isDarkMode ? 'text-stone-50' : 'text-stone-900'}`}>
          {f.title}
        </h2>
      </div>

      {/* Accordion */}
      <div className="space-y-3.5 max-w-3xl mx-auto">
        {f.items.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className={`border rounded-xl overflow-hidden transition-all shadow-2xs ${
                isDarkMode 
                   ? 'bg-stone-950 border-stone-800/80 hover:border-stone-800' 
                   : 'bg-white border-stone-200/80 hover:border-stone-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full py-4.5 px-5 flex items-center justify-between text-left focus:outline-none cursor-pointer"
              >
                <span className={`font-serif text-[15px] sm:text-base font-semibold ${isDarkMode ? 'text-stone-200' : 'text-stone-900'}`}>
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-pink-600 shrink-0 transform transition-transform duration-300 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                  >
                    <div className={`px-5 pb-5 pt-1.5 text-sm leading-relaxed border-t ${
                      isDarkMode ? 'text-stone-300 border-stone-800' : 'text-stone-500 border-stone-100'
                    }`}>
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
