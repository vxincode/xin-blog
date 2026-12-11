"use client";

import { useEffect, useState } from "react";
import { ShimmeringText } from "@/components/shimmering-text";

/** 首屏简介：扫光一次后停住 */
export function HeroBio({ text }: { text: string }) {
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStopped(true), 2600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ShimmeringText
      text={text}
      duration={1.5}
      isStopped={stopped}
      className="font-mono text-sm text-balance"
    />
  );
}
