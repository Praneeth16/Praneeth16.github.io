export function visit(n: number) {
  if(n<=6) return { layer:n-1, phase:'Prelude', pass:0 };
  if(n>42) return { layer:n-25, phase:'Coda', pass:0 };
  const pass=Math.floor((n-7)/12)+1;
  return { layer:6+(n-7)%12, phase:'Pass '+pass, pass };
}
