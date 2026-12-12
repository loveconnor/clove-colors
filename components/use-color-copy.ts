import { useEffect, useState } from "react";

export function useColorCopy() {
  const [copied, setCopied] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy(hex: string, key = hex) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(key);
      setError(false);
    } catch {
      setCopied("");
      setError(true);
    }
  }

  return { copy, copied, error };
}
