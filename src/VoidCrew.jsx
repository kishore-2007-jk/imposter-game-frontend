import { useState, useEffect, useRef, useCallback } from "react";

/* ══════════════════════════════════════════════════════════
   CONFIG
══════════════════════════════════════════════════════════ */
const API  = "https://imposter-game-backend-uazq.onrender.com/api";
const WSS  = "https://imposter-game-backend-uazq.onrender.com";
const ADMIN_EMAIL = "visionaryvictors.vv@gmail.com";
const APK_URL = "https://imposter-game-backend-uazq.onrender.com/impostr.apk"; // placeholder

let _tok = null;
const setTok = t => { _tok=t; try{localStorage.setItem("imp_t",t);}catch{} };
const clrTok = () => { _tok=null; try{localStorage.removeItem("imp_t");}catch{} };
const ldTok  = () => { try{return _tok||(_tok=localStorage.getItem("imp_t"));}catch{return null;} };

async function apiFetch(path, opts={}){
  const tok = ldTok();
  const r = await fetch(`${API}${path}`, {
    ...opts,
    headers: {"Content-Type":"application/json", ...(tok?{Authorization:`Bearer ${tok}`}:{}), ...(opts.headers||{})},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const d = await r.json().catch(()=>({}));
  if(!r.ok) throw Object.assign(new Error(d.error||"Error"), {status:r.status});
  return d;
}

/* ══════════════════════════════════════════════════════════
   GAME DATA
══════════════════════════════════════════════════════════ */
const OBJECTS = [
  "Monitor","Milky Biscuit","ID Card","Stapler","Coffee Mug","Sticky Note","USB Drive",
  "Rubber Duck","Whiteboard Marker","Laptop Bag","Power Bank","Headphones","Mouse Pad",
  "Paperclip","Calculator","Notebook","Tape Dispenser","Highlighter","Lanyard","Hand Sanitizer",
  "Tissue Box","Umbrella","Water Bottle","Sunglasses","Wallet","Keychain","Wristwatch",
  "Business Card","Lunch Box","Playing Cards","Dice","Magnifying Glass","Rubber Band",
  "Push Pin","Sticky Tape","Folder","Binder Clip","Eraser","Sharpener","Compass",
  "Thermometer","Candle","Envelope","Stamp","Bookmark","Library Card","Trophy","Medal",
  "Coin","Button","Safety Pin","Name Badge","Receipt","Ticket Stub","Boarding Pass",
  "Passport","Globe","Protractor","Flashlight","Zip Tie","Cable","Charger","Adapter",
];

let usedObjects = [];
function pickObject(){
  const pool = OBJECTS.filter(o=>!usedObjects.includes(o));
  const obj = (pool.length?pool:OBJECTS)[Math.floor(Math.random()*(pool.length||OBJECTS.length))];
  usedObjects.push(obj);
  if(usedObjects.length>20) usedObjects=usedObjects.slice(-10);
  return obj;
}

function impostorCount(n){ return n>=12?3:n>=8?2:1; }

function assignRoles(players){
  const shuffled=[...players].sort(()=>Math.random()-0.5);
  const ic=impostorCount(shuffled.length);
  return shuffled.map((p,i)=>({uid:p.uid,nickname:p.nickname,role:i<ic?"Impostor":"Crewmate"}));
}

const randId=()=>Math.random().toString(36).slice(2,8);

/* ══════════════════════════════════════════════════════════
   GLOBAL CSS
══════════════════════════════════════════════════════════ */
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Syne:wght@700;800;900&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
:root{
  --bg:#06060e;--s1:#0d0d1a;--s2:#141428;--s3:#1c1c36;
  --acc:#7c6fff;--acc2:#ff6b6b;--ok:#2ecc71;--warn:#f39c12;--bad:#e74c3c;
  --txt:#eeeeff;--sub:#8888bb;--brd:#ffffff0d;
  --r:10px;--nav:56px;--foot:42px;
}
html,body{height:100%;font-family:'Space Grotesk',sans-serif;background:var(--bg);color:var(--txt);}
body{overflow:hidden;}
::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:var(--acc)44;border-radius:2px}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
@keyframes slideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}
.fadeUp{animation:fadeUp .3s ease both}
.pulse{animation:pulse 1.5s ease-in-out infinite}
.float{animation:float 3s ease-in-out infinite}
`;

/* ══════════════════════════════════════════════════════════
   ATOMS
══════════════════════════════════════════════════════════ */
function Stars(){
  const stars = useRef(Array.from({length:60},()=>({
    x:Math.random()*100, y:Math.random()*100,
    s:Math.random()>0.93?2:1, o:Math.random()*.5+.1,
    d:2+Math.random()*4, delay:Math.random()*3
  }))).current;
  return <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0}}>
    {stars.map((s,i)=><div key={i} style={{position:"absolute",left:`${s.x}%`,top:`${s.y}%`,
      width:s.s,height:s.s,borderRadius:"50%",background:"#fff",opacity:s.o,
      animation:`pulse ${s.d}s ${s.delay}s ease-in-out infinite`}}/>)}
  </div>;
}

function Btn({children,onClick,v="primary",disabled,style={},sm}){
  const vs={
    primary:{background:"var(--acc)",color:"#fff",border:"none"},
    danger: {background:"var(--bad)",color:"#fff",border:"none"},
    success:{background:"var(--ok)",color:"#fff",border:"none"},
    warn:   {background:"var(--warn)",color:"#000",border:"none"},
    ghost:  {background:"transparent",color:"var(--sub)",border:"1px solid var(--brd)"},
    outline:{background:"transparent",color:"var(--acc)",border:"1px solid var(--acc)55"},
    dark:   {background:"var(--s2)",color:"var(--txt)",border:"1px solid var(--brd)"},
  };
  return <button onClick={onClick} disabled={disabled} style={{
    padding:sm?"7px 14px":"11px 20px",borderRadius:"var(--r)",cursor:disabled?"not-allowed":"pointer",
    fontSize:sm?12:14,fontWeight:600,fontFamily:"inherit",transition:"all .2s",
    opacity:disabled?.45:1,...vs[v],...style,
  }}>{children}</button>;
}

function Card({children,style={},glow,accent}){
  return <div style={{background:"var(--s1)",border:`1px solid ${glow?"var(--acc)33":"var(--brd)"}`,
    borderRadius:"var(--r)",padding:16,
    ...(glow?{boxShadow:`0 0 24px ${accent||"var(--acc)"}22`}:{}),...style}}>
    {children}</div>;
}

function Inp({label,type="text",value,onChange,placeholder,error,autoFocus,maxLength}){
  return <div style={{marginBottom:14}}>
    {label&&<div style={{fontSize:11,color:"var(--sub)",marginBottom:5,letterSpacing:".08em"}}>{label.toUpperCase()}</div>}
    <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
      autoFocus={autoFocus} maxLength={maxLength}
      style={{width:"100%",padding:"11px 14px",background:"var(--s2)",
        border:`1px solid ${error?"var(--bad)":"var(--brd)"}`,
        borderRadius:"var(--r)",color:"var(--txt)",fontFamily:"inherit",fontSize:14,outline:"none",transition:"border .2s"}}/>
    {error&&<div style={{fontSize:11,color:"var(--bad)",marginTop:4}}>{error}</div>}
  </div>;
}

function Toast({toasts}){
  const colors={success:"var(--ok)",danger:"var(--bad)",warn:"var(--warn)",info:"var(--acc)"};
  return <div style={{position:"fixed",top:66,right:12,zIndex:9999,display:"flex",flexDirection:"column",gap:6,maxWidth:280}}>
    {toasts.map(t=><div key={t.id} className="fadeUp" style={{padding:"9px 14px",borderRadius:"var(--r)",
      fontSize:12,fontWeight:500,background:`${colors[t.type]||colors.info}22`,
      border:`1px solid ${colors[t.type]||colors.info}44`,color:colors[t.type]||colors.info,
      backdropFilter:"blur(10px)"}}>{t.msg}</div>)}
  </div>;
}

function Avatar({user,size=36,onClick}){
  return <div onClick={onClick} style={{width:size,height:size,borderRadius:"50%",overflow:"hidden",flexShrink:0,
    background:"var(--s3)",border:"2px solid var(--brd)",cursor:onClick?"pointer":"default",
    display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*.4,color:"var(--sub)"}}>
    {user?.photoUrl
      ?<img src={user.photoUrl} style={{width:"100%",height:"100%",objectFit:"cover"}}/>
      :"👤"}
  </div>;
}

function Modal({title,children,onClose}){
  return <div style={{position:"fixed",inset:0,zIndex:1000,background:"#000000aa",display:"flex",
    alignItems:"center",justifyContent:"center",padding:16}}>
    <div style={{background:"var(--s1)",border:"1px solid var(--brd)",borderRadius:14,padding:20,
      maxWidth:460,width:"100%",maxHeight:"80vh",overflowY:"auto",animation:"fadeUp .25s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <div style={{fontFamily:"Syne",fontSize:16,fontWeight:700}}>{title}</div>
        {onClose&&<button onClick={onClose} style={{background:"none",border:"none",color:"var(--sub)",
          cursor:"pointer",fontSize:20,lineHeight:1}}>×</button>}
      </div>
      {children}
    </div>
  </div>;
}

/* ══════════════════════════════════════════════════════════
   TOP NAV BAR
══════════════════════════════════════════════════════════ */
function TopNav({user,dbStatus,navigate,setScreen}){
  return <div style={{position:"fixed",top:0,left:0,right:0,height:"var(--nav)",
    background:"var(--s1)ee",borderBottom:"1px solid var(--brd)",
    backdropFilter:"blur(12px)",zIndex:500,
    display:"flex",alignItems:"center",padding:"0 14px",gap:10}}>
    {/* History nav */}
    <div style={{display:"flex",gap:4}}>
      <button onClick={()=>window.history.back()} style={{background:"none",border:"1px solid var(--brd)",
        borderRadius:6,color:"var(--sub)",cursor:"pointer",padding:"4px 8px",fontSize:14}}>←</button>
      <button onClick={()=>window.history.forward()} style={{background:"none",border:"1px solid var(--brd)",
        borderRadius:6,color:"var(--sub)",cursor:"pointer",padding:"4px 8px",fontSize:14}}>→</button>
    </div>
    {/* MySQL status */}
    <div style={{flex:1,display:"flex",justifyContent:"center"}}>
      <div style={{display:"flex",alignItems:"center",gap:6,padding:"4px 12px",
        background:"var(--s2)",borderRadius:20,border:"1px solid var(--brd)",fontSize:10}}>
        <div style={{width:6,height:6,borderRadius:"50%",background:dbStatus==="ok"?"var(--ok)":"var(--bad)",
          animation:dbStatus==="ok"?"pulse 2s infinite":"none"}}/>
        <span style={{color:"var(--sub)"}}>
          {dbStatus==="ok"?"MySQL connected with Impostr Game":"MySQL not connected"}
        </span>
      </div>
    </div>
    {/* User identity */}
    {user&&<div style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}} onClick={()=>setScreen("profile")}>
      <div style={{fontSize:12,color:"var(--sub)",textAlign:"right",lineHeight:1.3}}>
        <div style={{color:"var(--txt)",fontWeight:600}}>{user.nickname}</div>
        <div>🪙 {user.coins||0}</div>
      </div>
      <Avatar user={user} size={32}/>
    </div>}
  </div>;
}

/* ══════════════════════════════════════════════════════════
   BOTTOM NAV
══════════════════════════════════════════════════════════ */
function BottomNav({screen,setScreen}){
  const tabs=[
    {id:"home",icon:"🏠",label:"Home"},
    {id:"leaderboard",icon:"🏆",label:"Leaders"},
    {id:"matches",icon:"📋",label:"Matches"},
    {id:"profile",icon:"👤",label:"Profile"},
  ];
  return <div style={{position:"fixed",bottom:"var(--foot)",left:0,right:0,
    background:"var(--s1)ee",borderTop:"1px solid var(--brd)",backdropFilter:"blur(12px)",
    zIndex:500,display:"flex",height:56}}>
    {tabs.map(t=>(
      <button key={t.id} onClick={()=>setScreen(t.id)} style={{flex:1,display:"flex",flexDirection:"column",
        alignItems:"center",justifyContent:"center",gap:2,background:"none",border:"none",cursor:"pointer",
        color:screen===t.id?"var(--acc)":"var(--sub)",transition:"color .2s",padding:"6px 0"}}>
        <span style={{fontSize:18}}>{t.icon}</span>
        <span style={{fontSize:9,fontWeight:600,letterSpacing:".05em"}}>{t.label.toUpperCase()}</span>
      </button>
    ))}
  </div>;
}

/* ══════════════════════════════════════════════════════════
   LEGAL FOOTER
══════════════════════════════════════════════════════════ */
function LegalFooter(){
  return <div style={{position:"fixed",bottom:0,left:0,right:0,height:"var(--foot)",
    background:"var(--s1)",borderTop:"1px solid var(--brd)",
    display:"flex",alignItems:"center",justifyContent:"center",
    fontSize:10,color:"var(--sub)",zIndex:400}}>
    © 2026 Visionary Victors &nbsp;|&nbsp; Imposter Game by JK & Friends. &nbsp;|&nbsp; All Rights Reserved.
  </div>;
}

/* ══════════════════════════════════════════════════════════
   AUTH SCREEN - Login / Register / Forgot Password
══════════════════════════════════════════════════════════ */
function AuthScreen({onLogin}){
  const [mode,setMode]=useState("login");
  const [f,setF]=useState({nick:"",email:"",pass:"",otp:"",np:"",cp:""});
  const [err,setErr]=useState({});
  const [loading,setLoading]=useState(false);
  const [rt,setRt]=useState("");
  const up=k=>v=>setF(p=>({...p,[k]:v}));

  async function submit(){
    setErr({});setLoading(true);
    try{
      if(mode==="login"){
        const {token}=await apiFetch("/auth/login",{method:"POST",body:{email:f.email,password:f.pass}});
        setTok(token);const me=await apiFetch("/user/me");onLogin(me);
      }else if(mode==="register"){
        if(f.pass.length<6){setErr({pass:"Min 6 chars"});return;}
        const {token}=await apiFetch("/auth/register",{method:"POST",body:{email:f.email,password:f.pass,nickname:f.nick}});
        setTok(token);const me=await apiFetch("/user/me");onLogin(me);
      }else if(mode==="forgot"){
        await apiFetch("/auth/otp/send",{method:"POST",body:{email:f.email}});
        setMode("otp");
      }else if(mode==="otp"){
        const {resetToken}=await apiFetch("/auth/otp/verify",{method:"POST",body:{email:f.email,otp:f.otp}});
        setRt(resetToken);setMode("reset");
      }else if(mode==="reset"){
        if(f.np!==f.cp){setErr({cp:"Passwords don't match"});return;}
        await apiFetch("/auth/reset-password",{method:"POST",body:{resetToken:rt,newPassword:f.np}});
        setMode("login");
      }
    }catch(e){setErr({_:e.message});}
    finally{setLoading(false);}
  }

  const labels={login:"Sign In →",register:"Create Account →",forgot:"Send OTP →",otp:"Verify →",reset:"Reset Password →"};
  const isMain=mode==="login"||mode==="register";

  return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",
    padding:20,position:"relative",zIndex:1}}>
    <Stars/>
    <div style={{width:"100%",maxWidth:360,position:"relative",zIndex:1}} className="fadeUp">
      <div style={{textAlign:"center",marginBottom:32}}>
        <div style={{fontFamily:"Syne",fontSize:40,fontWeight:900,
          background:"linear-gradient(135deg,var(--acc),var(--acc2))",
          WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",letterSpacing:-1}}>IMPOSTER </div>
        <div style={{fontSize:11,color:"var(--sub)",letterSpacing:".2em",marginTop:3}}> by © VV JK & Friends   </div>
      </div>
      <Card>
        {isMain&&<div style={{display:"flex",background:"var(--s2)",borderRadius:8,padding:3,marginBottom:18}}>
          {["login","register"].map(m=><button key={m} onClick={()=>setMode(m)} style={{flex:1,padding:"8px",
            borderRadius:6,border:"none",background:mode===m?"var(--s3)":"transparent",
            color:mode===m?"var(--txt)":"var(--sub)",fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>
            {m==="login"?"Sign In":"Register"}
          </button>)}
        </div>}
        {!isMain&&<button onClick={()=>setMode("login")} style={{background:"none",border:"none",
          color:"var(--sub)",cursor:"pointer",fontSize:12,marginBottom:14,fontFamily:"inherit"}}>← Back</button>}

        {mode==="register"&&<Inp label="Nickname" value={f.nick} onChange={up("nick")} placeholder="Your display name" autoFocus/>}
        {mode!=="reset"&&mode!=="otp"&&<Inp label="Email" type="email" value={f.email} onChange={up("email")} placeholder="you@email.com"/>}
        {["login","register"].includes(mode)&&<Inp label="Password" type="password" value={f.pass} onChange={up("pass")} placeholder="Min 6 chars" error={err.pass}/>}
        {mode==="otp"&&<Inp label="OTP Code" value={f.otp} onChange={up("otp")} placeholder="6-digit code"/>}
        {mode==="reset"&&<><Inp label="New Password" type="password" value={f.np} onChange={up("np")}/><Inp label="Confirm" type="password" value={f.cp} onChange={up("cp")} error={err.cp}/></>}

        {mode==="login"&&<div style={{textAlign:"right",marginBottom:12}}>
          <button onClick={()=>setMode("forgot")} style={{background:"none",border:"none",color:"var(--acc)",fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>Forgot password?</button>
        </div>}

        {err._&&<div style={{fontSize:12,color:"var(--bad)",marginBottom:10,textAlign:"center"}}>{err._}</div>}
        <Btn onClick={submit} disabled={loading} style={{width:"100%"}}>{loading?"Loading...":labels[mode]}</Btn>
      </Card>
    </div>
  </div>;
}

/* ══════════════════════════════════════════════════════════
   HOME SCREEN
══════════════════════════════════════════════════════════ */
function HomeScreen({user,setScreen}){
  return <div style={{padding:"16px",maxWidth:480,margin:"0 auto",overflowY:"auto",height:"100%"}} className="fadeUp">
    <div style={{marginBottom:20}}>
      <div style={{fontFamily:"Syne",fontSize:22,fontWeight:800,marginBottom:4}}>Welcome back,</div>
      <div style={{fontFamily:"Syne",fontSize:28,fontWeight:900,color:"var(--acc)"}}>{user.nickname}</div>
    </div>

    {/* Quick stats */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:20}}>
      {[["🪙",user.coins||0,"Coins"],["🏆",user.wins||0,"Wins"],["🔥",user.streak||0,"Streak"]].map(([ic,v,l])=>(
        <Card key={l} style={{textAlign:"center",padding:12}}>
          <div style={{fontSize:20,marginBottom:2}}>{ic}</div>
          <div style={{fontFamily:"Syne",fontSize:18,fontWeight:700}}>{v}</div>
          <div style={{fontSize:9,color:"var(--sub)",marginTop:1}}>{l.toUpperCase()}</div>
        </Card>
      ))}
    </div>

    {/* Play */}
    <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:20}}>
      <button onClick={()=>setScreen("create")} style={{padding:"20px 18px",background:"linear-gradient(135deg,var(--acc)22,var(--acc)11)",
        border:"1px solid var(--acc)44",borderRadius:14,cursor:"pointer",textAlign:"left",fontFamily:"inherit",transition:"all .2s"}}
        onMouseEnter={e=>e.currentTarget.style.transform="translateY(-1px)"}
        onMouseLeave={e=>e.currentTarget.style.transform="translateY(0)"}>
        <div style={{fontFamily:"Syne",fontSize:18,fontWeight:800,color:"var(--acc)",marginBottom:3}}>🏠 Create Room</div>
        <div style={{fontSize:12,color:"var(--sub)"}}>Host a game and invite friends via code, link, or QR</div>
      </button>
      <button onClick={()=>setScreen("join")} style={{padding:"20px 18px",background:"linear-gradient(135deg,var(--acc2)22,var(--acc2)11)",
        border:"1px solid var(--acc2)44",borderRadius:14,cursor:"pointer",textAlign:"left",fontFamily:"inherit",transition:"all .2s"}}
        onMouseEnter={e=>e.currentTarget.style.transform="translateY(-1px)"}
        onMouseLeave={e=>e.currentTarget.style.transform="translateY(0)"}>
        <div style={{fontFamily:"Syne",fontSize:18,fontWeight:800,color:"var(--acc2)",marginBottom:3}}>🔑 Join Room</div>
        <div style={{fontSize:12,color:"var(--sub)"}}>Enter a code, open a link, or scan QR code</div>
      </button>
    </div>

    {/* How to play + APK */}
    <Card style={{marginBottom:12}}>
      <div style={{fontFamily:"Syne",fontSize:13,fontWeight:700,marginBottom:10}}>📖 How to Play</div>
      {[
        ["1","Host creates a room and shares the code/link/QR"],
        ["2","Everyone joins — choose Play or Watch"],
        ["3","Each player sees a secret word (Impostor sees 'Impostor')"],
        ["4","Discuss offline — use 'Find Impostor' (200🪙) for a clue"],
        ["5","When ready, Host opens voting — identify the Impostor!"],
        ["6","Correct vote = +100🪙, Wrong vote = -50🪙"],
      ].map(([n,t])=><div key={n} style={{display:"flex",gap:8,marginBottom:6,alignItems:"flex-start"}}>
        <div style={{width:18,height:18,borderRadius:"50%",background:"var(--acc)22",border:"1px solid var(--acc)44",
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,color:"var(--acc)",flexShrink:0,marginTop:1}}>{n}</div>
        <div style={{fontSize:12,color:"var(--sub)",lineHeight:1.4}}>{t}</div>
      </div>)}
      <div style={{marginTop:12,paddingTop:12,borderTop:"1px solid var(--brd)"}}>
        <div style={{fontFamily:"Syne",fontSize:12,fontWeight:700,marginBottom:8,color:"var(--acc2)"}}>📱 Android Users</div>
        <div style={{fontSize:11,color:"var(--sub)",marginBottom:10}}>Play on Android using our WebView app — same game, same players, same server!</div>
        <a href={APK_URL} download style={{display:"inline-block",padding:"8px 16px",background:"var(--ok)",
          color:"#fff",borderRadius:"var(--r)",fontSize:12,fontWeight:600,textDecoration:"none"}}>
          ⬇ Download APK
        </a>
      </div>
    </Card>

    {user.isAdmin&&<button onClick={()=>setScreen("admin")} style={{width:"100%",padding:12,
      background:"#ff000011",border:"1px solid #ff000033",borderRadius:"var(--r)",
      cursor:"pointer",fontFamily:"inherit",color:"#ff6666",fontSize:13,fontWeight:600}}>
      🛡️ Admin Panel
    </button>}
  </div>;
}

/* ══════════════════════════════════════════════════════════
   ROOM SCREEN — Create / Join / Lobby
══════════════════════════════════════════════════════════ */
function RoomScreen({user,initMode,setScreen,onGameStart,addToast}){
  const [mode,setMode]=useState(initMode||"create");
  const [code,setCode]=useState("");
  const [joinCode,setJoinCode]=useState("");
  const [joinAs,setJoinAs]=useState("play");
  const [room,setRoom]=useState(null);
  const [loading,setLoading]=useState(false);
  const [showQR,setShowQR]=useState(false);
  const [chatMsgs,setChatMsgs]=useState([]);
  const [chatInput,setChatInput]=useState("");
  const sockRef=useRef(null);
  const chatRef=useRef(null);

  useEffect(()=>{
    const p=new URLSearchParams(window.location.search);
    const uc=p.get("room");
    if(uc){setJoinCode(uc.toUpperCase());setMode("join");}
  },[]);

  useEffect(()=>{
    if(!room||mode!=="lobby")return;
    const s=window.io(WSS,{transports:["websocket"]});
    sockRef.current=s;
    s.emit("join_room",{code:room.code,user:{uid:user.uid,nickname:user.nickname,photoUrl:user.photoUrl||""}});
    s.on("room_update",r=>setRoom(r));
    s.on("game_start",({room:r,object,roles})=>{s.disconnect();onGameStart(r,object,roles,s);});
    s.on("kicked",({uid})=>{ if(uid===user.uid){addToast("You were kicked","danger");setMode("create");setRoom(null);} });
    s.on("chat_msg",m=>setChatMsgs(c=>[...c,m]));
    return()=>{s.disconnect();};
  },[room?.code,mode]);

  useEffect(()=>{chatRef.current?.scrollTo(0,chatRef.current.scrollHeight);},[chatMsgs]);

  async function createRoom(){
    setLoading(true);
    try{
      const {code:c,room:r}=await apiFetch("/rooms/create",{method:"POST",body:{}});
      setCode(c);setRoom(r);setMode("lobby");
      addToast(`Room created! Code: ${c}`,"success");
    }catch(e){addToast(e.message,"danger");}
    setLoading(false);
  }

  async function joinRoom(){
    if(!joinCode.trim()){addToast("Enter a room code","danger");return;}
    setLoading(true);
    try{
      const {room:r,mode:m,code:c}=await apiFetch(`/rooms/${joinCode.trim()}/join`,{method:"POST",body:{mode:joinAs}});
      setCode(joinCode.trim().toUpperCase());setRoom(r);
      if(m==="waiting"){addToast("Game in progress — you're in the Waiting Hall","warn");}
      else{setMode("lobby");addToast(`Joined room ${joinCode.toUpperCase()}!`,"success");}
    }catch(e){addToast(e.message,"danger");}
    setLoading(false);
  }

  function copyLink(){
    const url=`${location.origin}${location.pathname}?room=${code}`;
    navigator.clipboard?.writeText(url).then(()=>addToast("Invite link copied! 📋","success"));
  }

  function startGame(){
    if(!room||room.players.length<4){addToast("Need at least 4 players!","danger");return;}
    const obj=pickObject();
    const roles=assignRoles(room.players);
    sockRef.current?.emit("start_game",{code,object:obj,roles});
  }

  function kick(uid){sockRef.current?.emit("kick_player",{code,uid});}
  function admitWaiting(uid){sockRef.current?.emit("admit_from_waiting",{code,uid});}
  function sendChat(){
    if(!chatInput.trim())return;
    const msg={uid:user.uid,nickname:user.nickname,text:chatInput.trim(),id:randId()};
    sockRef.current?.emit("chat_msg",{code,msg});
    setChatMsgs(c=>[...c,msg]);
    setChatInput("");
  }

  const isHost=room?.hostUid===user.uid;
  const canStart=room&&room.players.length>=4;
  const impCount=room?impostorCount(room.players.length):1;

  if(mode==="create") return <div style={{padding:20,maxWidth:420,margin:"0 auto"}} className="fadeUp">
    <button onClick={()=>setScreen("home")} style={{background:"none",border:"none",color:"var(--sub)",cursor:"pointer",fontSize:20,marginBottom:20}}>←</button>
    <div style={{textAlign:"center",marginBottom:28}}>
      <div style={{fontSize:52,marginBottom:8}} className="float">🏠</div>
      <div style={{fontFamily:"Syne",fontSize:22,fontWeight:800}}>Create Room</div>
      <div style={{fontSize:13,color:"var(--sub)",marginTop:4}}>You'll be the Host</div>
    </div>
    <Btn onClick={createRoom} disabled={loading} style={{width:"100%",fontSize:15,padding:14}}>
      {loading?"Creating...":"Create Room →"}
    </Btn>
  </div>;

  if(mode==="join") return <div style={{padding:20,maxWidth:420,margin:"0 auto"}} className="fadeUp">
    <button onClick={()=>setScreen("home")} style={{background:"none",border:"none",color:"var(--sub)",cursor:"pointer",fontSize:20,marginBottom:20}}>←</button>
    <div style={{textAlign:"center",marginBottom:28}}>
      <div style={{fontSize:52,marginBottom:8}} className="float">🔑</div>
      <div style={{fontFamily:"Syne",fontSize:22,fontWeight:800}}>Join Room</div>
    </div>
    <Card style={{marginBottom:14}}>
      <input value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())} maxLength={6}
        placeholder="XXXXXX" autoFocus
        style={{width:"100%",padding:"16px",background:"var(--s2)",border:"1px solid var(--brd)",
          borderRadius:"var(--r)",color:"var(--acc)",fontFamily:"Syne",fontSize:28,
          letterSpacing:8,textAlign:"center",outline:"none"}}/>
      <div style={{display:"flex",gap:8,marginTop:12}}>
        {["play","watch"].map(m=><button key={m} onClick={()=>setJoinAs(m)} style={{flex:1,padding:10,
          background:joinAs===m?"var(--acc)22":"var(--s2)",border:`1px solid ${joinAs===m?"var(--acc)44":"var(--brd)"}`,
          borderRadius:"var(--r)",cursor:"pointer",color:joinAs===m?"var(--acc)":"var(--sub)",
          fontSize:13,fontFamily:"inherit",fontWeight:600,transition:"all .2s"}}>
          {m==="play"?"🎮 Play":"👁️ Watch"}
        </button>)}
      </div>
    </Card>
    <Btn onClick={joinRoom} disabled={loading||!joinCode} style={{width:"100%",fontSize:15,padding:14}}>
      {loading?"Joining...":"Join Room →"}
    </Btn>
  </div>;

  if(mode==="lobby"&&room) return <div style={{display:"flex",flexDirection:"column",height:"100%",overflow:"hidden"}}>
    <div style={{flex:1,overflowY:"auto",padding:"12px 14px"}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
        <button onClick={()=>{setMode("create");setRoom(null);sockRef.current?.disconnect();}}
          style={{background:"none",border:"none",color:"var(--sub)",cursor:"pointer",fontSize:20}}>←</button>
        <div style={{flex:1}}>
          <div style={{fontFamily:"Syne",fontSize:15,fontWeight:700}}>Room Lobby</div>
          <div style={{fontSize:11,color:"var(--sub)"}}>{room.players.length} players · {impCount} impostor{impCount>1?"s":""}</div>
        </div>
        {isHost&&<Btn onClick={startGame} v={canStart?"success":"ghost"} disabled={!canStart} sm>▶ Start</Btn>}
      </div>

      {/* Code card */}
      <Card glow style={{marginBottom:10}}>
        <div style={{fontSize:9,color:"var(--sub)",marginBottom:6,letterSpacing:".1em"}}>ROOM CODE</div>
        <div style={{fontFamily:"Syne",fontSize:30,fontWeight:900,color:"var(--acc)",letterSpacing:6,marginBottom:10}}>{code}</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <Btn onClick={copyLink} v="outline" sm>📋 Copy Link</Btn>
          <Btn onClick={()=>setShowQR(!showQR)} v="ghost" sm>📱 QR</Btn>
        </div>
        {!canStart&&<div style={{marginTop:8,fontSize:11,color:"var(--warn)"}}>⚠ Need {Math.max(0,4-room.players.length)} more player{4-room.players.length!==1?"s":""}</div>}
      </Card>

      {showQR&&<Card style={{marginBottom:10,textAlign:"center"}}>
        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(location.origin+location.pathname+"?room="+code)}`}
          alt="QR" style={{borderRadius:8,border:"2px solid var(--acc)44"}}/>
        <div style={{fontSize:10,color:"var(--sub)",marginTop:6}}>Scan to join</div>
      </Card>}

      {/* Players */}
      <Card style={{marginBottom:10}}>
        <div style={{fontSize:10,color:"var(--sub)",marginBottom:8,letterSpacing:".1em"}}>PLAYERS ({room.players.length}/12)</div>
        <div style={{display:"flex",flexDirection:"column",gap:5}}>
          {room.players.map(p=><div key={p.uid} style={{display:"flex",alignItems:"center",gap:9,padding:"9px 10px",
            background:p.uid===user.uid?"var(--acc)11":"var(--s2)",borderRadius:8,
            border:`1px solid ${p.uid===user.uid?"var(--acc)22":"var(--brd)"}`}}>
            <Avatar user={p} size={30}/>
            <div style={{flex:1,fontSize:12,fontWeight:500}}>{p.nickname}{p.uid===user.uid?" (You)":""}{p.uid===room.hostUid?" 👑":""}</div>
            {isHost&&p.uid!==user.uid&&<button onClick={()=>kick(p.uid)} style={{background:"none",border:"1px solid var(--brd)",
              borderRadius:5,color:"var(--sub)",cursor:"pointer",fontSize:10,padding:"2px 7px",fontFamily:"inherit"}}>Kick</button>}
          </div>)}
        </div>
      </Card>

      {/* Waiting Hall */}
      {room.waitingHall?.length>0&&<Card style={{marginBottom:10,border:"1px solid var(--warn)33"}}>
        <div style={{fontSize:10,color:"var(--warn)",marginBottom:8}}>⏳ WAITING HALL</div>
        {room.waitingHall.map(p=><div key={p.uid} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 8px",background:"var(--s2)",borderRadius:7,marginBottom:5}}>
          <Avatar user={p} size={24}/>
          <div style={{flex:1,fontSize:12}}>{p.nickname}</div>
          {isHost&&<Btn onClick={()=>admitWaiting(p.uid)} v="success" sm>Admit</Btn>}
          {isHost&&<Btn onClick={()=>kick(p.uid)} v="danger" sm>Kick</Btn>}
        </div>)}
      </Card>}

      {/* Spectators */}
      {room.spectators?.length>0&&<Card style={{marginBottom:10}}>
        <div style={{fontSize:10,color:"var(--sub)",marginBottom:6}}>👁 SPECTATORS</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
          {room.spectators.map(s=><div key={s.uid} style={{display:"flex",alignItems:"center",gap:5,padding:"4px 8px",background:"var(--s2)",borderRadius:6,fontSize:11}}>
            <Avatar user={s} size={18}/>{s.nickname}
          </div>)}
        </div>
      </Card>}
    </div>

    {/* Lobby Chat */}
    <div style={{borderTop:"1px solid var(--brd)",padding:"8px 12px",background:"var(--s1)"}}>
      <div ref={chatRef} style={{height:80,overflowY:"auto",marginBottom:6,display:"flex",flexDirection:"column",gap:4}}>
        {chatMsgs.map(m=><div key={m.id} style={{fontSize:11,color:m.uid===user.uid?"var(--acc)":"var(--sub)"}}>
          <strong>{m.nickname}</strong>: {m.text}
        </div>)}
      </div>
      <div style={{display:"flex",gap:6}}>
        <input value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendChat()}
          placeholder="Chat..." style={{flex:1,padding:"7px 10px",background:"var(--s2)",border:"1px solid var(--brd)",
            borderRadius:"var(--r)",color:"var(--txt)",fontFamily:"inherit",fontSize:12,outline:"none"}}/>
        <Btn onClick={sendChat} sm>Send</Btn>
      </div>
    </div>
  </div>;

  return null;
}

