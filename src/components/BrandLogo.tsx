"use client";

import { useState } from "react";
import { Coffee } from "lucide-react";

export default function BrandLogo() {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="brand-logo">
      {hasError ? (
        <Coffee size={28} strokeWidth={1.8} />
      ) : (
        <img
          src="/branding/antikor-logo.png"
          alt="Antikor Cafe 06"
          width={48}
          height={48}
          onError={() => setHasError(true)}
        />
      )}
    </div>
  );
}
