// Remove saturated export-key remnants only. Ivory cloth, warm skin and
// tarnished bronze stay intact; source PNGs are preserved unchanged.
export const marieMatte=(r,g,b)=>r>160&&r>g*2.4&&b<90||r>170&&g>130&&b<75&&Math.min(r,g)>b*2.8;
