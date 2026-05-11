import { useState, useEffect, useRef } from "react";

const HOST_PASSWORD = "4A$Welcome";

const PURPLE = "#b07fb0";
const PURPLE_DARK = "#2a1a2e";
const PURPLE_MID = "#7a4a7a";
const PURPLE_LIGHT = "#f0e8f0";
const PURPLE_SOFT = "#e8d8e8";
const GOLD = "#e8c07e";
const WHITE = "#ffffff";

const AVATAR_COLORS = ["#b07fb0","#e8c07e","#7eb5e8","#e87e7e","#7ec8a0","#e8a07e","#9a7ee8","#7ed8d0","#d4a0e0","#a0c860"];

const QUESTIONS = [
  { id:1, text:"Where are you based?", sub:"Click your state on the map to drop your pin!", type:"map" },
  { id:2, text:"Where did you go to school?", sub:"Type the name of your school.", type:"text", placeholder:"e.g. NYU, Michigan State…" },
  { id:3, text:"What was your major?", sub:"Did you study advertising/marketing, or did you stumble into this industry?", type:"text", placeholder:"e.g. Communications, Fine Art…" },
  { id:4, text:"How long at your current agency?", sub:"Pick the option that fits — bars grow as people answer!", type:"number" },
  { id:5, text:"What's your role?", sub:"Type your current title or role.", type:"text", placeholder:"e.g. Account Manager, Art Director…" },
  { id:6, text:"First agency or bounced around?", sub:"Pick the side that fits you best.", type:"choice", choices:["First agency 🎉","Bounced around 🏀"] },
  { id:7, text:"What clients are you working with?", sub:"Share your current client roster.", type:"text", placeholder:"e.g. Nike, Local startup…" },
];

const TILE_MAP = {
  ME:[10,0],
  VT:[9,1], NH:[10,1],
  WA:[0,2], ID:[1,2], MT:[2,2], ND:[3,2], MN:[4,2], WI:[5,2], IL:[6,2], MI:[7,2], NY:[9,2], MA:[10,2],
  OR:[0,3], NV:[1,3], WY:[2,3], SD:[3,3], IA:[4,3], IN:[6,3], OH:[7,3], PA:[8,3], NJ:[9,3], CT:[10,3],
  CA:[0,4], UT:[1,4], CO:[2,4], NE:[3,4], MO:[4,4], KY:[5,4], WV:[7,4], VA:[8,4], MD:[9,4], RI:[10,4],
  AZ:[1,5], NM:[2,5], KS:[3,5], AR:[4,5], TN:[5,5], NC:[7,5], SC:[8,5], DE:[9,5],
  OK:[3,6], LA:[4,6], MS:[5,6], AL:[6,6], GA:[7,6],
  AK:[0,7], HI:[1,7], TX:[3,7], FL:[7,7],
};

const CELL = 56;
const GAP = 4;
const MAP_W = 11*CELL + 10*GAP;
const MAP_H = 8*CELL + 7*GAP;

function Avatar({ color, name, size=40, ring=true }) {
  const i = (name||"?").split(" ").map(w=>w[0]||"").join("").toUpperCase().slice(0,2)||"?";
  return (
    <div style={{width:size,height:size,borderRadius:"50%",background:color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*.34,fontWeight:700,color:"#fff",flexShrink:0,border:ring?`2px solid ${WHITE}`:"none",boxShadow:ring?"0 2px 6px rgba(0,0,0,0.15)":"none"}}>{i}</div>
  );
}

