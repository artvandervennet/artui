'use client';

import { useEffect, useState } from 'react';

interface LandingSignatureProps {
  name: string;
  /** The year the page was built in: what the HTML says before the browser takes over. */
  builtIn: number;
}

/** The footer's signature. The page is built once, so the browser puts this year's date on it. */
export function LandingSignature({ name, builtIn }: LandingSignatureProps) {
  const [year, setYear] = useState(builtIn);
  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <p className="signature" data-year={String(year).slice(-2)} data-animate="">
      <span>
        Signed: {name}, {year}
      </span>
    </p>
  );
}
