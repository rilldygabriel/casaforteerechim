export type GalleryPhoto = { slug: string; src: string; alt: string; className: string };

const FEATURED_PHOTOS = [
  [
    "1K2nC2CII-85vpnyWZPEAvo4Hrmdp3RcG",
    "horizontal"
  ],
  [
    "1JR7bPBGl8ptigxECkexujN56YtdwMebw",
    "horizontal"
  ],
  [
    "1Mma55B5RZZ5CAlMWr17lGWYf7IzezmXh",
    "vertical"
  ],
  [
    "188QJjwPQQ9wl30_F9jaA0nMJyBaajpGw",
    "horizontal"
  ],
  [
    "17AGqvrTDPye7zg2PN7IqXPVy0z2Vj1bs",
    "horizontal"
  ],
  [
    "1gXIGE0dJrj1nSahF0M2fA-EOXsumUlLj",
    "vertical"
  ],
  [
    "1DjZv87HUMQ3aZ39zfD1LzaP8SuIqldaq",
    "horizontal"
  ],
  [
    "142_IfB2MphEQ3Os0PorjDiYnfIp1RLPC",
    "horizontal"
  ],
  [
    "1I6GpIqBTJZ_p6J485Vt6um4oZfZ7r_c0",
    "horizontal"
  ],
  [
    "1jeebPhZNCFQbuH6tarS-MvdmGWaWBbeS",
    "vertical"
  ],
  [
    "14W5p46fCC2bNX82i7i1EVrnLRA3d8z_U",
    "horizontal"
  ],
  [
    "1GT7yyPvCKNtEBLMZbqTrFybNUV0D1V1M",
    "vertical"
  ],
  [
    "1cguEfkTFquMQPNxqFxyZdYLwSL3YYMdY",
    "horizontal"
  ],
  [
    "121AEBXjlBwaExmQ1daYvtsMHWg413-0K",
    "vertical"
  ],
  [
    "1sAlCkpWyYcFZh5D6Oh4qVZVvDpOtpQEI",
    "horizontal"
  ],
  [
    "1orDgLROMqtUdTepq5tTE4dNgxr2ZoCOa",
    "horizontal"
  ],
  [
    "1XucRWeCubCZL90F_vtznnZKgA_GH1Fsq",
    "horizontal"
  ],
  [
    "1tvIxSlm5WtrIkeCpg_lCl44lvGinkMVu",
    "horizontal"
  ],
  [
    "1LhTdlyu4_sEA9V5OI0QuydN-7VyA2W7d",
    "horizontal"
  ],
  [
    "1TNOwJN5R22D_zzD8oyVyPjAG8MDqfHV4",
    "horizontal"
  ]
] as const;

export const GALLERY_PHOTOS: GalleryPhoto[] = FEATURED_PHOTOS.map(([id, orientation], index) => ({
  slug: `culto-de-domingo-29-11-foto-${String(index + 1).padStart(2, "0")}`,
  src: `https://lh3.googleusercontent.com/d/${id}=w1400`,
  alt: `Momento do Culto de Domingo na Casa em 29 de novembro — foto ${String(index + 1).padStart(2, "0")}`,
  className: orientation === "vertical" ? "home-gallery-tall" : "home-gallery-wide",
}));

export function getGalleryPhoto(slug: string) { return GALLERY_PHOTOS.find(photo => photo.slug === slug); }
export function getPhotoHref(slug: string) { return `/fotos/${slug}`; }
