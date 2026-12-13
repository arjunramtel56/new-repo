"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export function Barcode({
  value,
  height = 40,
  width = 1.4,
  displayValue = true,
}: {
  value: string;
  height?: number;
  width?: number;
  displayValue?: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128",
        height,
        width,
        displayValue,
        fontSize: 11,
        margin: 0,
      });
    } catch {
      // A bad value must not break the print page.
    }
  }, [value, height, width, displayValue]);

  return <svg ref={ref} className="max-w-full" />;
}
