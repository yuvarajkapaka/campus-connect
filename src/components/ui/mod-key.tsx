"use client";

import { useEffect, useState } from "react";
import { Kbd } from "./kbd";

/** ⌘ on a Mac, Ctrl everywhere else. */
export function ModKey() {
  const [mac, setMac] = useState(false);
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
  }, []);
  return <Kbd>{mac ? "⌘" : "Ctrl"}</Kbd>;
}
