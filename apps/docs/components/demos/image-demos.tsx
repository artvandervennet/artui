'use client';

import { Image } from '@artui/registry';

const PEAK_SRC =
  'https://images.unsplash.com/photo-1505765050516-f72dcac9c60e?w=640&h=360&fit=crop';
const PEAK_BANNER_SRC =
  'https://images.unsplash.com/photo-1505765050516-f72dcac9c60e?w=640&h=160&fit=crop';

export function ImageUsageDemo() {
  return (
    <Image
      src={PEAK_SRC}
      alt="A snow-dusted mountain peak rising out of low clouds"
      width={320}
      height={180}
    />
  );
}

export function ImageDecorativeDemo() {
  return <Image src={PEAK_BANNER_SRC} decorative width={320} height={80} />;
}