/* ══════════════════════════════════════════════════════════
   GAME SCREEN
══════════════════════════════════════════════════════════ */
function GameScreen({user,setUser,room,object,roles,setScreen,addToast}){
  const myRole=roles?.find(r=>r.uid===user.uid)?.role||"Crewmate";
  const isImp=myRole==="Impostor";
  const [phase,setPhase]=useState("reveal");
  const [hidden,setHidden]=useState(true);
  const [ready,setReady]=useState(false);
  const [readyUIDs,setReadyUIDs]=useState([]);
  const [voteReq,setVoteReq]=useState(false);
  const [votes,setVotes]=useState({});
  const [myVote,setMyVote]=useState(null);
  const [result,setResult]=useState(null);
  const [checkResult,setCheckResult]=useState(null);
  const [checkUsed,setCheckUsed]=useState(false);
  const [coins,setCoins]=useState(user.coins||0);
  const [players,setPlayers]=useState(room?.players||[]);
  const [gameStart]=useState(Date.now());
  const [chatMsgs,setChatMsgs]=useState([]);
  const [chatInput,setChatInput]=useState("");
  const sockRef=useRef(null);
  const chatRef=useRef(null);

  const isHost=room?.hostUid===user.uid;
  const allReady=players.length>0&&players.every(p=>readyUIDs.includes(p.uid));
  const voteCount=Object.keys(votes).length;

  useEffect(()=>{
    const s=window.io(WSS,{transports:["websocket"]});
    sockRef.current=s;
    s.emit("join_room",{code:room.code,user:{uid:user.uid,nickname:user.nickname,photoUrl:user.photoUrl||""}});
    s.on("room_update",r=>setPlayers(r.players||[]));
    s.on("player_ready",({uid,readyCount})=>setReadyUIDs(p=>[...new Set([...p,uid])]));
    s.on("phase_change",({phase:p})=>setPhase(p));
    s.on("vote_cast",({uid,target})=>setVotes(v=>({...v,[uid]:target})));
    s.on("vote_result",({eliminatedName,wasImpostor,winner,correctVoters,scores})=>{
      setResult({eliminatedName,wasImpostor,winner,correctVoters});
      const d=scores?.[user.uid]||0;
      if(d!==0){setCoins(c=>Math.max(0,c+d));setUser(u=>({...u,coins:Math.max(0,(u.coins||0)+d)}));}
      if(d>0)addToast(`✅ Correct! +${d}🪙`,"success");
      else if(d<0)addToast(`❌ Wrong vote! ${d}🪙`,"danger");
      setPhase("over");
    });
    s.on("chat_msg",m=>setChatMsgs(c=>[...c,m]));
    return()=>s.disconnect();
  },[]);

  useEffect(()=>{chatRef.current?.scrollTo(0,chatRef.current.scrollHeight);},[chatMsgs]);

  function markReady(){
    if(ready)return;
    setReady(true);
    setReadyUIDs(p=>[...new Set([...p,user.uid])]);
    sockRef.current?.emit("player_ready",{code:room.code,uid:user.uid});
    setPhase("discuss");
  }

  function reqVote(){
    setVoteReq(true);
    sockRef.current?.emit("phase_change",{code:room.code,phase:"vote"});
    setPhase("vote");
  }

  function checkPlayer(targetUid){
    if(coins<200){addToast("Need 200🪙","danger");return;}
    if(checkUsed){addToast("Already used this round","warn");return;}
    const role=roles?.find(r=>r.uid===targetUid)?.role;
    const name=players.find(p=>p.uid===targetUid)?.nickname;
    setCheckResult({name,isImp:role==="Impostor"});
    setCheckUsed(true);
    const newCoins=coins-200;
    setCoins(newCoins);
    setUser(u=>({...u,coins:newCoins}));
    apiFetch("/user/me",{method:"PATCH",body:{coins:newCoins}}).catch(()=>{});
    addToast(role==="Impostor"?`💀 ${name} IS the Impostor!`:`✅ ${name} is NOT the Impostor`,role==="Impostor"?"danger":"success");
  }

  function castVote(targetUid){
    if(myVote)return;
    setMyVote(targetUid);
    const newVotes={...votes,[user.uid]:targetUid};
    setVotes(newVotes);
    sockRef.current?.emit("vote_cast",{code:room.code,uid:user.uid,target:targetUid});
    if(Object.keys(newVotes).length>=players.length) tallyVotes(newVotes);
  }

  function tallyVotes(v=votes){
    const tally={};
    Object.values(v).forEach(t=>tally[t]=(tally[t]||0)+1);
    const sorted=Object.entries(tally).sort((a,b)=>b[1]-a[1]);
    const topUid=sorted[0]?.[0];
    const eliminated=players.find(p=>p.uid===topUid);
    const wasImpostor=roles?.find(r=>r.uid===topUid)?.role==="Impostor";
    const correctVoters=[];
    const scores={};
    players.forEach(p=>{
      const voted=v[p.uid];
      if(!voted)return;
      const correct=voted===topUid&&wasImpostor;
      const wrong=voted===topUid&&!wasImpostor;
      scores[p.uid]=correct?100:wrong?-50:0;
      if(correct)correctVoters.push(p.nickname);
    });
    const winner=wasImpostor?"crew":"imp";
    const duration=Math.floor((Date.now()-gameStart)/1000);
    sockRef.current?.emit("vote_result",{code:room.code,eliminatedUid:topUid,eliminatedName:eliminated?.nickname,wasImpostor,winner,correctVoters,scores,duration});
  }

  function sendChat(){
    if(!chatInput.trim())return;
    const msg={uid:user.uid,nickname:user.nickname,text:chatInput.trim(),id:randId()};
    sockRef.current?.emit("chat_msg",{code:room.code,msg});
    setChatMsgs(c=>[...c,msg]);
    setChatInput("");
  }

  const wrap=(children)=><div style={{minHeight:"100%",display:"flex",flexDirection:"column",alignItems:"center",
    justifyContent:"center",padding:16,position:"relative",zIndex:1}}>
    <Stars/><div style={{maxWidth:460,width:"100%",position:"relative",zIndex:1}} className="fadeUp">{children}</div>
  </div>;

  /* REVEAL */
  if(phase==="reveal") return wrap(<>
    <div style={{textAlign:"center",marginBottom:20}}>
      <div style={{fontSize:10,color:"var(--sub)",letterSpacing:".2em"}}>YOUR SECRET</div>
    </div>
    {hidden?(
      <Card style={{textAlign:"center",padding:"40px 20px",marginBottom:14,cursor:"pointer",border:"2px dashed var(--brd)"}}
        onClick={()=>setHidden(false)}>
        <div style={{fontSize:52,marginBottom:10}}>🙈</div>
        <div style={{fontSize:13,color:"var(--sub)"}}>Tap to reveal your secret word</div>
        <div style={{fontSize:11,color:"var(--sub)",marginTop:4}}>Make sure no one else can see your screen</div>
      </Card>
    ):(
      <Card style={{textAlign:"center",padding:"36px 20px",marginBottom:14,
        background:`linear-gradient(135deg,var(--s2),${isImp?"#ff000011":"var(--acc)11"})`,
        border:`2px solid ${isImp?"var(--bad)55":"var(--acc)55"}`,
        boxShadow:`0 0 30px ${isImp?"var(--bad)":"var(--acc)"}22`}}>
        <div style={{fontSize:10,color:"var(--sub)",letterSpacing:".15em",marginBottom:10}}>
          {isImp?"YOUR ROLE":"THE OBJECT — REMEMBER THIS"}
        </div>
        <div style={{fontFamily:"Syne",fontSize:isImp?34:24,fontWeight:900,
          color:isImp?"var(--bad)":"var(--acc)",marginBottom:8,lineHeight:1.2}}>
          {isImp?"💀 IMPOSTOR":object}
        </div>
        <div style={{fontSize:12,color:"var(--sub)"}}>
          {isImp?"Others see a random object. Blend in!":"Discuss this with the group — find the one who doesn't know it!"}
        </div>
      </Card>
    )}
    <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap"}}>
      <Btn onClick={()=>setHidden(h=>!h)} v="dark" sm>{hidden?"👁 Reveal":"🙈 Hide"}</Btn>
      <Btn onClick={markReady} v="success">✅ I'm Ready</Btn>
    </div>
  </>);

  /* DISCUSS */
  if(phase==="discuss") return <div style={{height:"100%",display:"flex",flexDirection:"column",position:"relative",zIndex:1}}>
    <Stars/>
    <div style={{flex:1,overflowY:"auto",padding:14,position:"relative",zIndex:1}}>
      <div style={{textAlign:"center",marginBottom:16}}>
        <div style={{fontSize:34,marginBottom:6}}>💬</div>
        <div style={{fontFamily:"Syne",fontSize:20,fontWeight:800}}>Discussion</div>
        <div style={{fontSize:12,color:"var(--sub)",marginTop:3}}>Discuss offline — figure out who the Impostor is</div>
      </div>

      {/* Word reminder */}
      <Card style={{marginBottom:12,textAlign:"center",padding:"12px 16px"}}>
        <div style={{fontSize:10,color:"var(--sub)",marginBottom:6}}>YOUR WORD</div>
        {hidden?(
          <button onClick={()=>setHidden(false)} style={{padding:"6px 16px",background:"var(--s2)",border:"1px solid var(--brd)",
            borderRadius:"var(--r)",color:"var(--sub)",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>👁 Reveal</button>
        ):(
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
            <span style={{fontFamily:"Syne",fontSize:16,fontWeight:700,color:isImp?"var(--bad)":"var(--acc)"}}>
              {isImp?"💀 IMPOSTOR":object}
            </span>
            <button onClick={()=>setHidden(true)} style={{background:"none",border:"none",color:"var(--sub)",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>Hide</button>
          </div>
        )}
      </Card>

      {/* Players ready */}
      <Card style={{marginBottom:12}}>
        <div style={{fontSize:10,color:"var(--sub)",marginBottom:8,letterSpacing:".1em"}}>PLAYERS — {readyUIDs.length}/{players.length} READY</div>
        {players.map(p=><div key={p.uid} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",
          background:"var(--s2)",borderRadius:7,marginBottom:5}}>
          <Avatar user={p} size={28}/>
          <div style={{flex:1,fontSize:12,fontWeight:500}}>{p.nickname}{p.uid===user.uid?" (You)":""}</div>
          <div style={{fontSize:11,color:readyUIDs.includes(p.uid)?"var(--ok)":"var(--sub)"}}>
            {readyUIDs.includes(p.uid)?"✅":"⏳"}
          </div>
        </div>)}
      </Card>

      {/* Actions */}
      {!ready&&<Btn onClick={markReady} v="success" style={{width:"100%",marginBottom:10,fontSize:14,padding:13}}>✅ I'm Ready</Btn>}
      {ready&&!voteReq&&isHost&&allReady&&<Btn onClick={reqVote} style={{width:"100%",fontSize:14,padding:13}}>📣 Request Vote Section</Btn>}
      {ready&&!voteReq&&isHost&&!allReady&&<div style={{textAlign:"center",fontSize:12,color:"var(--sub)",padding:8}}>Waiting for all players to be ready...</div>}
      {ready&&!isHost&&<div style={{textAlign:"center",fontSize:12,color:"var(--sub)",padding:8}}>✅ Ready — waiting for host to open voting...</div>}
    </div>

    {/* Chat */}
    <div style={{borderTop:"1px solid var(--brd)",padding:"8px 12px",background:"var(--s1)",position:"relative",zIndex:1}}>
      <div ref={chatRef} style={{height:64,overflowY:"auto",marginBottom:5,display:"flex",flexDirection:"column",gap:3}}>
        {chatMsgs.map(m=><div key={m.id} style={{fontSize:11,color:m.uid===user.uid?"var(--acc)":"var(--sub)"}}>
          <strong>{m.nickname}</strong>: {m.text}
        </div>)}
      </div>
      <div style={{display:"flex",gap:6}}>
        <input value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendChat()}
          placeholder="Chat..." style={{flex:1,padding:"7px 10px",background:"var(--s2)",border:"1px solid var(--brd)",
            borderRadius:"var(--r)",color:"var(--txt)",fontFamily:"inherit",fontSize:12,outline:"none"}}/>
        <Btn onClick={sendChat} sm>Send</Btn>
      </div>
    </div>
  </div>;

  /* VOTE */
  if(phase==="vote") return <div style={{height:"100%",overflowY:"auto",padding:14,position:"relative",zIndex:1}}>
    <Stars/>
    <div style={{maxWidth:480,margin:"0 auto",position:"relative",zIndex:1}} className="fadeUp">
      <div style={{textAlign:"center",marginBottom:16}}>
        <div style={{fontSize:38,marginBottom:6}} className="pulse">🗳️</div>
        <div style={{fontFamily:"Syne",fontSize:20,fontWeight:800}}>Vote</div>
        <div style={{fontSize:12,color:"var(--sub)",marginTop:2}}>{voteCount}/{players.length} voted</div>
      </div>

      {/* Find Impostor */}
      {!checkUsed&&<Card style={{marginBottom:12,border:"1px solid var(--warn)33",background:"linear-gradient(135deg,var(--s1),var(--warn)08)"}}>
        <div style={{fontSize:12,color:"var(--warn)",fontWeight:600,marginBottom:6}}>🔍 Find Impostor — 200🪙</div>
        <div style={{fontSize:11,color:"var(--sub)",marginBottom:8}}>Spend 200 coins to reveal if one player is the Impostor. Your balance: 🪙 {coins}</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
          {players.filter(p=>p.uid!==user.uid).map(p=>(
            <button key={p.uid} onClick={()=>checkPlayer(p.uid)} disabled={coins<200}
              style={{display:"flex",alignItems:"center",gap:6,padding:"6px 11px",
                background:"var(--s2)",border:`1px solid ${coins>=200?"var(--warn)44":"var(--brd)"}`,
                borderRadius:8,cursor:coins>=200?"pointer":"not-allowed",
                color:coins>=200?"var(--warn)":"var(--sub)",fontSize:12,fontFamily:"inherit"}}>
              <Avatar user={p} size={18}/>{p.nickname}
            </button>
          ))}
        </div>
      </Card>}
      {checkResult&&<div style={{padding:"10px 14px",marginBottom:12,textAlign:"center",
        background:checkResult.isImp?"var(--bad)11":"var(--ok)11",
        border:`1px solid ${checkResult.isImp?"var(--bad)33":"var(--ok)33"}`,borderRadius:"var(--r)"}}>
        <div style={{fontSize:14,fontWeight:700,color:checkResult.isImp?"var(--bad)":"var(--ok)"}}>
          {checkResult.isImp?`💀 ${checkResult.name} IS the Impostor!`:`✅ ${checkResult.name} is NOT the Impostor`}
        </div>
      </div>}

      {/* Vote grid */}
      <Card style={{marginBottom:12}}>
        <div style={{fontSize:10,color:"var(--sub)",marginBottom:10,letterSpacing:".08em"}}>
          {myVote?"✅ YOUR VOTE IS CAST":"WHO IS THE IMPOSTOR?"}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {players.map(p=>{
            const vc=Object.values(votes).filter(v=>v===p.uid).length;
            const isVoted=myVote===p.uid;
            const isMe=p.uid===user.uid;
            return <button key={p.uid} onClick={()=>castVote(p.uid)} disabled={!!myVote||isMe}
              style={{display:"flex",alignItems:"center",gap:8,padding:"10px 11px",
                background:isVoted?"var(--bad)22":"var(--s2)",
                border:`2px solid ${isVoted?"var(--bad)":"var(--brd)"}`,
                borderRadius:10,cursor:myVote||isMe?"not-allowed":"pointer",
                transition:"all .2s",opacity:isMe?.4:1}}>
              <Avatar user={p} size={32}/>
              <div style={{flex:1,textAlign:"left"}}>
                <div style={{fontSize:12,fontWeight:600}}>{p.nickname}{isMe?" (You)":""}</div>
                {vc>0&&<div style={{fontSize:10,color:"var(--bad)"}}>{vc} vote{vc>1?"s":""}</div>}
              </div>
            </button>;
          })}
        </div>
      </Card>

      {isHost&&voteCount>=players.length&&<Btn onClick={()=>tallyVotes()} v="danger" style={{width:"100%",fontSize:14,padding:13}}>
        🗳️ Tally & Reveal Results
      </Btn>}
      {!myVote&&<div style={{textAlign:"center",fontSize:12,color:"var(--sub)",padding:6}}>Select who you think is the Impostor</div>}
    </div>
  </div>;

  /* OVER */
  if(phase==="over") return wrap(<>
    <div style={{textAlign:"center",marginBottom:24}}>
      <div style={{fontSize:64,marginBottom:12}} className="float">{result?.winner==="crew"?"🎉":"💀"}</div>
      <div style={{fontFamily:"Syne",fontSize:28,fontWeight:900,color:result?.winner==="crew"?"var(--ok)":"var(--bad)"}}>
        {result?.winner==="crew"?"Crew Wins!":"Impostors Win!"}
      </div>
    </div>
    <Card style={{marginBottom:14,textAlign:"center"}}>
      <div style={{fontSize:13,color:"var(--sub)",marginBottom:6}}>
        <strong style={{color:"var(--txt)"}}>{result?.eliminatedName}</strong> was voted out
      </div>
      <div style={{fontSize:14,color:result?.wasImpostor?"var(--ok)":"var(--bad)",fontWeight:700,marginBottom:10}}>
        {result?.wasImpostor?"✅ They were the Impostor!":"❌ They were NOT the Impostor"}
      </div>
      {result?.correctVoters?.length>0&&<div style={{fontSize:11,color:"var(--sub)"}}>
        Correct voters: {result.correctVoters.join(", ")}
      </div>}
    </Card>
    <Card style={{marginBottom:16,textAlign:"center"}}>
      <div style={{fontSize:12,color:"var(--sub)",marginBottom:4}}>Your coins</div>
      <div style={{fontFamily:"Syne",fontSize:26,fontWeight:900,color:"var(--warn)"}}>🪙 {coins}</div>
    </Card>
    <Btn onClick={()=>{window.history.replaceState({},"",location.pathname);setScreen("home");}} style={{width:"100%",fontSize:14,padding:13}}>
      Back to Home
    </Btn>
  </>);

  return null;
}

/* ══════════════════════════════════════════════════════════
   LEADERBOARD
══════════════════════════════════════════════════════════ */
function LeaderboardScreen(){
  const [rows,setRows]=useState([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{apiFetch("/leaderboard").then(r=>{setRows(r);setLoading(false);}).catch(()=>setLoading(false));},[]);
  return <div style={{padding:"12px 14px",overflowY:"auto",height:"100%"}} className="fadeUp">
    <div style={{fontFamily:"Syne",fontSize:18,fontWeight:800,marginBottom:14}}>🏆 Leaderboard</div>
    {loading?<div style={{textAlign:"center",color:"var(--sub)",padding:20}}>Loading...</div>:
      rows.map((r,i)=><div key={r.uid} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",
        background:i<3?"linear-gradient(135deg,var(--s1),var(--acc)08)":"var(--s2)",
        borderRadius:10,marginBottom:6,border:`1px solid ${i===0?"var(--warn)44":i<3?"var(--acc)22":"var(--brd)"}`}}>
        <div style={{width:24,fontFamily:"Syne",fontWeight:900,fontSize:14,color:["#ffd700","#c0c0c0","#cd7f32"][i]||"var(--sub)",textAlign:"center"}}>
          {i<3?["🥇","🥈","🥉"][i]:i+1}
        </div>
        <Avatar user={{...r,photoUrl:r.photoUrl}} size={32}/>
        <div style={{flex:1}}>
          <div style={{fontSize:13,fontWeight:600}}>{r.nickname}</div>
          <div style={{fontSize:10,color:"var(--sub)"}}>{r.wins}W · {r.winRate}% WR</div>
        </div>
        <div style={{fontFamily:"Syne",fontSize:14,fontWeight:700,color:"var(--warn)"}}>🪙 {r.coins}</div>
      </div>)}
  </div>;
}

/* ══════════════════════════════════════════════════════════
   RECENT MATCHES
══════════════════════════════════════════════════════════ */
function MatchesScreen(){
  const [rows,setRows]=useState([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{apiFetch("/matches/recent").then(r=>{setRows(r);setLoading(false);}).catch(()=>setLoading(false));},[]);
  return <div style={{padding:"12px 14px",overflowY:"auto",height:"100%"}} className="fadeUp">
    <div style={{fontFamily:"Syne",fontSize:18,fontWeight:800,marginBottom:14}}>📋 Recent Matches</div>
    {loading?<div style={{textAlign:"center",color:"var(--sub)",padding:20}}>Loading...</div>:
      rows.length===0?<div style={{textAlign:"center",color:"var(--sub)",padding:20}}>No matches yet</div>:
      rows.map(r=><Card key={r.id} style={{marginBottom:8}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
          <div style={{fontSize:12,fontWeight:600,color:r.winner==="crew"?"var(--ok)":"var(--bad)"}}>
            {r.winner==="crew"?"Crew Wins":"Impostors Win"}
          </div>
          <div style={{fontSize:10,color:"var(--sub)"}}>{r.duration}s · {r.player_count} players</div>
        </div>
        <div style={{fontSize:11,color:"var(--sub)"}}>
          Voted out: <strong style={{color:"var(--txt)"}}>{r.eliminated_name}</strong>
          {r.was_impostor?" ✅ (was Impostor)":" ❌ (was Crewmate)"}
        </div>
        <div style={{fontSize:10,color:"var(--sub)",marginTop:3}}>{new Date(r.ended_at).toLocaleString()}</div>
      </Card>)}
  </div>;
}

/* ══════════════════════════════════════════════════════════
   PROFILE SCREEN
══════════════════════════════════════════════════════════ */
function ProfileScreen({user,setUser,addToast}){
  const [nick,setNick]=useState(user.nickname||"");
  const [coins,setCoins]=useState(user.coins||0);
  const [saving,setSaving]=useState(false);
  const [feedback,setFeedback]=useState("");
  const [fbSent,setFbSent]=useState(false);
  const [showSettings,setShowSettings]=useState(false);

  async function saveName(){
    if(!nick.trim()||nick===user.nickname){addToast("Enter a new name","warn");return;}
    if(coins<500){addToast("Need 500🪙","danger");return;}
    setSaving(true);
    try{
      await apiFetch("/user/me",{method:"PATCH",body:{nickname:nick.trim(),coins:coins-500}});
      setUser(u=>({...u,nickname:nick.trim(),nick:nick.trim(),coins:coins-500}));
      setCoins(c=>c-500);
      addToast("Name changed! -500🪙","success");
    }catch(e){addToast(e.message,"danger");}
    setSaving(false);
  }

  function uploadPhoto(file){
    if(!file)return;
    if(coins<1000){addToast("Need 1000🪙","danger");return;}
    const reader=new FileReader();
    reader.onload=async ev=>{
      const photoUrl=ev.target.result;
      try{
        await apiFetch("/user/me",{method:"PATCH",body:{photo_url:photoUrl,coins:coins-1000}});
        try{localStorage.setItem("imp_photo_"+user.uid,photoUrl);}catch{}
        setUser(u=>({...u,photoUrl,coins:coins-1000}));
        setCoins(c=>c-1000);
        addToast("Photo updated! -1000🪙","success");
      }catch(e){addToast(e.message,"danger");}
    };
    reader.readAsDataURL(file);
  }

  async function sendFeedback(){
    if(!feedback.trim())return;
    try{
      await apiFetch("/feedback",{method:"POST",body:{message:feedback.trim()}});
      setFbSent(true);setFeedback("");
      addToast("Feedback sent! Thank you","success");
    }catch(e){addToast(e.message,"danger");}
  }

  return <div style={{padding:"12px 14px",overflowY:"auto",height:"100%"}} className="fadeUp">
    <div style={{fontFamily:"Syne",fontSize:18,fontWeight:800,marginBottom:16}}>👤 Profile</div>

    {/* Photo + Name */}
    <Card style={{marginBottom:12}}>
      <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:14}}>
        <div style={{position:"relative"}}>
          <Avatar user={user} size={64}/>
          <label style={{position:"absolute",bottom:-2,right:-2,width:22,height:22,borderRadius:"50%",
            background:"var(--acc)",display:"flex",alignItems:"center",justifyContent:"center",
            cursor:"pointer",fontSize:11}}>
            <input type="file" accept="image/*" style={{display:"none"}} onChange={e=>uploadPhoto(e.target.files[0])}/>
            ✏️
          </label>
        </div>
        <div>
          <div style={{fontFamily:"Syne",fontSize:16,fontWeight:700}}>{user.nickname}</div>
          <div style={{fontSize:11,color:"var(--sub)"}}>{user.email}</div>
          <div style={{fontSize:11,color:"var(--warn)",marginTop:2}}>Change photo — 1000🪙</div>
        </div>
      </div>
      <div style={{borderTop:"1px solid var(--brd)",paddingTop:12}}>
        <div style={{fontSize:10,color:"var(--sub)",marginBottom:8}}>CHANGE NAME — 500🪙</div>
        <div style={{display:"flex",gap:8}}>
          <input value={nick} onChange={e=>setNick(e.target.value)} maxLength={20}
            style={{flex:1,padding:"9px 12px",background:"var(--s2)",border:"1px solid var(--brd)",
              borderRadius:"var(--r)",color:"var(--txt)",fontFamily:"inherit",fontSize:13,outline:"none"}}/>
          <Btn onClick={saveName} disabled={saving||coins<500} sm>Save</Btn>
        </div>
      </div>
    </Card>

    {/* Stats */}
    <Card style={{marginBottom:12}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
        {[["🪙",coins,"Coins"],["🏆",user.wins||0,"Wins"],["🔥",user.streak||0,"Streak"],["📧",user.losses||0,"Losses"]].map(([ic,v,l])=>(
          <div key={l} style={{textAlign:"center",padding:10,background:"var(--s2)",borderRadius:8}}>
            <div style={{fontSize:18,marginBottom:2}}>{ic}</div>
            <div style={{fontFamily:"Syne",fontSize:15,fontWeight:700}}>{v}</div>
            <div style={{fontSize:9,color:"var(--sub)",marginTop:1}}>{l.toUpperCase()}</div>
          </div>
        ))}
      </div>
    </Card>

    {/* Feedback */}
    <Card style={{marginBottom:12}}>
      <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>💬 Feedback & Bug Reports</div>
      {fbSent?<div style={{fontSize:12,color:"var(--ok)",textAlign:"center",padding:8}}>✅ Feedback sent! Thank you.</div>:<>
        <textarea value={feedback} onChange={e=>setFeedback(e.target.value)} rows={3}
          placeholder="Share feedback, bugs, or suggestions..."
          style={{width:"100%",padding:10,background:"var(--s2)",border:"1px solid var(--brd)",
            borderRadius:"var(--r)",color:"var(--txt)",fontFamily:"inherit",fontSize:12,resize:"none",outline:"none",marginBottom:8}}/>
        <Btn onClick={sendFeedback} disabled={!feedback.trim()} sm>Submit →</Btn>
      </>}
    </Card>

    <Btn onClick={()=>{clrTok();window.location.reload();}} v="danger" style={{width:"100%"}}>Sign Out</Btn>
  </div>;
}

/* ══════════════════════════════════════════════════════════
   ADMIN PANEL
══════════════════════════════════════════════════════════ */
function AdminScreen({addToast}){
  const [tab,setTab]=useState("users");
  const [users,setUsers]=useState([]);
  const [rooms,setRooms]=useState([]);
  const [matches,setMatches]=useState([]);
  const [feedback,setFeedback]=useState([]);
  const [loading,setLoading]=useState(false);

  async function load(t){
    setLoading(true);setTab(t);
    try{
      if(t==="users") setUsers(await apiFetch("/admin/users"));
      if(t==="rooms") setRooms(await apiFetch("/admin/rooms"));
      if(t==="matches") setMatches(await apiFetch("/admin/matches"));
      if(t==="feedback") setFeedback(await apiFetch("/feedback"));
    }catch(e){addToast(e.message,"danger");}
    setLoading(false);
  }

  useEffect(()=>{load("users");},[]);

  function exportCSV(data,name){
    if(!data.length)return;
    const keys=Object.keys(data[0]);
    const csv=[keys.join(","),...data.map(r=>keys.map(k=>`"${String(r[k]||"").replace(/"/g,'""')}"`).join(","))].join("\n");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    a.download=`${name}_${Date.now()}.csv`;
    a.click();
  }

  const tabs=["users","rooms","matches","feedback"];

  return <div style={{padding:"12px 14px",overflowY:"auto",height:"100%"}} className="fadeUp">
    <div style={{fontFamily:"Syne",fontSize:18,fontWeight:800,marginBottom:14,color:"#ff6666"}}>🛡️ Admin Panel</div>

    <div style={{display:"flex",gap:4,marginBottom:14,flexWrap:"wrap"}}>
      {tabs.map(t=><button key={t} onClick={()=>load(t)} style={{padding:"6px 12px",background:tab===t?"var(--acc)":"var(--s2)",
        border:"1px solid var(--brd)",borderRadius:"var(--r)",cursor:"pointer",color:tab===t?"#fff":"var(--sub)",
        fontSize:12,fontFamily:"inherit",fontWeight:600,textTransform:"capitalize"}}>{t}</button>)}
    </div>

    {loading&&<div style={{textAlign:"center",color:"var(--sub)",padding:16}}>Loading...</div>}

    {!loading&&tab==="users"&&<>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <div style={{fontSize:12,color:"var(--sub)"}}>{users.length} users</div>
        <Btn onClick={()=>exportCSV(users,"users")} v="outline" sm>⬇ Export CSV</Btn>
      </div>
      {users.map(u=><div key={u.uid} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 10px",
        background:"var(--s2)",borderRadius:8,marginBottom:5,fontSize:12}}>
        <div style={{flex:1}}>
          <div style={{fontWeight:600}}>{u.nickname}</div>
          <div style={{fontSize:10,color:"var(--sub)"}}>{u.email}</div>
        </div>
        <div style={{fontSize:11,color:"var(--warn)"}}>🪙{u.coins}</div>
        <div style={{fontSize:11,color:"var(--ok)"}}>🏆{u.wins}</div>
      </div>)}
    </>}

    {!loading&&tab==="rooms"&&<>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <div style={{fontSize:12,color:"var(--sub)"}}>{rooms.length} active rooms</div>
        <Btn onClick={()=>exportCSV(rooms,"rooms")} v="outline" sm>⬇ Export CSV</Btn>
      </div>
      {rooms.map(r=><div key={r.code} style={{padding:"9px 10px",background:"var(--s2)",borderRadius:8,marginBottom:5,fontSize:12}}>
        <div style={{display:"flex",justifyContent:"space-between"}}>
          <span style={{fontFamily:"Syne",fontWeight:700,color:"var(--acc)"}}>{r.code}</span>
          <span style={{color:r.status==="playing"?"var(--ok)":"var(--sub)"}}>{r.status}</span>
        </div>
        <div style={{fontSize:10,color:"var(--sub)",marginTop:2}}>{r.playerCount} players</div>
      </div>)}
    </>}

    {!loading&&tab==="matches"&&<>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <div style={{fontSize:12,color:"var(--sub)"}}>{matches.length} matches</div>
        <Btn onClick={()=>exportCSV(matches,"matches")} v="outline" sm>⬇ Export CSV</Btn>
      </div>
      {matches.map(m=><div key={m.id} style={{padding:"9px 10px",background:"var(--s2)",borderRadius:8,marginBottom:5,fontSize:12}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
          <span style={{color:m.winner==="crew"?"var(--ok)":"var(--bad)",fontWeight:600}}>{m.winner==="crew"?"Crew Win":"Imp Win"}</span>
          <span style={{fontSize:10,color:"var(--sub)"}}>{m.duration}s</span>
        </div>
        <div style={{fontSize:10,color:"var(--sub)"}}>Out: {m.eliminated_name} {m.was_impostor?"✅":"❌"} · {m.player_count}p</div>
      </div>)}
    </>}

    {!loading&&tab==="feedback"&&feedback.map(f=><Card key={f.id} style={{marginBottom:8}}>
      <div style={{fontSize:12,fontWeight:600,marginBottom:4}}>{f.username}</div>
      <div style={{fontSize:12,color:"var(--sub)",lineHeight:1.5}}>{f.message}</div>
      <div style={{fontSize:10,color:"var(--sub)",marginTop:4}}>{new Date(f.created_at).toLocaleString()}</div>
    </Card>)}
  </div>;
}

/* ══════════════════════════════════════════════════════════
   APP ROOT
══════════════════════════════════════════════════════════ */
export default function App(){
  const [user,setUser]=useState(null);
  const [screen,setScreen]=useState("loading");
  const [toasts,setToasts]=useState([]);
  const [dbStatus,setDbStatus]=useState("checking");
  const [gameData,setGameData]=useState(null);

  useEffect(()=>{
    const s=document.createElement("style");
    s.textContent=CSS;
    document.head.appendChild(s);
    return()=>document.head.removeChild(s);
  },[]);

  useEffect(()=>{
    apiFetch("/health").then(()=>setDbStatus("ok")).catch(()=>setDbStatus("error"));
    const t=setInterval(()=>apiFetch("/health").then(()=>setDbStatus("ok")).catch(()=>setDbStatus("error")),30000);
    return()=>clearInterval(t);
  },[]);

  useEffect(()=>{
    const tok=ldTok();
    if(!tok){setScreen("auth");return;}
    setTok(tok);
    apiFetch("/user/me").then(me=>{
      const stored=localStorage.getItem("imp_photo_"+me.uid);
      if(stored)me.photoUrl=stored;
      me.isAdmin=me.email===ADMIN_EMAIL||me.is_admin;
      setUser(me);
      const p=new URLSearchParams(location.search);
      setScreen(p.get("room")?"join":"home");
      // Auto daily
      apiFetch("/user/daily",{method:"POST"}).then(({coins,streak})=>{
        setUser(u=>({...u,coins:(u.coins||0)+coins,streak}));
        addToast(`🔥 Daily bonus: +${coins}🪙 (${streak} day streak)`,"success");
      }).catch(()=>{});
    }).catch(()=>{clrTok();setScreen("auth");});
  },[]);

  function addToast(msg,type="info"){
    const id=randId();
    setToasts(t=>[...t,{id,msg,type}]);
    setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),3500);
  }

  function handleLogin(me){
    const stored=localStorage.getItem("imp_photo_"+me.uid);
    if(stored)me.photoUrl=stored;
    me.isAdmin=me.email===ADMIN_EMAIL||me.is_admin;
    setUser(me);
    setScreen("home");
    apiFetch("/user/daily",{method:"POST"}).then(({coins,streak})=>{
      setUser(u=>({...u,coins:(u.coins||0)+coins,streak}));
      addToast(`🔥 Daily bonus: +${coins}🪙 (${streak} day streak)`,"success");
    }).catch(()=>{});
  }

  function onGameStart(room,object,roles,socket){
    setGameData({room,object,roles,socket});
    setScreen("game");
  }

  const inGame=screen==="game";
  const inAuth=screen==="auth"||screen==="loading";
  const contentStyle={
    position:"relative",zIndex:2,
    paddingTop:inAuth?"0":"var(--nav)",
    paddingBottom:inAuth?"0":"calc(var(--nav) + var(--foot))",
    height:"100vh",overflow:"hidden",
  };

  if(screen==="loading") return <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"var(--bg)"}}>
    <Stars/>
    <div style={{position:"relative",zIndex:1,textAlign:"center"}}>
      <div style={{fontFamily:"Syne",fontSize:40,fontWeight:900,background:"linear-gradient(135deg,var(--acc),var(--acc2))",
        WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}} className="pulse">IMPOSTR</div>
    </div>
  </div>;

  return <div style={{height:"100vh",background:"var(--bg)",overflow:"hidden",position:"relative"}}>
    <Stars/>
    {!inAuth&&user&&<TopNav user={user} dbStatus={dbStatus} setScreen={setScreen}/>}
    <Toast toasts={toasts}/>

    <div style={{...contentStyle,display:"flex",flexDirection:"column"}}>
      <div style={{flex:1,overflowY:"auto",overflowX:"hidden"}}>
        {screen==="auth"&&<AuthScreen onLogin={handleLogin}/>}
        {screen==="home"&&user&&<HomeScreen user={user} setScreen={setScreen}/>}
        {(screen==="create"||screen==="join")&&user&&<RoomScreen user={user} initMode={screen} setScreen={setScreen} onGameStart={onGameStart} addToast={addToast}/>}
        {screen==="game"&&user&&gameData&&<GameScreen user={user} setUser={setUser} room={gameData.room} object={gameData.object} roles={gameData.roles} setScreen={setScreen} addToast={addToast}/>}
        {screen==="leaderboard"&&<LeaderboardScreen/>}
        {screen==="matches"&&<MatchesScreen/>}
        {screen==="profile"&&user&&<ProfileScreen user={user} setUser={setUser} addToast={addToast}/>}
        {screen==="admin"&&user?.isAdmin&&<AdminScreen addToast={addToast}/>}
      </div>
    </div>

    {!inAuth&&!inGame&&user&&<BottomNav screen={screen} setScreen={setScreen}/>}
    {!inAuth&&<LegalFooter/>}
  </div>;
}
