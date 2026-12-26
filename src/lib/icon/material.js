const gradient = (id, axis, stops) =>
  `<linearGradient id="${id}" ${axis}>${stops
    .map(([p, color]) => `<stop offset="${p}" stop-color="#${color}"/>`)
    .join('')}</linearGradient>`

const down = 'x2=".21" y2="1"'
export const paint = [
  gradient('glass', down, [
    [0, 'f2ffff'],
    [0.46, 'abebff'],
    [1, '448aff']
  ]),
  gradient('azure', down, [
    [0, '39d6ff'],
    [0.47, '1482fa'],
    [1, '1746c7']
  ]),
  gradient('cobalt', down, [
    [0, '258dff'],
    [0.55, '154cd9'],
    [1, '092e95']
  ]),
  gradient('lathe', '', [
    [0, '164dcc'],
    [0.2, '299eff'],
    [0.48, '126afb'],
    [0.86, '093ab5'],
    [1, '2395f9']
  ]),
  `<radialGradient id="orb" cx=".31" cy=".22" r=".8">
    <stop stop-color="#8bf4ff"/><stop offset=".4" stop-color="#179bff"/>
    <stop offset=".88" stop-color="#1046d1"/><stop offset="1" stop-color="#082e95"/>
  </radialGradient>`
].join('')

export const style = `
  .gem{stroke:#e3faff;stroke-width:1.1;stroke-linejoin:round;stroke-linecap:round}
  .draft{opacity:0;stroke:#1650c2;stroke-width:1.6;animation:blueprint 6.6s ease-in-out var(--entry,0s) both}
  @keyframes blueprint{0%,72%{opacity:1}100%{opacity:0}}
  .hiddenEdge{opacity:.36}
  .ink{stroke-dasharray:100 101;animation:pen var(--span) ease-in-out calc(var(--entry,0s) + var(--at)) both}
  @keyframes pen{from{stroke-dashoffset:100px;opacity:0}4%{opacity:1}to{stroke-dashoffset:0;opacity:1}}
  .guide{animation:guide 2.5s linear var(--entry,0s) both}
  @keyframes guide{0%,50%{opacity:.45}100%{opacity:0}}
  .project,.axis{animation:project 2.6s ease-in-out calc(var(--entry,0s) + 1.45s) both}
  @keyframes project{from{transform:var(--flat)}to{transform:var(--space)}}
  .axis{--flat:rotate(0deg);--space:rotate(-23deg)}
  .pour{animation:pour 2.5s ease-in-out calc(var(--entry,0s) + 4s) both}
  @keyframes pour{from{transform:translateY(98px)}to{transform:translateY(0)}}
  .bob{animation:bob 7s ease-in-out infinite}
  @keyframes bob{0%,100%{transform:translateY(1px)}50%{transform:translateY(-6px)}}
  .blink{animation:blink 5s ease-in-out infinite}
  @keyframes blink{0%,100%{opacity:.35}45%{opacity:1}}
  .scan{animation:scan 8s linear infinite}
  @keyframes scan{to{stroke-dashoffset:-100}}
  .turn{animation:turn 12s linear infinite}
  @keyframes turn{to{transform:rotate(360deg)}}`
