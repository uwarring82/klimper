export const motifs = ['Mondnacht','Segelboot','Fuchs','Rakete','Blumen','Schloss'] as const

const ink = '#182e37', cream = '#fff1cb', gold = '#ffd16e', vermilion = '#f4794f'
const red = '#b74236', jade = '#78c6ae', sea = '#367e7c', ochre = '#d6873e'

function Sparkles({points}:{points:number[][]}) {
  return <g stroke="none">{points.map(([x,y,r],i)=>
    <g key={i} transform={`translate(${x} ${y}) scale(${r/5})`} fill={i%3===0?cream:gold}>
      {r<=1.5?<circle r="5"/>:<path d="M0-6Q.7-.7 4.7 0Q.7.7 0 6Q-.7.7-4.7 0Q-.7-.7 0-6Z"/>}
    </g>
  )}</g>
}

function Moon(){
  return <>
    <Sparkles points={[[15,38,5],[26,18,2.7],[33,8,1.3],[9,56,1],[49,5,1.1],[73,14,4],[96,25,5.5],[84,36,1.4],[66,38,7.5],[106,45,2.7],[103,59,1.2],[15,75,1.5],[33,91,3],[95,86,3.8],[73,94,1.2]]}/>
    <path d="M59 12C24 10 12 55 38 76C60 94 91 81 96 53C81 73 60 65 51 51C42 37 48 21 59 12Z" fill={gold}/>
    <path d="M55 14C21 19 18 68 56 79C67 82 80 78 88 68C66 79 42 68 39 45C37 31 44 19 55 14Z" fill={cream} stroke="none"/>
    <path d="M40 41Q44 46 48 40M44 43L46 46M41 43L40 45M51 53Q48 56 45 52" fill="none" strokeWidth="1.45"/>
    <ellipse cx="39" cy="50" rx="4" ry="2.5" stroke="none" fill={vermilion}/>
    <path d="M30 43q-1 16 11 25m-8-4 3 4m15-54-4 4m42 45-4 5m-4-1-3 5m-5-4-2 5m-5-5v4" stroke={ochre} strokeWidth="1" fill="none"/>
    <path d="M109 12 82 25l12-9-18 6" fill="none" stroke={gold} strokeWidth="1.15"/>
    <path fill={jade} d="M12 85Q16 76 25 78Q31 63 45 74Q57 69 62 81Q74 74 83 82Q94 76 107 85Z"/>
    <path fill={cream} d="M17 85Q22 80 28 81Q34 70 40 77L44 81Q53 74 58 85Z"/>
    <path d="M40 90h23m-8 4h15m4-4h10" stroke={gold} fill="none" strokeWidth="1.5"/>
  </>
}

function Boat(){
  return <>
    <Sparkles points={[[12,43,3.6],[23,21,5],[32,33,1.4],[86,12,1.4],[105,50,5],[98,60,1]]}/>
    <circle cx="87" cy="32" r="13" fill={gold}/>
    <path d="M87 14v-4m13 9 4-4m1 16h6M74 19l-4-4m28 30 3 3" stroke={gold} fill="none"/>
    <path d="M14 30q4-2 7 3q2-6 7-5m64 9q3-5 8-2q2-7 9-6M35 14q4-1 6 3q2-5 6-5" fill="none" stroke={cream} strokeWidth="1.6"/>
    <path fill={vermilion} d="M57 7C48 13 42 6 34 8L42 13L35 17C46 16 51 23 57 16Z"/>
    <path d="M57 6v67" stroke={gold} strokeWidth="2.6"/>
    <path fill={cream} d="M54 19Q28 39 18 63Q38 56 54 62Z"/>
    <path fill={jade} stroke="none" d="M50 25Q42 40 44 59L52 60Z"/>
    <path fill={cream} d="M60 13Q85 31 95 59Q76 56 60 62Q72 37 60 13Z"/>
    <path fill={vermilion} d="M66 24Q74 32 78 36L67 37ZM67 45L85 42L88 49L65 52Z" stroke="none"/>
    <path d="M15 66Q62 71 102 63L87 79H34Q23 77 15 66Z" fill={vermilion}/>
    <path d="M24 71Q60 76 95 69" stroke={gold} strokeWidth="2" fill="none"/>
    {[41,55,69,83].map(x=><circle key={x} cx={x} cy="75" r="1.65" fill={ink} stroke="none"/>)}
    <path fill={jade} d="M7 79Q18 85 29 77Q40 85 50 77Q61 85 70 77Q80 85 91 77Q103 85 115 77Q104 95 91 84Q81 92 70 84Q60 92 50 84Q38 92 29 84Q17 92 7 79Z"/>
    <path stroke={cream} fill="none" d="M26 92q9 5 18-1q8 6 17 0q8 6 17 0q7 4 14 0"/>
  </>
}

