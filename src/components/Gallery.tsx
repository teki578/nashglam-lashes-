import React from 'react';
import { Instagram } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { SectionHeading } from './ui';
import photo1 from '../assets/images/lash_clean_kit_carousel_1.webp';
import photo2 from '../assets/images/lash_clean_kit_carousel_2.webp';
import photo3 from '../assets/images/lash_client_1.webp';
import photo4 from '../assets/images/lash_client_2.webp';
import photo5 from '../assets/images/lash_client_3.webp';
import photo6 from '../assets/images/lash_client_5.webp';
import photo7 from '../assets/images/lash_client_4.webp';

export const INSTAGRAM_URL = 'https://www.instagram.com/nashglam.lashes/';

// The first photo is shown large on bigger screens.
const PHOTOS = [photo1, photo3, photo2, photo5, photo4, photo6, photo7];

export default function Gallery({ isDarkMode }: { isDarkMode: boolean }) {
  const { t } = useLanguage();
  const g = t.gallery;
  return (
    <div className="space-y-8">
      <SectionHeading title={g.title} subtitle={g.subtitle} isDarkMode={isDarkMode} />
      <div className="grid grid-cols-2 md:grid-cols-5 auto-rows-[11rem] sm:auto-rows-[15rem] gap-3">
        {PHOTOS.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={`${g.alt} (${i + 1})`}
            loading="lazy"
            className={`w-full h-full object-cover rounded-xl ${i === 0 ? 'col-span-2 row-span-2' : ''}`}
          />
        ))}
      </div>
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="mx-auto w-fit flex items-center gap-2 text-sm font-semibold hover:text-pink-500">
        <Instagram className="w-4 h-4 text-pink-500" aria-hidden /> {g.more}
      </a>
    </div>
  );
}
