'use client';

import { useState } from "react";

interface RangeSliderProps {
  minVal?: number;
  maxVal?: number;
  onChange?: (min: number, max: number) => void;
}

export default function RangeSlider({ minVal = 1497, maxVal = 1550, onChange }: RangeSliderProps) {
  // Using lowercase 'number' is the standard TypeScript way for primitives.
  const [minYear, setMinYear] = useState<number>(minVal);
  const [maxYear, setMaxYear] = useState<number>(maxVal);

  const totalRange = maxVal - minVal;
  const leftPercentage = ((minYear - minVal) / totalRange) * 100;
  const widthPercentage = ((maxYear - minYear) / totalRange) * 100;

  // Extracted the thumb styling classes so the input tags are easier to read.
  // This styles both WebKit (Chrome/Safari) and Moz (Firefox) thumbs.
  const thumbClasses = `
    [&::-webkit-slider-thumb]:pointer-events-auto 
    [&::-webkit-slider-thumb]:appearance-none 
    [&::-webkit-slider-thumb]:h-5 
    [&::-webkit-slider-thumb]:w-5 
    [&::-webkit-slider-thumb]:rounded-full 
    [&::-webkit-slider-thumb]:bg-amber-500 
    [&::-webkit-slider-thumb]:cursor-pointer 
    [&::-webkit-slider-thumb]:shadow-md 
    [&::-webkit-slider-thumb]:border-2 
    [&::-webkit-slider-thumb]:border-slate-900
    [&::-webkit-slider-thumb]:transition-colors
    hover:[&::-webkit-slider-thumb]:bg-amber-400
    
    [&::-moz-range-thumb]:pointer-events-auto 
    [&::-moz-range-thumb]:appearance-none 
    [&::-moz-range-thumb]:h-5 
    [&::-moz-range-thumb]:w-5 
    [&::-moz-range-thumb]:rounded-full 
    [&::-moz-range-thumb]:bg-amber-500 
    [&::-moz-range-thumb]:cursor-pointer 
    [&::-moz-range-thumb]:shadow-md 
    [&::-moz-range-thumb]:border-2 
    [&::-moz-range-thumb]:border-slate-900
    [&::-moz-range-thumb]:transition-colors
    hover:[&::-moz-range-thumb]:bg-amber-400
  `;

  return (
    <div className="w-full max-w-2xl mx-auto my-4 p-5 flex flex-col gap-3 bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl">
      
      {/* Optional Top Label */}
      <div className="flex justify-between w-full px-1">
        <span className="text-xs font-bold tracking-widest text-slate-500 uppercase">Timeline</span>
        <span className="text-xs font-bold tracking-widest text-slate-400">{minYear} — {maxYear}</span>
      </div>

      <div className="flex items-center gap-4 w-full">
        {/* Min Label */}
        <p className="text-sm font-semibold text-slate-300 min-w-10 text-right">{minYear}</p>
        
        {/* The Track Container */}
        <div className="w-full h-2 bg-slate-800 rounded-full relative flex items-center shadow-inner">
          
          {/* Active Amber Track */}
          <div className="absolute h-full bg-amber-500 rounded-full pointer-events-none shadow-[0_0_10px_rgba(245,158,11,0.4)]" style={{
            left: `${leftPercentage}%`,
            width: `${widthPercentage}%`
          }}></div>

          {/* Min Slider */}
          <input 
            type="range"
            min={minVal}
            max={maxVal}
            value={minYear}
            onChange={(e) => {
              const newMin = Math.min(Number(e.target.value), maxYear - 1);
              setMinYear(newMin);
              onChange?.(newMin, maxYear);
            }} 
            className={`w-full absolute appearance-none bg-transparent pointer-events-none focus:outline-none z-10 ${thumbClasses}`} 
          />

          {/* Max Slider */}
          <input 
            type="range"
            min={minVal}
            max={maxVal}
            value={maxYear}
            onChange={(e) => {
              const newMax = Math.max(Number(e.target.value), minYear + 1);
              setMaxYear(newMax);
              onChange?.(minYear, newMax);
            }} 
            className={`w-full absolute appearance-none bg-transparent pointer-events-none focus:outline-none z-20 ${thumbClasses}`} 
          />
        </div>

        {/* Max Label */}
        <p className="text-sm font-semibold text-slate-300 min-w-10 text-left">{maxYear}</p>
      </div>
    </div>
  );
}