function Fox(){
  return <>
    <Sparkles points={[[17,37,5],[30,12,2.4],[25,24,1],[48,7,1.5],[62,11,3.5],[95,17,5.5],[100,39,1.4],[107,31,2.8],[21,64,1.1],[10,56,2.5]]}/>
    <path d="M33 87H21Q14 79 12 73Q20 73 24 80Q22 72 26 66Q31 73 29 81L37 76ZM87 85L98 72L97 81Q103 72 112 72Q110 81 99 86Z" fill={jade}/>
    <path d="M76 83C98 89 105 63 93 47C92 56 83 55 80 63C75 48 62 46 52 50Q39 61 43 82Z" fill={red}/>
    <path d="M50 46Q30 69 39 86H78Q87 62 66 44Z" fill={vermilion}/>
    <path fill={cream} d="M53 51Q41 61 47 75L50 71L57 85Q71 68 62 50Z"/>
    <path fill={vermilion} d="M29 36L32 10Q44 14 52 23Q61 21 67 24Q75 15 85 13L83 38L89 46L83 45L86 50Q73 51 57 63Q38 49 24 47L29 43L23 43Z"/>
    <path fill={red} d="M34 30L36 18L46 26ZM71 27L81 20L79 33Z" stroke="none"/>
    <path fill={cream} d="M28 42Q40 29 56 53Q74 30 85 45L80 45L83 48Q71 49 57 61Q41 50 29 46L34 44Z" stroke="none"/>
    <path d="M38 40q4 5 9 0m18 1q4 5 9 0" fill="none" strokeWidth="2.2"/>
    <path d="M52 53q5-2 9 0q-4 8-9 0Z" fill={ink}/>
    <path d="m51 31 2 4m4-6v4m5-2-2 4" stroke={gold} fill="none"/>
    <path d="M101 43Q110 81 80 91Q45 101 21 85C45 70 70 84 80 66Q85 56 101 43Z" fill={vermilion}/>
    <path d="M101 43Q105 57 100 69L95 64L92 70L88 64L82 66Q90 52 101 43Z" fill={cream}/>
    <path d="M35 88Q67 96 85 80M74 79L80 75M59 84L67 82" stroke={gold} fill="none" strokeWidth="1.4"/>
    <path d="M13 90h13m67 0h13M42 97h29" fill="none" stroke={gold}/>
  </>
}

function Rocket(){
  return <>
    <Sparkles points={[[16,42,4.7],[29,54,1.2],[52,11,3.7],[82,7,1.4],[106,24,4.6],[107,49,1.3],[96,61,3.6],[76,85,5.2],[61,82,1],[47,93,3],[17,93,1.2]]}/>
    <g transform="translate(30 22) rotate(-23)">
      <circle r="10.5" fill={gold}/>
      <path d="M-9-4Q0 0 10-4M-6 6Q3 9 8 5" stroke={ochre} fill="none"/>
      <path d="M-10-2C-28-1-16 4 0 4S28-1 10-2" stroke={cream} strokeWidth="2.5" fill="none"/>
    </g>
    <path d="M19 66 7 74m52 1L41 91M42 40l-8 6m62 28-8 7" stroke={cream} fill="none" strokeWidth="1.3"/>
    <g transform="translate(65 45) rotate(44)">
      <path d="M-9 29Q-10 42 0 62Q10 43 9 29Z" fill={vermilion}/>
      <path d="M-5 27Q-7 36 0 51Q7 36 5 27Z" fill={gold} stroke="none"/>
      <path d="M-2 28 0 43 3 28" fill={cream} stroke="none"/>
      <path d="M-14 3Q-29 12-24 34L-10 21L10 21L24 34Q29 12 14 3Z" fill={vermilion}/>
      <path d="M-9 22v8H9v-8Z" fill={jade}/>
      <path d="M0-48Q-29-21-11 24H11Q29-21 0-48Z" fill={cream}/>
      <path d="M4-34Q21-3 3 23L10 23Q24-12 4-34Z" stroke="none" fill={jade}/>
      <path d="M-12-29Q-6-42 0-48Q8-40 12-29Z" fill={vermilion}/>
      <circle cy="-10" r="10" fill={gold}/><circle cy="-10" r="7" fill={sea}/>
      <path d="M-4-10q0-4 4-4" stroke={cream} strokeWidth="2" fill="none"/>
      <path d="M-13 18H13L11 24H-11Z" fill={vermilion}/>
      <path d="M0 5Q-4 17 0 32Q4 17 0 5Z" fill={red}/>
    </g>
  </>
}

