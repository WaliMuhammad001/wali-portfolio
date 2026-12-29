"use client";
import cfg from "../schedule.json";
import { useState, useEffect } from "react";
export const defaults = cfg.items.map((v, item) => ({
  ...v,
  item,
  version: 0,
  available: 1,
}));
export type Item = (typeof defaults)[number];
export type Identity = {
  portable: boolean;
  account: null | { id: string; email: string; name: string; staff: boolean };
};
export function useCatalog() {
  const [items, update] = useState(defaults),
    [fault, problem] = useState(""),
    [identity, identify] = useState<Identity>();
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const [me, cat] = await Promise.all(
          ["/api/me", "/api/catalog"].map(async (p) => {
            const res = await fetch(p, { cache: "no-store" });
            if (!res.ok) throw Error();
            return res.json();
          }),
        );
        if (live) {
          identify(me);
          update(cat);
          problem("");
        }
      } catch {
        if (live) problem("Live availability unavailable. Reload to retry.");
      }
    }
    load();
    return () => {
      live = false;
    };
  }, []);
  return { items, update, fault, identity };
}
export async function post(path: string, data: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-schedule": "1" },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.message || "Unable to save.");
  return result;
}