function Curl({ style }) {
  return (
    <svg viewBox="0 0 200 80" style={{position:"absolute",pointerEvents:"none",...style}}>
      <path d="M10 65 Q40 5 80 45 Q120 85 160 15 Q185 -5 195 20" stroke={GOLD} strokeWidth="7" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

// === Visualization helpers (used in both game and dashboard) ===

function MapViz({ qid, users, mySelection, onSelect, hoveredState, onHover, cellSize=CELL }) {
  const interactive = !!onSelect;
  const w = 11*cellSize + 10*GAP;
  const h = 8*cellSize + 7*GAP;
  return (
    <svg viewBox={`-10 -10 ${w+20} ${h+20}`} style={{width:"100%",display:"block"}}>
      {Object.entries(TILE_MAP).map(([id,[col,row]]) => {
        const x = col*(cellSize+GAP);
        const y = row*(cellSize+GAP);
        const pinners = users.filter(u => u.answers?.[qid] === id);
        const isMine = mySelection === id;
        const isHov = hoveredState === id;
        const hasPins = pinners.length > 0;
        let fill = "#fafafa", stroke = PURPLE_SOFT;
        if (isMine) { fill = PURPLE; stroke = PURPLE; }
        else if (hasPins) { fill = PURPLE_LIGHT; stroke = PURPLE; }
        else if (isHov) { fill = PURPLE_SOFT; stroke = PURPLE_MID; }
        const labelY = y + cellSize - 10;
        return (
          <g key={id} onClick={interactive ? () => onSelect(id) : undefined} onMouseEnter={interactive && onHover ? () => onHover(id) : undefined} onMouseLeave={interactive && onHover ? () => onHover("") : undefined} style={{cursor:interactive?"pointer":"default"}}>
            <rect x={x} y={y} width={cellSize} height={cellSize} rx={10} fill={fill} stroke={stroke} strokeWidth={1.5} style={{transition:"fill .15s"}}/>
            <text x={x+cellSize/2} y={labelY} textAnchor="middle" fontSize={cellSize*.2} fontWeight={700} fill={isMine?WHITE:PURPLE_DARK} fontFamily="Manrope,sans-serif" style={{pointerEvents:"none",userSelect:"none"}}>{id}</text>
            {pinners.slice(0,4).map((u,i) => {
              const total = Math.min(pinners.length,4);
              const r = cellSize*.18;
              const offset = (i - (total-1)/2) * (r*2.3);
              return (
                <g key={u.id} transform={`translate(${x+cellSize/2+offset},${y+cellSize*0.32})`} style={{pointerEvents:"none"}}>
                  <circle r={r} fill={u.color} stroke={WHITE} strokeWidth={1.5}/>
                  <text textAnchor="middle" dy={r*0.32} fontSize={r*0.9} fontWeight={700} fill={WHITE} fontFamily="Manrope,sans-serif">{(u.name||"?")[0].toUpperCase()}</text>
                </g>
              );
            })}
            {pinners.length > 4 && (
              <text x={x+cellSize-8} y={y+12} textAnchor="end" fontSize={9} fontWeight={700} fill={PURPLE_DARK}>+{pinners.length-4}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function NumberViz({ qid, users, myVal, onSelect, compact=false }) {
  const interactive = !!onSelect;
  return (
    <div style={{display:"flex",gap:compact?8:14,alignItems:"flex-end",minHeight:compact?180:280,padding:"1rem 0 0"}}>
      {["1","2","3","4","5+"].map(b => {
        const voters = users.filter(u => u.answers?.[qid] === b);
        const isMine = myVal === b;
        return (
          <div key={b} onClick={interactive ? () => onSelect(b) : undefined} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",cursor:interactive?"pointer":"default"}}>
            <div style={{width:"100%",background:voters.length>0?PURPLE:PURPLE_LIGHT,borderRadius:"12px 12px 0 0",border:isMine?`3px solid ${GOLD}`:"3px solid transparent",display:"flex",flexDirection:"column-reverse",padding:compact?5:8,gap:compact?4:6,minHeight:compact?40:50,transition:"all .3s",alignItems:"center"}}>
              {voters.map(u => (
                <div key={u.id} style={{display:"flex",alignItems:"center",gap:6,background:"rgba(255,255,255,.95)",borderRadius:20,padding:"3px 9px 3px 3px",width:"fit-content",maxWidth:"100%"}}>
                  <Avatar color={u.color} name={u.name} size={compact?20:24}/>
                  <span style={{fontSize:compact?10:11,fontWeight:600,color:PURPLE_DARK,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{u.name}</span>
                </div>
              ))}
            </div>
            <div style={{width:"100%",height:compact?4:6,background:PURPLE_DARK,borderRadius:"0 0 4px 4px"}}/>
            <div style={{fontSize:compact?16:22,fontWeight:800,color:PURPLE_DARK,marginTop:compact?6:10}}>{b}</div>
            <div style={{fontSize:11,color:PURPLE_MID,fontWeight:600}}>{voters.length}</div>
          </div>
        );
      })}
    </div>
  );
}

function ChoiceViz({ q, users, myVal, onSelect, compact=false }) {
  const interactive = !!onSelect;
  return (
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
      {q.choices.map((c,idx) => {
        const voters = users.filter(u => u.answers?.[q.id] === c);
        const isMine = myVal === c;
        const bg = idx === 0 ? PURPLE : GOLD;
        const bgLight = idx === 0 ? PURPLE_LIGHT : "#fdf3dc";
        return (
          <div key={c} onClick={interactive ? () => onSelect(c) : undefined} style={{background:voters.length>0?bgLight:"#fafafa",borderRadius:14,padding:compact?"1rem":"1.2rem",cursor:interactive?"pointer":"default",border:isMine?`3px solid ${bg}`:`3px solid transparent`,minHeight:compact?160:240,transition:"all .2s"}}>
            <div style={{fontSize:compact?15:18,fontWeight:800,color:PURPLE_DARK,marginBottom:compact?".5rem":".8rem",textAlign:"center"}}>{c}</div>
            <div style={{textAlign:"center",fontSize:compact?28:36,fontWeight:800,color:bg,marginBottom:compact?".7rem":"1rem"}}>{voters.length}</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6,justifyContent:"center"}}>
              {voters.map(u => (
                <div key={u.id} style={{display:"flex",alignItems:"center",gap:6,background:WHITE,borderRadius:20,padding:"3px 10px 3px 3px",border:`1px solid ${PURPLE_LIGHT}`}}>
                  <Avatar color={u.color} name={u.name} size={compact?20:24}/>
                  <span style={{fontSize:compact?10:11,fontWeight:600,color:PURPLE_DARK}}>{u.name}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TextViz({ qid, users, myId }) {
  if (users.length === 0) return (
    <div style={{textAlign:"center",padding:"2rem 1rem",background:"#fafafa",borderRadius:12}}>
      <div style={{fontSize:28,marginBottom:8}}>✏️</div>
      <div style={{fontSize:13,color:"#9a7a9a"}}>No responses yet</div>
    </div>
  );
  return (
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:12}}>
      {users.map(u=>(
        <div key={u.id} style={{background:u.id===myId?PURPLE_LIGHT:"#fafafa",borderRadius:12,padding:"12px 14px",border:`1px solid ${u.id===myId?PURPLE:PURPLE_LIGHT}`}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
            <Avatar color={u.color} name={u.name} size={28}/>
            <span style={{fontSize:12,fontWeight:700,color:PURPLE_MID}}>{u.name}{u.id===myId&&" (you)"}</span>
          </div>
          <div style={{fontSize:14,fontWeight:600,color:PURPLE_DARK,lineHeight:1.4,wordBreak:"break-word"}}>{u.answers[qid]}</div>
        </div>
      ))}
    </div>
  );
}

// === Main App ===

export default function App() {
  const [screen, setScreen] = useState("setup");
  const [showSummary, setShowSummary] = useState(false);
  const [myName, setMyName] = useState("");
  const [myColor, setMyColor] = useState(AVATAR_COLORS[0]);
  const [wantHost, setWantHost] = useState(false);
  const [hostKey, setHostKey] = useState("");
  const [hostKeyError, setHostKeyError] = useState("");
  const [myId] = useState(()=>"u_"+Math.random().toString(36).slice(2,9));
  const [myAnswers, setMyAnswers] = useState({});
  const [allUsers, setAllUsers] = useState([]);
  const [sessionState, setSessionState] = useState({ currentQ:0, hostId:null });
  const [draft, setDraft] = useState("");
  const [mapState, setMapState] = useState("");
  const [numVal, setNumVal] = useState("");
  const [choiceVal, setChoiceVal] = useState("");
  const [loading, setLoading] = useState(false);
  const [hoveredState, setHoveredState] = useState("");
  const pollRef = useRef(null);
  const debounceRef = useRef(null);
  const lastQRef = useRef(-1);

  const currentQ = sessionState.currentQ;
  const q = QUESTIONS[currentQ];
  const amHost = sessionState.hostId === myId;
  const hostUser = allUsers.find(u => u.id === sessionState.hostId);
  const myDisplayName = myName.trim()||"You";

  async function loadAll() {
    try {
      const r = await window.storage.list("inh4_user_", true);
      if (r) {
        const users = [];
        for (const key of r.keys) {
          try {
            const d = await window.storage.get(key, true);
            if (d) users.push(JSON.parse(d.value));
          } catch(e){}
        }
        setAllUsers(users);
      }
    } catch(e){}
    try {
      const s = await window.storage.get("inh4_session", true);
      if (s) setSessionState(JSON.parse(s.value));
    } catch(e){}
  }

  async function saveMe(answers) {
    const payload = { id:myId, name:myName.trim()||"Guest", color:myColor, answers };
    try { await window.storage.set("inh4_user_"+myId, JSON.stringify(payload), true); } catch(e){}
  }

  useEffect(() => {
    if (lastQRef.current !== currentQ && q) {
      lastQRef.current = currentQ;
      const prev = myAnswers[q.id] || "";
      if (q.type === "text") setDraft(prev);
      else if (q.type === "map") setMapState(prev);
      else if (q.type === "number") setNumVal(prev);
      else if (q.type === "choice") setChoiceVal(prev);
    }
  }, [currentQ, q, myAnswers]);

  useEffect(() => {
    if (screen === "game" || screen === "done") {
      loadAll();
      pollRef.current = setInterval(loadAll, 2000);
      return () => clearInterval(pollRef.current);
    }
  }, [screen]);

  useEffect(() => {
    if (screen !== "game" || !q || q.type !== "text") return;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const updated = { ...myAnswers, [q.id]: draft };
      setMyAnswers(updated);
      saveMe(updated);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [draft]);

  async function saveNow(qid, value) {
    const updated = { ...myAnswers, [qid]: value };
    setMyAnswers(updated);
    await saveMe(updated);
  }

  async function handleJoin() {
    if (!myName.trim()) return;
    if (wantHost && hostKey !== HOST_PASSWORD) {
      setHostKeyError("Incorrect host key. Please try again.");
      return;
    }
    setLoading(true);
    const payload = { id:myId, name:myName.trim(), color:myColor, answers:{} };
    try { await window.storage.set("inh4_user_"+myId, JSON.stringify(payload), true); } catch(e){}
    if (wantHost) {
      const sess = { currentQ:0, hostId:myId };
      setSessionState(sess);
      try { await window.storage.set("inh4_session", JSON.stringify(sess), true); } catch(e){}
    } else {
      await loadAll();
    }
    setLoading(false);
    setScreen("game");
  }

  async function hostAdvance(delta) {
    if (!amHost) return;
    const next = currentQ + delta;
    if (next < 0) return;
    if (next >= QUESTIONS.length) {
      setScreen("done");
      return;
    }
    const sess = { ...sessionState, currentQ: next };
    setSessionState(sess);
    try { await window.storage.set("inh4_session", JSON.stringify(sess), true); } catch(e){}
  }

  const answeredUsers = allUsers.filter(u => u.answers && u.answers[q?.id] && String(u.answers[q?.id]).trim());

  // === SETUP SCREEN ===
  if (screen === "setup") return (
    <div style={{minHeight:680,background:"linear-gradient(135deg,#f5eef8 0%,#fdfbfe 60%,#fef9f0 100%)",display:"flex",alignItems:"center",justifyContent:"center",padding:"2rem",position:"relative",overflow:"hidden",fontFamily:"Manrope,system-ui,sans-serif"}}>
      <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
      <Curl style={{top:20,right:30,width:200,height:80,opacity:.6}}/>
      <Curl style={{bottom:10,left:10,width:160,height:60,opacity:.4,transform:"scaleX(-1)"}}/>
      <div style={{background:WHITE,borderRadius:20,boxShadow:"0 4px 40px rgba(176,127,176,0.12)",padding:"2.2rem 2.5rem",maxWidth:420,width:"100%",position:"relative",zIndex:2}}>
        <h1 style={{color:PURPLE,fontSize:30,fontWeight:800,margin:"0 0 .3rem",lineHeight:1.2}}>Welcome! 👋</h1>
        <p style={{color:"#9a7a9a",fontSize:14,margin:"0 0 1.5rem"}}>Set up your avatar to join the session.</p>

        <label style={{fontSize:11,fontWeight:700,color:"#9a7a9a",letterSpacing:2,textTransform:"uppercase"}}>Your Name</label>
        <input value={myName} onChange={e=>setMyName(e.target.value)} placeholder="First name + last initial" style={{display:"block",width:"100%",margin:"6px 0 1.2rem",padding:"11px 14px",borderRadius:10,border:`1.5px solid ${myName.trim()?"#c8a0c8":PURPLE_LIGHT}`,fontSize:15,boxSizing:"border-box",fontFamily:"inherit",outline:"none",color:PURPLE_DARK}}/>

        <label style={{fontSize:11,fontWeight:700,color:"#9a7a9a",letterSpacing:2,textTransform:"uppercase"}}>Avatar Color</label>
        <div style={{display:"flex",gap:8,margin:"8px 0 1.2rem",flexWrap:"wrap"}}>
          {AVATAR_COLORS.map(c=>(
            <div key={c} onClick={()=>setMyColor(c)} style={{width:34,height:34,borderRadius:"50%",background:c,cursor:"pointer",outline:myColor===c?`3px solid ${PURPLE_DARK}`:"3px solid transparent",outlineOffset:2,transition:"outline .15s"}}/>
          ))}
        </div>

        <label style={{display:"flex",alignItems:"center",gap:10,padding:"12px 14px",background:wantHost?PURPLE_LIGHT:"#f8f4f8",borderRadius:10,border:`1.5px solid ${wantHost?PURPLE:"transparent"}`,cursor:"pointer",marginBottom:wantHost?".8rem":"1.2rem",transition:"all .15s"}}>
          <input type="checkbox" checked={wantHost} onChange={e=>{setWantHost(e.target.checked);setHostKeyError("");}} style={{accentColor:PURPLE,width:18,height:18}}/>
          <div>
            <div style={{fontWeight:700,fontSize:14,color:PURPLE_DARK}}>I'm the host 🎙️</div>
            <div style={{fontSize:12,color:PURPLE_MID}}>I'll control which question everyone sees</div>
          </div>
        </label>

        {wantHost && (
          <div style={{marginBottom:"1.2rem"}}>
            <label style={{fontSize:11,fontWeight:700,color:"#9a7a9a",letterSpacing:2,textTransform:"uppercase"}}>Host Key 🔒</label>
            <input type="password" value={hostKey} onChange={e=>{setHostKey(e.target.value);setHostKeyError("");}} placeholder="Enter host password" style={{display:"block",width:"100%",margin:"6px 0 0",padding:"11px 14px",borderRadius:10,border:`1.5px solid ${hostKeyError?"#e87e7e":PURPLE_LIGHT}`,fontSize:15,boxSizing:"border-box",fontFamily:"inherit",outline:"none",color:PURPLE_DARK}}/>
            {hostKeyError && <div style={{color:"#e87e7e",fontSize:12,marginTop:6,fontWeight:600}}>⚠ {hostKeyError}</div>}
          </div>
        )}

        <div style={{display:"flex",alignItems:"center",gap:12,background:PURPLE_LIGHT,borderRadius:12,padding:"12px 14px",marginBottom:"1.2rem"}}>
          <Avatar color={myColor} name={myName||"You"} size={44}/>
          <div>
            <div style={{fontWeight:700,color:PURPLE_DARK,fontSize:16}}>{myName||"Your Name"} {wantHost&&"🎙️"}</div>
            <div style={{fontSize:12,color:PURPLE_MID}}>{wantHost?"Joining as host":"Ready to join"}</div>
          </div>
        </div>

        <button onClick={handleJoin} disabled={!myName.trim()||loading} style={{width:"100%",padding:"13px",borderRadius:10,background:myName.trim()?PURPLE:"#d4b8d4",color:"#fff",fontWeight:700,fontSize:15,border:"none",cursor:myName.trim()?"pointer":"default",fontFamily:"inherit"}}>
          {loading?"Joining…":"Join Session →"}
        </button>
      </div>
    </div>
  );

  // === DASHBOARD (also used as "done" screen) ===
  const showingDashboard = showSummary || screen === "done";
  if (showingDashboard) return (
    <div style={{minHeight:780,background:"linear-gradient(160deg,#f5eef8 0%,#fdfbfe 50%,#fef9f0 100%)",fontFamily:"Manrope,system-ui,sans-serif",position:"relative",overflow:"hidden",paddingBottom:"2rem"}}>
      <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
      <Curl style={{top:0,right:0,width:180,height:70,opacity:.4}}/>

      {/* Header */}
      <div style={{position:"sticky",top:0,background:"rgba(250,248,251,0.95)",backdropFilter:"blur(8px)",padding:"1rem 1.5rem",borderBottom:`1px solid ${PURPLE_LIGHT}`,zIndex:10,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:800,color:PURPLE_DARK,margin:0}}>{screen==="done"?"🎉 Session Summary":"📊 Live Summary"}</h1>
          <div style={{fontSize:12,color:PURPLE_MID,fontWeight:600,marginTop:2}}>{allUsers.length} participant{allUsers.length!==1?"s":""} • {QUESTIONS.length} questions</div>
        </div>
        {screen !== "done" && (
          <button onClick={()=>setShowSummary(false)} style={{padding:"9px 16px",borderRadius:10,background:WHITE,color:PURPLE_DARK,fontWeight:700,fontSize:13,border:`1.5px solid ${PURPLE_LIGHT}`,cursor:"pointer",fontFamily:"inherit"}}>← Back to Q{currentQ+1}</button>
        )}
      </div>

      {/* Participants strip */}
      <div style={{padding:"1rem 1.5rem 0"}}>
        <div style={{background:WHITE,borderRadius:14,padding:"12px 14px",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",border:`1px solid ${PURPLE_LIGHT}`}}>
          <span style={{fontSize:11,fontWeight:700,color:PURPLE_MID,letterSpacing:1,textTransform:"uppercase"}}>In the room</span>
          {allUsers.map(u=>(
            <div key={u.id} style={{display:"flex",alignItems:"center",gap:5,background:PURPLE_LIGHT,borderRadius:20,padding:"3px 10px 3px 4px"}}>
              <Avatar color={u.color} name={u.name} size={22}/>
              <span style={{fontSize:11,fontWeight:600,color:PURPLE_DARK}}>{u.name}{u.id===sessionState.hostId&&" 🎙️"}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Each question section */}
      <div style={{padding:"1rem 1.5rem",display:"flex",flexDirection:"column",gap:14}}>
        {QUESTIONS.map((qq, idx) => {
          const answered = allUsers.filter(u => u.answers?.[qq.id] && String(u.answers[qq.id]).trim());
          return (
            <div key={qq.id} style={{background:WHITE,borderRadius:16,padding:"1.3rem 1.4rem",boxShadow:"0 1px 12px rgba(176,127,176,0.06)"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:".6rem"}}>
                <div style={{background:PURPLE,color:"#fff",borderRadius:8,padding:"3px 10px",fontSize:11,fontWeight:800}}>Q{idx+1}</div>
                <div style={{fontSize:11,fontWeight:600,color:PURPLE_MID,marginLeft:"auto"}}>{answered.length} of {allUsers.length} responded</div>
              </div>
              <h3 style={{color:PURPLE_DARK,fontSize:18,fontWeight:800,margin:"0 0 .2rem"}}>{qq.text}</h3>
              <p style={{color:"#9a7a9a",fontSize:12,margin:"0 0 1rem"}}>{qq.sub}</p>

              {qq.type === "map" && <MapViz qid={qq.id} users={answered}/>}
              {qq.type === "text" && <TextViz qid={qq.id} users={answered} myId={myId}/>}
              {qq.type === "number" && <NumberViz qid={qq.id} users={answered} compact/>}
              {qq.type === "choice" && <ChoiceViz q={qq} users={answered} compact/>}
            </div>
          );
        })}
      </div>

      {screen === "done" && amHost && (
        <div style={{padding:"0 1.5rem 1rem",textAlign:"center"}}>
          <button onClick={()=>{ const sess={currentQ:QUESTIONS.length-1,hostId:myId}; setSessionState(sess); window.storage.set("inh4_session",JSON.stringify(sess),true); setScreen("game"); }} style={{padding:"10px 22px",borderRadius:10,background:GOLD,color:PURPLE_DARK,fontWeight:700,fontSize:14,border:"none",cursor:"pointer",fontFamily:"inherit"}}>← Back to last question</button>
        </div>
      )}
    </div>
  );

  // === GAME SCREEN ===
  return (
    <div style={{minHeight:780,background:"linear-gradient(160deg,#f5eef8 0%,#fdfbfe 50%,#fef9f0 100%)",fontFamily:"Manrope,system-ui,sans-serif",position:"relative",overflow:"hidden",paddingBottom:"5rem"}}>
      <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
      <Curl style={{top:0,right:0,width:180,height:70,opacity:.5}}/>
      <Curl style={{bottom:80,left:0,width:140,height:55,opacity:.35,transform:"scaleX(-1)"}}/>

      {/* Top nav */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 1.5rem .8rem",position:"relative",zIndex:5}}>
        <div style={{minWidth:130}} aria-hidden="true"/>
        <div style={{display:"flex",gap:5,alignItems:"center"}}>
          {QUESTIONS.map((_,i)=>(
            <div key={i} style={{height:5,width:i===currentQ?24:14,borderRadius:3,background:i===currentQ?PURPLE:i<currentQ?GOLD:PURPLE_LIGHT,transition:"all .3s"}}/>
          ))}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <button onClick={()=>setShowSummary(true)} title="View summary" style={{background:WHITE,border:`1.5px solid ${PURPLE_LIGHT}`,borderRadius:8,padding:"4px 9px",cursor:"pointer",fontSize:13,fontFamily:"inherit",color:PURPLE_DARK,fontWeight:700}}>📊</button>
          <div style={{display:"flex",flexDirection:"row-reverse"}}>
            {allUsers.slice(0,5).map((u,i)=>(
              <div key={u.id} title={u.name} style={{marginRight:i===0?0:-8,zIndex:allUsers.length-i}}>
                <Avatar color={u.color} name={u.name} size={30}/>
              </div>
            ))}
          </div>
          <span style={{fontSize:12,color:PURPLE_MID,fontWeight:600}}>{allUsers.length}</span>
        </div>
      </div>

      {/* Question card */}
      <div style={{padding:"0 1.5rem 1rem",position:"relative",zIndex:4}}>
        <div style={{background:WHITE,borderRadius:18,boxShadow:"0 2px 24px rgba(176,127,176,0.1)",padding:"1.4rem 1.8rem"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:".7rem"}}>
            <div style={{background:PURPLE,color:"#fff",borderRadius:20,padding:"3px 12px",fontSize:11,fontWeight:700,letterSpacing:1}}>Q{currentQ+1} / {QUESTIONS.length}</div>
            {amHost && <div style={{background:GOLD,color:PURPLE_DARK,borderRadius:20,padding:"3px 12px",fontSize:11,fontWeight:700}}>🎙️ Host</div>}
            {!amHost && hostUser && <div style={{fontSize:11,color:PURPLE_MID,fontWeight:600}}>Hosted by {hostUser.name}</div>}
          </div>
          <h2 style={{color:PURPLE_DARK,fontSize:26,fontWeight:800,margin:"0 0 .3rem",lineHeight:1.25}}>{q.text}</h2>
          <p style={{color:"#9a7a9a",fontSize:13,margin:"0"}}>{q.sub}</p>

          {q.type === "text" && (
            <div style={{marginTop:"1rem",display:"flex",alignItems:"center",gap:10,background:PURPLE_LIGHT,borderRadius:12,padding:"10px 12px"}}>
              <Avatar color={myColor} name={myDisplayName} size={36}/>
              <input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={q.placeholder} style={{flex:1,border:"none",background:"transparent",fontSize:15,fontFamily:"inherit",outline:"none",color:PURPLE_DARK,fontWeight:500}}/>
              <span style={{fontSize:11,color:PURPLE_MID,fontWeight:600}}>{draft.trim()?"✓ Saved":"Type to share..."}</span>
            </div>
          )}
        </div>
      </div>

      {/* Live visualization */}
      <div style={{padding:"0 1.5rem 1rem",position:"relative",zIndex:4}}>
        {q.type === "map" && (
          <div style={{background:WHITE,borderRadius:18,padding:"1.2rem",boxShadow:"0 2px 24px rgba(176,127,176,0.08)"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"0.8rem"}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:"#4caf50",animation:"pulse 2s infinite"}}/>
                <span style={{fontSize:12,fontWeight:700,color:PURPLE_MID,letterSpacing:1,textTransform:"uppercase"}}>Live • {answeredUsers.length} pinned</span>
              </div>
              {mapState && <div style={{background:PURPLE_LIGHT,color:PURPLE,padding:"4px 12px",borderRadius:20,fontSize:12,fontWeight:700}}>📍 You: {mapState}</div>}
            </div>
            <MapViz qid={q.id} users={answeredUsers} mySelection={mapState} onSelect={(id)=>{setMapState(id);saveNow(q.id,id);}} hoveredState={hoveredState} onHover={setHoveredState}/>
          </div>
        )}

        {q.type === "text" && (
          <div style={{background:WHITE,borderRadius:18,padding:"1.4rem",boxShadow:"0 2px 24px rgba(176,127,176,0.08)"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:"1rem",paddingBottom:"0.8rem",borderBottom:`1px solid ${PURPLE_LIGHT}`}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#4caf50",animation:"pulse 2s infinite"}}/>
              <span style={{fontSize:13,fontWeight:700,color:PURPLE,letterSpacing:.5}}>{q.text}</span>
              <span style={{fontSize:11,color:PURPLE_MID,marginLeft:"auto"}}>{answeredUsers.length} of {allUsers.length} responded</span>
            </div>
            <TextViz qid={q.id} users={answeredUsers} myId={myId}/>
          </div>
        )}

        {q.type === "number" && (
          <div style={{background:WHITE,borderRadius:18,padding:"1.4rem",boxShadow:"0 2px 24px rgba(176,127,176,0.08)"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:"1rem"}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#4caf50",animation:"pulse 2s infinite"}}/>
              <span style={{fontSize:12,fontWeight:700,color:PURPLE_MID,letterSpacing:1,textTransform:"uppercase"}}>Live • Click your answer</span>
            </div>
            <NumberViz qid={q.id} users={answeredUsers} myVal={numVal} onSelect={(b)=>{setNumVal(b);saveNow(q.id,b);}}/>
          </div>
        )}

        {q.type === "choice" && (
          <div style={{background:WHITE,borderRadius:18,padding:"1.4rem",boxShadow:"0 2px 24px rgba(176,127,176,0.08)"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:"1rem"}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#4caf50",animation:"pulse 2s infinite"}}/>
              <span style={{fontSize:12,fontWeight:700,color:PURPLE_MID,letterSpacing:1,textTransform:"uppercase"}}>Live • Click your answer</span>
            </div>
            <ChoiceViz q={q} users={answeredUsers} myVal={choiceVal} onSelect={(c)=>{setChoiceVal(c);saveNow(q.id,c);}}/>
          </div>
        )}
      </div>

      {/* Host control bar */}
      <div style={{position:"sticky",bottom:0,left:0,right:0,background:"rgba(255,255,255,0.97)",backdropFilter:"blur(8px)",borderTop:`1px solid ${PURPLE_LIGHT}`,padding:"0.9rem 1.5rem",zIndex:10,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        {amHost ? (
          <>
            <button onClick={() => hostAdvance(-1)} disabled={currentQ===0} style={{padding:"10px 18px",borderRadius:10,background:currentQ===0?"#eee":WHITE,color:currentQ===0?"#aaa":PURPLE_DARK,fontWeight:700,fontSize:14,border:`1.5px solid ${currentQ===0?"#eee":PURPLE_LIGHT}`,cursor:currentQ===0?"default":"pointer",fontFamily:"inherit"}}>← Back</button>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:11,color:PURPLE_MID,fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>🎙️ You're hosting</div>
              <div style={{fontSize:13,color:PURPLE_DARK,fontWeight:600}}>Question {currentQ+1} of {QUESTIONS.length}</div>
            </div>
            <button onClick={() => hostAdvance(1)} style={{padding:"10px 22px",borderRadius:10,background:PURPLE,color:"#fff",fontWeight:700,fontSize:14,border:"none",cursor:"pointer",fontFamily:"inherit"}}>{currentQ===QUESTIONS.length-1?"Finish 🎉":"Next →"}</button>
          </>
        ) : (
          <div style={{flex:1,textAlign:"center",fontSize:13,color:PURPLE_MID,fontWeight:600}}>
            {hostUser ? <>⏳ Waiting for <strong style={{color:PURPLE_DARK}}>{hostUser.name}</strong> to advance the question…</> : <>⏳ Waiting for host…</>}
          </div>
        )}
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  );
}