function Flower({x,y,r,tone}:{x:number,y:number,r:number,tone:string}){
  return <g transform={`translate(${x} ${y}) scale(${r/15})`}>
    {Array.from({length:8},(_,i)=><path key={i} transform={`rotate(${i*45})`} d="M-1-2C-12-20 12-20 1-2Z" fill={tone} strokeWidth="1.2"/>)}
    <circle r="5.6" fill={tone===gold?red:gold}/>
    <path d="M-2-2h.1M2-1h.1M-1 2h.1" strokeWidth="1.6"/>
  </g>
}

function Flowers(){
  return <>
    <Sparkles points={[[10,38,3],[18,16,5.2],[38,11,1],[77,8,2.5],[104,17,4.4],[109,40,1.4],[17,79,1.3],[98,83,4.3],[34,91,2.8],[72,94,1]]}/>
    <path d="M64 94Q54 60 31 36M55 94L61 23M57 91L89 36M59 81Q48 68 20 57M60 76Q82 55 102 56" fill="none" stroke={jade} strokeWidth="3.1"/>
    <path fill={jade} d="M42 53Q23 57 14 45Q33 41 42 53ZM56 72Q39 68 41 44Q56 52 56 72ZM61 58Q56 44 75 35Q74 53 61 58ZM42 72Q24 77 17 64Q34 61 42 72ZM80 61Q86 46 109 50Q104 62 80 61ZM70 74Q80 59 98 68Q85 81 70 74Z"/>
    <path stroke={sea} d="M24 49 37 52M46 54 53 66M65 51 70 43M27 68 37 71M87 57l12-4M77 72 87 70" fill="none"/>
    <Flower x={60} y={24} r={20} tone={cream}/><Flower x={29} y={33} r={15} tone={vermilion}/><Flower x={90} y={32} r={16} tone={gold}/>
    <Flower x={72} y={57} r={11} tone={vermilion}/>
    <path fill={vermilion} d="M58 77L43 92L51 91L54 96L60 79L73 93L75 86L80 85L62 76Z"/>
    <path fill={vermilion} d="M59 77C31 51 23 90 59 78C90 93 91 57 59 77Z"/>
    <circle cx="59" cy="77" r="4.3" fill={gold}/>
  </>
}

function Castle(){
  return <>
    <Sparkles points={[[13,38,4],[28,19,4.2],[41,11,1.4],[80,11,3.6],[94,20,1.3],[108,29,5.4],[107,52,1.2],[12,64,1.2]]}/>
    <path d="M16 84Q8 79 12 71Q22 74 23 81Q21 65 32 63L89 70Q97 62 99 68Q102 74 97 80Q102 71 111 74Q108 84 104 85Z" fill={jade}/>
    <path d="M59 25V5" stroke={gold} strokeWidth="2"/>
    <path d="M60 6Q67 1 77 7L72 10L78 15Q69 11 60 15Z" fill={vermilion}/>
    <path fill={cream} d="M45 39H74V80H45Z"/>
    <path d="M44 39L59 14L76 39Z" fill={vermilion}/>
    <path fill={red} stroke="none" d="M59 17 62 38H73Z"/>
    <circle cx="59.5" cy="47" r="5.3" fill={gold}/>
    <path d="M59 44v3l3 2" fill="none"/>
    {[31,89].map(x=><g key={x} transform={`translate(${x} 0)`}>
      <path d="M-10 49H10V83H-10Z" fill={gold}/>
      <path d="M5 51H9V81H5Z" stroke="none" fill={ochre}/>
      <path d="M-13 50L0 27L13 50Z" fill={jade}/>
      <path d="M0 30 2 49H11Z" fill={sea} stroke="none"/>
      <circle cy="27" r="2.8" fill={gold}/>
      <path d="M-3 63V58Q0 52 3 58V63Z" fill={ink}/>
      <path d="M-9 67h5m5 5h4m-11 4h4" stroke={ochre}/>
    </g>)}
    <path fill={cream} d="M37 84V57H45V62H52V57H67V62H74V57H82V84Z"/>
    <path d="M50 84V76Q59 57 69 76V84Z" fill={vermilion}/>
    <path d="M59 70V83M45 68h-4M74 74h5" stroke={red}/>
    <path d="M8 87Q60 79 112 87M22 91H49M71 91H94M43 95h35" stroke={gold} strokeWidth="2" fill="none"/>
  </>
}

const designs = [Moon, Boat, Fox, Rocket, Flowers, Castle]
export default function Motif({index}:{index:number}){
  const Design = designs[index] ?? Moon
  return <svg viewBox="0 0 120 100" width="100%" height="100%" aria-hidden="true" focusable="false"
    stroke={ink} fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <Design/>
  </svg>
}
