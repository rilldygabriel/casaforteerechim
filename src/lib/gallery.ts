export type GalleryPhoto = { slug: string; src: string; alt: string; className: string };

const FEATURED_PHOTOS = [
  ["1D-G1y0o7Bq2mx6vhFIloEM9b38uR-gqD", "horizontal"],
  ["1vwqyWvqCZggjc6vrwArF8UCVasYLAr64", "horizontal"],
  ["1Rm_dyOabeMVcAYlkPiMdBEs4XFn48zHj", "vertical"],
  ["1wi68MTz9Gr8uplk1yLnfbqKUpSkeGo7s", "horizontal"],
  ["14dm-LvchrrJO4c83ghOPGLoj7pwvvt6E", "horizontal"],
  ["11DSQKyVNMXbx5NO94RflNZZYRNysAZce", "vertical"],
  ["1JNiTM2o1DI1Q9USzKENK1AQxVTDsF0yG", "horizontal"],
  ["1inJZTlAyt4jWLLrg90HwKwDAcv-vpZjW", "vertical"],
  ["1xDb03o71uvtifJkrVUXXn1qbmLqoNXTT", "horizontal"],
  ["10Fszn89xMTtyFEBTfE7JyLtLktFjMuFS", "vertical"],
  ["1NU2cNLxDO0a_acpptOY8WECx65UHR_xe", "horizontal"],
  ["1Z4qqBVZ3RD6B4EcFARL0ArgBNee00RiX", "horizontal"],
  ["1ScHqRzFgHmizrN1Ye_Ae-DZfzXXRW2uq", "vertical"],
  ["1Msb5vdlcvPUHZocT01zKdwseVJQQWq-E", "horizontal"],
  ["16P06TEhPBHBd48QI44K6rnRcksTbeZvN", "horizontal"],
  ["1JOTB0BnMAPuBUneeQHy-3c0mVmMrNqSQ", "horizontal"],
  ["17ngk3YE7lcbPHQAqJnmBeXYw4dEFPFSy", "horizontal"],
  ["1W_gYp6nUhQQ0BSJXOxdEWZs6YcDetEKf", "vertical"],
  ["1OFnQYz8AF-odnZGW9xjTUkVK1_nhBuuL", "vertical"],
  ["1BBPXVJGCvXDehLx6JVfG9hqKP_GdXXTF", "horizontal"],
] as const;

export const GALLERY_PHOTOS: GalleryPhoto[] = FEATURED_PHOTOS.map(([id, orientation], index) => ({
  slug: `culto-de-domingo-06-12-foto-${String(index + 1).padStart(2, "0")}`,
  src: `https://lh3.googleusercontent.com/d/${id}=w1400`,
  alt: `Momento do Culto de Domingo na Casa em 6 de dezembro — foto ${String(index + 1).padStart(2, "0")}`,
  className: orientation === "vertical" ? "home-gallery-tall" : "home-gallery-wide",
}));

export function getGalleryPhoto(slug: string) { return GALLERY_PHOTOS.find(photo => photo.slug === slug); }
export function getPhotoHref(slug: string) { return `/fotos/${slug}`; }
