"use client";

import React from "react";

export function PublicSkeleton() {
  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10">
      <div className="mx-auto max-w-xl space-y-5 animate-pulse">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col items-center">
          <div className="h-24 w-24 rounded-full bg-slate-800" />
          <div className="mt-4 h-6 w-48 rounded-lg bg-slate-800" />
          <div className="mt-2 h-4 w-64 rounded-lg bg-slate-800/80" />
          <div className="mt-3 h-12 w-full max-w-md rounded-2xl bg-slate-800/60" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-16 w-full rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
