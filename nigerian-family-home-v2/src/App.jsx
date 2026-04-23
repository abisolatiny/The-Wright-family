import { useState, useEffect } from "react";
import { db } from "./firebase";
import {
  doc, setDoc, onSnapshot, collection,
  addDoc, updateDoc, deleteDoc, getDocs, writeBatch
} from "firebase/firestore";

// ── Constants ────────────────────────────────────────────────────────
const COLORS = {
  terracotta: "#C1440E", terracottaLight: "#E8663A",
  gold: "#D4A017", goldLight: "#F0C040",
  green: "#2D6A4F", greenLight: "#52B788",
  cream: "#FFF8EE", creamDark: "#F5E6CC",
  brown: "#6B3A2A", text: "#2C1810", textLight: "#7A4A35",
  white: "#FFFFFF", pink: "#E07A5F", blue: "#3D405B", purple: "#81B29A",
};
const MEMBER_COLORS = ["#C1440E", "#D4A017", "#2D6A4F", "#3D405B", "#81B29A", "#E07A5F"];

const NIGERIAN_MEALS = [
  "Jollof Rice","Egusi Soup","Fried Rice","Moi Moi","Akara","Pounded Yam",
  "Pepper Soup","Efo Riro","Ofe Onugbu","Banga Soup","Ofada Rice","Àmàlà",
  "Eba","Semovita","Oha Soup","Catfish Stew","Ogbono Soup","Vegetable Soup",
  "Beans & Plantain","Yam Porridge","Tuwo Shinkafa","Suya","Nkwobi",
  "Bread & Egg","Oats & Fruit","Pancakes","Noodles","Rice & Stew","Yam & Egg",
];

const GROCERY_CATEGORIES = ["Proteins","Vegetables","Grains","Drinks","Condiments","Household"];
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const FULL_DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const MEAL_TIMES = ["Breakfast","Lunch","Dinner"];
const DATE_TYPES = [
  { label:"Birthday", emoji:"🎂" },{ label:"Anniversary", emoji:"💍" },
  { label:"School Event", emoji:"🎒" },{ label:"Prayer Day", emoji:"🙏" },
  { label:"House Event", emoji:"🏠" },{ label:"Other", emoji:"📅" },
];

const HABIT_CATEGORIES = {
  spiritual: { color:"#9B59B6", emoji:"🙏" },
  health:    { color:"#27AE60", emoji:"💪" },
  household: { color:"#E67E22", emoji:"🏠" },
  family:    { color:"#E91E63", emoji:"❤️" },
  school:    { color:"#2980B9", emoji:"📚" },
  work:      { color:"#16A085", emoji:"💼" },
  personal:  { color:"#8E44AD", emoji:"✨" },
};

const MEMBERS = [
  { id:1, name:"Abisola",   emoji:"👩🏾", color: MEMBER_COLORS[0] },
  { id:2, name:"Bankole",   emoji:"👨🏾", color: MEMBER_COLORS[1] },
  { id:3, name:"EniObanke", emoji:"👧🏾", color: MEMBER_COLORS[2] },
  { id:4, name:"Eniiwaju",  emoji:"👦🏾", color: MEMBER_COLORS[3] },
];

const initialChores = [
  { id:"c1", title:"Sweep the compound", memberId:3, day:"Monday",    repeat:"daily",  done:false },
  { id:"c2", title:"Wash the dishes",    memberId:4, day:"Monday",    repeat:"daily",  done:false },
  { id:"c3", title:"Buy groceries",      memberId:1, day:"Wednesday", repeat:"weekly", done:false },
  { id:"c4", title:"Pay NEPA bill",      memberId:2, day:"Friday",    repeat:"weekly", done:false },
  { id:"c5", title:"Mop the floors",     memberId:1, day:"Saturday",  repeat:"weekly", done:false },
];

const initialGroceries = [
  { id:"g1", name:"Garri",         qty:"2kg",       category:"Grains",     bought:false },
  { id:"g2", name:"Palm Oil",      qty:"1 bottle",  category:"Condiments", bought:false },
  { id:"g3", name:"Stock Fish",    qty:"3 pieces",  category:"Proteins",   bought:true  },
  { id:"g4", name:"Tomatoes",      qty:"1 basket",  category:"Vegetables", bought:false },
  { id:"g5", name:"Semovita",      qty:"1 bag",     category:"Grains",     bought:false },
  { id:"g6", name:"Malt Drinks",   qty:"6 cans",    category:"Drinks",     bought:false },
  { id:"g7", name:"Egusi",         qty:"500g",      category:"Condiments", bought:false },
  { id:"g8", name:"Spinach (Efo)", qty:"2 bunches", category:"Vegetables", bought:true  },
];

const today = new Date();
const todayDayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1;
const futureDate = n => { const d=new Date(); d.setDate(d.getDate()+n); return d.toISOString().split("T")[0]; };

const initialMeals = {
  Mon:{ Breakfast:{meal:"Akara & Pap",memberId:1},      Lunch:{meal:"Jollof Rice",memberId:1},          Dinner:{meal:"Egusi Soup & Eba",memberId:1}       },
  Tue:{ Breakfast:{meal:"Bread & Egg",memberId:2},      Lunch:{meal:"",memberId:null},                  Dinner:{meal:"Pepper Soup",memberId:2}            },
  Wed:{ Breakfast:{meal:"Oats & Fruit",memberId:3},     Lunch:{meal:"Fried Rice",memberId:1},           Dinner:{meal:"",memberId:null}                    },
  Thu:{ Breakfast:{meal:"",memberId:null},              Lunch:{meal:"Beans & Plantain",memberId:4},     Dinner:{meal:"Efo Riro & Pounded Yam",memberId:1} },
  Fri:{ Breakfast:{meal:"Moi Moi",memberId:1},          Lunch:{meal:"",memberId:null},                  Dinner:{meal:"Ofada Rice & Stew",memberId:2}      },
  Sat:{ Breakfast:{meal:"Pancakes",memberId:3},         Lunch:{meal:"Nkwobi",memberId:2},               Dinner:{meal:"Suya & Fries",memberId:2}           },
  Sun:{ Breakfast:{meal:"Yam & Egg",memberId:1},        Lunch:{meal:"Ogbono Soup & Amala",memberId:1},  Dinner:{meal:"",memberId:null}                    },
};

const initialDates = [
  { id:"d1", title:"EniObanke's Birthday",          date:futureDate(3),  type:"Birthday",    memberId:3    },
  { id:"d2", title:"Abisola & Bankole Anniversary", date:futureDate(12), type:"Anniversary", memberId:2    },
  { id:"d3", title:"Eniiwaju's School Sports Day",  date:futureDate(7),  type:"School Event",memberId:4    },
  { id:"d4", title:"Family Prayer Sunday",          date:futureDate(18), type:"Prayer Day",  memberId:null },
  { id:"d5", title:"Wright House Meeting",          date:futureDate(25), type:"House Event", memberId:null },
];

const initialRoutines = {
  1: {
    wakeTime:"5:30 AM", sleepTime:"10:00 PM",
    morning:[
      { id:101, text:"Fajr / morning prayers",  done:false, category:"spiritual" },
      { id:102, text:"Morning devotion & Bible", done:false, category:"spiritual" },
      { id:103, text:"Prepare family breakfast", done:false, category:"household" },
      { id:104, text:"30 min walk / exercise",   done:false, category:"health"    },
      { id:105, text:"Review family schedule",   done:false, category:"family"    },
    ],
    evening:[
      { id:106, text:"Cook dinner",              done:false, category:"household" },
      { id:107, text:"Check kids' homework",     done:false, category:"family"    },
      { id:108, text:"Evening prayers",          done:false, category:"spiritual" },
      { id:109, text:"Skincare routine",         done:false, category:"health"    },
    ],
    habits:[
      { id:110, text:"Drink 8 glasses of water", done:false, category:"health"   },
      { id:111, text:"Read for 20 mins",         done:false, category:"personal"  },
    ],
  },
  2: {
    wakeTime:"6:00 AM", sleepTime:"11:00 PM",
    morning:[
      { id:201, text:"Morning prayers",          done:false, category:"spiritual" },
      { id:202, text:"Exercise 45 mins",         done:false, category:"health"    },
      { id:203, text:"Read the news",            done:false, category:"personal"  },
      { id:204, text:"Prepare work bag",         done:false, category:"work"      },
    ],
    evening:[
      { id:205, text:"Family dinner time",       done:false, category:"family"    },
      { id:206, text:"Review work emails",       done:false, category:"work"      },
      { id:207, text:"Night prayers",            done:false, category:"spiritual" },
      { id:208, text:"Plan tomorrow's tasks",    done:false, category:"personal"  },
    ],
    habits:[
      { id:209, text:"No phone after 10pm",      done:false, category:"health"    },
      { id:210, text:"Call a friend or family",  done:false, category:"personal"  },
    ],
  },
  3: {
    wakeTime:"6:30 AM", sleepTime:"9:00 PM",
    morning:[
      { id:301, text:"Morning prayers",          done:false, category:"spiritual" },
      { id:302, text:"Brush & wash up",          done:false, category:"health"    },
      { id:303, text:"Pack school bag",          done:false, category:"school"    },
      { id:304, text:"Eat breakfast",            done:false, category:"health"    },
    ],
    evening:[
      { id:305, text:"Do homework",              done:false, category:"school"    },
      { id:306, text:"Read storybook",           done:false, category:"personal"  },
      { id:307, text:"Night prayers",            done:false, category:"spiritual" },
    ],
    habits:[
      { id:308, text:"Practice piano 20 mins",   done:false, category:"personal"  },
      { id:309, text:"Tidy bedroom",             done:false, category:"household" },
    ],
  },
  4: {
    wakeTime:"6:45 AM", sleepTime:"8:30 PM",
    morning:[
      { id:401, text:"Morning prayers",          done:false, category:"spiritual" },
      { id:402, text:"Brush teeth & wash up",    done:false, category:"health"    },
      { id:403, text:"Get dressed for school",   done:false, category:"school"    },
      { id:404, text:"Eat breakfast",            done:false, category:"health"    },
    ],
    evening:[
      { id:405, text:"Finish homework",          done:false, category:"school"    },
      { id:406, text:"Football practice",        done:false, category:"health"    },
      { id:407, text:"Bath time",               done:false, category:"health"    },
      { id:408, text:"Night prayers",            done:false, category:"spiritual" },
    ],
    habits:[
      { id:409, text:"Read for 15 mins",         done:false, category:"school"    },
      { id:410, text:"Tidy up toys",             done:false, category:"household" },
    ],
  },
};

// ── Helpers ───────────────────────────────────────────────────────────
const getHour     = () => new Date().getHours();
const getGreeting = () => { const h=getHour(); return h<12?"Good morning":h<17?"Good afternoon":"Good evening"; };
const formatDate  = s  => new Date(s).toLocaleDateString("en-NG",{weekday:"short",month:"short",day:"numeric"});
const getDaysUntil= s  => { const a=new Date();a.setHours(0,0,0,0);const b=new Date(s);b.setHours(0,0,0,0);return Math.round((b-a)/86400000); };

const ankraPattern = `<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60'><rect width='60' height='60' fill='none'/><circle cx='30' cy='30' r='8' fill='none' stroke='rgba(212,160,23,0.15)' stroke-width='2'/><circle cx='30' cy='30' r='14' fill='none' stroke='rgba(193,68,14,0.1)' stroke-width='1'/><line x1='0' y1='30' x2='60' y2='30' stroke='rgba(212,160,23,0.08)' stroke-width='1'/><line x1='30' y1='0' x2='30' y2='60' stroke='rgba(212,160,23,0.08)' stroke-width='1'/><path d='M0 0 L15 15 M45 15 L60 0 M0 60 L15 45 M45 45 L60 60' stroke='rgba(193,68,14,0.07)' stroke-width='1.5' fill='none'/></svg>`;

// ── Shared Styles ─────────────────────────────────────────────────────
const S = {
  app:      { fontFamily:"'DM Sans', sans-serif", background:COLORS.cream, minHeight:"100vh", maxWidth:480, margin:"0 auto", position:"relative", overflowX:"hidden" },
  header:   { background:`linear-gradient(135deg,${COLORS.terracotta} 0%,${COLORS.terracottaLight} 100%)`, padding:"20px 20px 16px", position:"relative", overflow:"hidden" },
  hPattern: { position:"absolute", top:0, left:0, right:0, bottom:0, backgroundImage:`url("data:image/svg+xml,${encodeURIComponent(ankraPattern)}")`, backgroundRepeat:"repeat", opacity:0.6 },
  greeting: { fontFamily:"'Playfair Display', serif", color:COLORS.white, fontSize:22, fontWeight:700, position:"relative", zIndex:1, margin:0, textShadow:"0 1px 3px rgba(0,0,0,0.2)" },
  subHead:  { color:"rgba(255,255,255,0.85)", fontSize:13, position:"relative", zIndex:1, margin:"4px 0 0" },
  nav:      { position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:COLORS.white, borderTop:`3px solid ${COLORS.creamDark}`, display:"flex", justifyContent:"space-around", padding:"8px 0 12px", zIndex:100, boxShadow:"0 -4px 20px rgba(0,0,0,0.08)" },
  navBtn:   a=>({ background:"none", border:"none", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3, padding:"4px 6px", color:a?COLORS.terracotta:COLORS.textLight, fontFamily:"'DM Sans', sans-serif", fontSize:9, fontWeight:a?700:400, transition:"all 0.2s" }),
  navIcon:  a=>({ fontSize:17, transform:a?"scale(1.2)":"scale(1)", transition:"transform 0.2s" }),
  content:  { padding:"16px 16px 100px" },
  card:     { background:COLORS.white, borderRadius:16, padding:16, marginBottom:12, boxShadow:"0 2px 12px rgba(44,24,16,0.08)", border:`1px solid ${COLORS.creamDark}`, position:"relative" },
  cardTitle:{ fontFamily:"'Playfair Display', serif", color:COLORS.brown, fontSize:16, fontWeight:700, margin:"0 0 12px", display:"flex", alignItems:"center", gap:6 },
  secTitle: { fontFamily:"'Playfair Display', serif", color:COLORS.terracotta, fontSize:18, fontWeight:700, margin:"0 0 12px", display:"flex", alignItems:"center", gap:6 },
  chip:     c=>({ display:"inline-flex", alignItems:"center", gap:4, background:c+"20", color:c, border:`1.5px solid ${c}40`, borderRadius:20, padding:"4px 10px", fontSize:12, fontWeight:600 }),
  btn:      v=>({ background:v==="primary"||!v?COLORS.terracotta:v==="green"?COLORS.green:v==="gold"?COLORS.gold:COLORS.creamDark, color:v==="ghost"?COLORS.brown:COLORS.white, border:"none", borderRadius:10, padding:"10px 16px", fontFamily:"'DM Sans', sans-serif", fontSize:13, fontWeight:600, cursor:"pointer", transition:"all 0.2s", display:"inline-flex", alignItems:"center", gap:6 }),
  input:    { width:"100%", padding:"10px 12px", border:`2px solid ${COLORS.creamDark}`, borderRadius:10, fontFamily:"'DM Sans', sans-serif", fontSize:13, color:COLORS.text, background:COLORS.cream, outline:"none", boxSizing:"border-box" },
  select:   { width:"100%", padding:"10px 12px", border:`2px solid ${COLORS.creamDark}`, borderRadius:10, fontFamily:"'DM Sans', sans-serif", fontSize:13, color:COLORS.text, background:COLORS.cream, outline:"none", boxSizing:"border-box" },
  label:    { fontSize:11, fontWeight:700, color:COLORS.textLight, textTransform:"uppercase", letterSpacing:0.5, display:"block", marginBottom:4 },
  row:      { display:"flex", gap:8, alignItems:"center" },
  tag:      c=>({ background:c, color:COLORS.white, borderRadius:6, padding:"2px 8px", fontSize:11, fontWeight:700 }),
  modal:    { position:"fixed", inset:0, background:"rgba(44,24,16,0.55)", display:"flex", alignItems:"flex-end", justifyContent:"center", zIndex:200 },
  modalBox: { background:COLORS.white, borderRadius:"20px 20px 0 0", padding:20, width:"100%", maxWidth:480, maxHeight:"88vh", overflowY:"auto" },
};

// ── Loading Screen ────────────────────────────────────────────────────
const LoadingScreen = () => (
  <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:COLORS.cream}}>
    <div style={{fontSize:48,marginBottom:16}}>🏠</div>
    <div style={{fontFamily:"'Playfair Display', serif",fontSize:22,fontWeight:700,color:COLORS.terracotta,marginBottom:8}}>Wright Family Home</div>
    <div style={{fontSize:13,color:COLORS.textLight}}>Connecting to Firebase...</div>
    <div style={{marginTop:24,width:40,height:4,borderRadius:2,background:COLORS.creamDark,overflow:"hidden"}}>
      <div style={{height:"100%",background:COLORS.terracotta,borderRadius:2,animation:"load 1.2s ease-in-out infinite"}}/>
    </div>
    <style>{`@keyframes load{0%{width:0%}50%{width:100%}100%{width:0%}}`}</style>
  </div>
);

// ── Avatar ────────────────────────────────────────────────────────────
const Avatar = ({ member, size=32, showName=false }) => (
  <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
    <div style={{ width:size, height:size, borderRadius:"50%", background:member.color+"25", border:`2px solid ${member.color}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.55 }}>{member.emoji}</div>
    {showName && <span style={{ fontSize:10, color:COLORS.textLight, fontWeight:600 }}>{member.name}</span>}
  </div>
);

// ── HOME ──────────────────────────────────────────────────────────────
const HomeTab = ({ members, chores, groceries, meals, dates, routines }) => {
  const todayName  = FULL_DAYS[todayDayIndex];
  const todayShort = DAYS[todayDayIndex];
  const todayChores   = chores.filter(c=>c.day===todayName&&!c.done);
  const tonightDinner = meals[todayShort]?.Dinner?.meal;
  const dinnerMId     = meals[todayShort]?.Dinner?.memberId;
  const upcomingDates = dates.map(d=>({...d,daysUntil:getDaysUntil(d.date)})).filter(d=>d.daysUntil>=0&&d.daysUntil<=7).sort((a,b)=>a.daysUntil-b.daysUntil);
  const lowGroceries  = groceries.filter(g=>!g.bought).length;
  const routineSummary = members.map(m=>{
    const r=routines[m.id]||{morning:[],evening:[],habits:[]};
    const all=[...(r.morning||[]),...(r.evening||[]),...(r.habits||[])];
    return { member:m, done:all.filter(i=>i.done).length, total:all.length };
  });

  return (
    <div>
      <div style={{...S.card, background:`linear-gradient(135deg,${COLORS.green} 0%,${COLORS.greenLight} 100%)`, border:"none"}}>
        <div style={{fontSize:11,fontWeight:700,letterSpacing:1,color:"rgba(255,255,255,0.8)",marginBottom:4}}>🍲 TONIGHT'S DINNER</div>
        <div style={{fontFamily:"'Playfair Display', serif",fontSize:20,fontWeight:700,color:COLORS.white}}>{tonightDinner||"Not planned yet"}</div>
        {dinnerMId&&(()=>{const m=members.find(x=>x.id===dinnerMId);return m?<div style={{marginTop:6,opacity:0.85,fontSize:12,color:COLORS.white}}>Planned by {m.emoji} {m.name}</div>:null;})()}
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>⚡ Today's Routine Check-in</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {routineSummary.map(({member,done,total})=>{
            const pct=total?Math.round((done/total)*100):0;
            return (
              <div key={member.id} style={{background:member.color+"10",borderRadius:12,padding:"10px 12px",border:`1px solid ${member.color}30`}}>
                <div style={{...S.row,marginBottom:6}}><Avatar member={member} size={26}/><div style={{fontSize:12,fontWeight:700,color:COLORS.text}}>{member.name}</div></div>
                <div style={{height:6,background:COLORS.creamDark,borderRadius:3,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${pct}%`,background:member.color,borderRadius:3,transition:"width 0.4s"}}/>
                </div>
                <div style={{fontSize:10,color:COLORS.textLight,marginTop:4}}>{done}/{total} · {pct}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {todayChores.length>0&&(
        <div style={S.card}>
          <div style={S.cardTitle}>🧹 Chores Due Today</div>
          {todayChores.slice(0,3).map(c=>{
            const m=members.find(x=>x.id===c.memberId);
            return (
              <div key={c.id} style={{...S.row,padding:"8px 0",borderBottom:`1px solid ${COLORS.creamDark}`}}>
                {m&&<Avatar member={m} size={28}/>}
                <div style={{flex:1}}>
                  <div style={{fontSize:13,fontWeight:600,color:COLORS.text}}>{c.title}</div>
                  {m&&<div style={{fontSize:11,color:COLORS.textLight}}>{m.name}</div>}
                </div>
                <span style={S.chip(COLORS.gold)}>{c.repeat}</span>
              </div>
            );
          })}
        </div>
      )}

      {upcomingDates.length>0&&(
        <div style={S.card}>
          <div style={S.cardTitle}>📅 Coming Up This Week</div>
          {upcomingDates.map(d=>{
            const dt=DATE_TYPES.find(x=>x.label===d.type);
            return (
              <div key={d.id} style={{...S.row,padding:"8px 0",borderBottom:`1px solid ${COLORS.creamDark}`}}>
                <div style={{fontSize:22}}>{dt?.emoji||"📅"}</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:13,fontWeight:600,color:COLORS.text}}>{d.title}</div>
                  <div style={{fontSize:11,color:COLORS.textLight}}>{formatDate(d.date)}</div>
                </div>
                <span style={S.tag(d.daysUntil===0?COLORS.terracotta:COLORS.green)}>{d.daysUntil===0?"Today":`${d.daysUntil}d`}</span>
              </div>
            );
          })}
        </div>
      )}

      <div style={S.card}>
        <div style={S.cardTitle}>🛒 Grocery Status</div>
        <div style={{...S.row,justifyContent:"space-between"}}>
          <div style={{fontSize:13,color:COLORS.text}}>{lowGroceries} items still needed</div>
          <span style={S.chip(lowGroceries>4?COLORS.terracotta:COLORS.green)}>{groceries.filter(g=>g.bought).length}/{groceries.length} bought</span>
        </div>
        <div style={{height:8,background:COLORS.creamDark,borderRadius:4,overflow:"hidden",marginTop:10}}>
          <div style={{height:"100%",width:`${groceries.length?Math.round((groceries.filter(g=>g.bought).length/groceries.length)*100):0}%`,background:COLORS.green,borderRadius:4,transition:"width 0.4s"}}/>
        </div>
      </div>
    </div>
  );
};

// ── CHORES ────────────────────────────────────────────────────────────
const ChoresTab = ({ members, chores, onToggle, onAdd, onDelete }) => {
  const [filterDay,setFilterDay]=useState("All");
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState({title:"",memberId:1,day:"Monday",repeat:"daily"});

  const filtered = filterDay==="All" ? chores : chores.filter(c=>c.day===filterDay);

  const handleAdd = () => {
    if(!form.title.trim())return;
    onAdd({...form, memberId:Number(form.memberId), done:false});
    setForm({title:"",memberId:1,day:"Monday",repeat:"daily"});
    setShowAdd(false);
  };

  return (
    <div>
      <div style={{...S.row,justifyContent:"space-between",marginBottom:14}}>
        <div style={S.secTitle}>🧹 Chores</div>
        <button style={S.btn("primary")} onClick={()=>setShowAdd(!showAdd)}>+ Add</button>
      </div>

      {showAdd&&(
        <div style={{...S.card,border:`2px dashed ${COLORS.terracotta}50`}}>
          <div style={S.cardTitle}>New Chore</div>
          <label style={S.label}>Task</label>
          <input style={{...S.input,marginBottom:10}} placeholder="e.g. Sweep the compound" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/>
          <label style={S.label}>Assigned to</label>
          <select style={{...S.select,marginBottom:10}} value={form.memberId} onChange={e=>setForm(f=>({...f,memberId:e.target.value}))}>
            {members.map(m=><option key={m.id} value={m.id}>{m.emoji} {m.name}</option>)}
          </select>
          <label style={S.label}>Day</label>
          <select style={{...S.select,marginBottom:10}} value={form.day} onChange={e=>setForm(f=>({...f,day:e.target.value}))}>
            {FULL_DAYS.map(d=><option key={d}>{d}</option>)}
          </select>
          <label style={S.label}>Repeat</label>
          <select style={{...S.select,marginBottom:14}} value={form.repeat} onChange={e=>setForm(f=>({...f,repeat:e.target.value}))}>
            <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="once">Once</option>
          </select>
          <div style={S.row}>
            <button style={{...S.btn("green"),flex:1,justifyContent:"center"}} onClick={handleAdd}>✓ Save Chore</button>
            <button style={{...S.btn("ghost"),flex:1,justifyContent:"center"}} onClick={()=>setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div style={{display:"flex",gap:6,marginBottom:14,overflowX:"auto",paddingBottom:4}}>
        {["All",...FULL_DAYS].map(d=>(
          <button key={d} onClick={()=>setFilterDay(d)} style={{padding:"6px 12px",border:`2px solid ${filterDay===d?COLORS.terracotta:COLORS.creamDark}`,borderRadius:20,background:filterDay===d?COLORS.terracotta+"15":COLORS.white,cursor:"pointer",fontFamily:"'DM Sans', sans-serif",fontSize:12,fontWeight:600,color:filterDay===d?COLORS.terracotta:COLORS.textLight,flexShrink:0,whiteSpace:"nowrap"}}>
            {d==="All"?"All":d.slice(0,3)}
          </button>
        ))}
      </div>

      {filtered.length===0&&<div style={{textAlign:"center",padding:"40px 0",color:COLORS.textLight,fontSize:14}}>No chores for this day 🎉</div>}

      {filtered.map(c=>{
        const m=members.find(x=>x.id===c.memberId);
        return (
          <div key={c.id} style={{...S.card,opacity:c.done?0.6:1,border:`1.5px solid ${c.done?COLORS.green:COLORS.creamDark}`}}>
            <div style={S.row}>
              <button onClick={()=>onToggle(c.id,c.done)} style={{width:28,height:28,borderRadius:8,border:`2px solid ${c.done?COLORS.green:COLORS.creamDark}`,background:c.done?COLORS.green:"transparent",cursor:"pointer",fontSize:14,color:COLORS.white,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{c.done?"✓":""}</button>
              <div style={{flex:1}}>
                <div style={{fontSize:14,fontWeight:700,color:COLORS.text,textDecoration:c.done?"line-through":"none"}}>{c.title}</div>
                <div style={{...S.row,gap:6,marginTop:4,flexWrap:"wrap"}}>
                  {m&&<span style={S.chip(m.color)}>{m.emoji} {m.name}</span>}
                  <span style={S.chip(COLORS.gold)}>{c.day.slice(0,3)}</span>
                  <span style={S.chip(COLORS.blue)}>{c.repeat}</span>
                </div>
              </div>
              <button onClick={()=>onDelete(c.id)} style={{background:"none",border:"none",cursor:"pointer",color:COLORS.textLight,fontSize:20,padding:"0 4px"}}>×</button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── GROCERIES ─────────────────────────────────────────────────────────
const GroceriesTab = ({ groceries, onToggle, onAdd, onDelete }) => {
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState({name:"",qty:"",category:"Grains"});
  const [filterCat,setFilterCat]=useState("All");

  const filtered = filterCat==="All" ? groceries : groceries.filter(g=>g.category===filterCat);
  const bought   = filtered.filter(g=>g.bought).length;

  const handleAdd = () => {
    if(!form.name.trim())return;
    onAdd({...form, bought:false});
    setForm({name:"",qty:"",category:"Grains"});
    setShowAdd(false);
  };

  return (
    <div>
      <div style={{...S.row,justifyContent:"space-between",marginBottom:14}}>
        <div style={S.secTitle}>🛒 Groceries</div>
        <button style={S.btn("primary")} onClick={()=>setShowAdd(!showAdd)}>+ Add</button>
      </div>

      {showAdd&&(
        <div style={{...S.card,border:`2px dashed ${COLORS.terracotta}50`}}>
          <label style={S.label}>Item name</label>
          <input style={{...S.input,marginBottom:10}} placeholder="e.g. Garri" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/>
          <label style={S.label}>Quantity</label>
          <input style={{...S.input,marginBottom:10}} placeholder="e.g. 2kg" value={form.qty} onChange={e=>setForm(f=>({...f,qty:e.target.value}))}/>
          <label style={S.label}>Category</label>
          <select style={{...S.select,marginBottom:14}} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
            {GROCERY_CATEGORIES.map(c=><option key={c}>{c}</option>)}
          </select>
          <div style={S.row}>
            <button style={{...S.btn("green"),flex:1,justifyContent:"center"}} onClick={handleAdd}>✓ Add Item</button>
            <button style={{...S.btn("ghost"),flex:1,justifyContent:"center"}} onClick={()=>setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div style={{...S.card,padding:"10px 14px",marginBottom:12}}>
        <div style={{...S.row,justifyContent:"space-between",marginBottom:8}}>
          <span style={{fontSize:13,color:COLORS.textLight}}>{bought}/{filtered.length} items bought</span>
          <span style={S.chip(COLORS.green)}>{filtered.length-bought} left</span>
        </div>
        <div style={{height:6,background:COLORS.creamDark,borderRadius:3,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${filtered.length?Math.round((bought/filtered.length)*100):0}%`,background:COLORS.green,borderRadius:3,transition:"width 0.4s"}}/>
        </div>
      </div>

      <div style={{display:"flex",gap:6,marginBottom:14,overflowX:"auto",paddingBottom:4}}>
        {["All",...GROCERY_CATEGORIES].map(c=>(
          <button key={c} onClick={()=>setFilterCat(c)} style={{padding:"6px 12px",border:`2px solid ${filterCat===c?COLORS.terracotta:COLORS.creamDark}`,borderRadius:20,background:filterCat===c?COLORS.terracotta+"15":COLORS.white,cursor:"pointer",fontFamily:"'DM Sans', sans-serif",fontSize:12,fontWeight:600,color:filterCat===c?COLORS.terracotta:COLORS.textLight,flexShrink:0,whiteSpace:"nowrap"}}>{c}</button>
        ))}
      </div>

      {filtered.map(g=>(
        <div key={g.id} style={{...S.card,opacity:g.bought?0.55:1,border:`1.5px solid ${g.bought?COLORS.green:COLORS.creamDark}`}}>
          <div style={S.row}>
            <button onClick={()=>onToggle(g.id,g.bought)} style={{width:28,height:28,borderRadius:8,border:`2px solid ${g.bought?COLORS.green:COLORS.creamDark}`,background:g.bought?COLORS.green:"transparent",cursor:"pointer",fontSize:14,color:COLORS.white,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{g.bought?"✓":""}</button>
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:700,color:COLORS.text,textDecoration:g.bought?"line-through":"none"}}>{g.name}</div>
              <div style={{...S.row,gap:6,marginTop:3}}><span style={S.chip(COLORS.gold)}>{g.qty}</span><span style={S.chip(COLORS.blue)}>{g.category}</span></div>
            </div>
            <button onClick={()=>onDelete(g.id)} style={{background:"none",border:"none",cursor:"pointer",color:COLORS.textLight,fontSize:20}}>×</button>
          </div>
        </div>
      ))}
    </div>
  );
};

// ── DATES ─────────────────────────────────────────────────────────────
const DatesTab = ({ members, dates, onAdd, onDelete }) => {
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState({title:"",date:"",type:"Birthday",memberId:""});

  const sorted = [...dates].sort((a,b)=>new Date(a.date)-new Date(b.date));

  const handleAdd = () => {
    if(!form.title.trim()||!form.date)return;
    onAdd({...form, memberId:form.memberId?Number(form.memberId):null});
    setForm({title:"",date:"",type:"Birthday",memberId:""});
    setShowAdd(false);
  };

  return (
    <div>
      <div style={{...S.row,justifyContent:"space-between",marginBottom:14}}>
        <div style={S.secTitle}>📅 Family Dates</div>
        <button style={S.btn("primary")} onClick={()=>setShowAdd(!showAdd)}>+ Add</button>
      </div>

      {showAdd&&(
        <div style={{...S.card,border:`2px dashed ${COLORS.terracotta}50`}}>
          <label style={S.label}>Event title</label>
          <input style={{...S.input,marginBottom:10}} placeholder="e.g. Grandma's birthday" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/>
          <label style={S.label}>Date</label>
          <input type="date" style={{...S.input,marginBottom:10}} value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/>
          <label style={S.label}>Type</label>
          <select style={{...S.select,marginBottom:10}} value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
            {DATE_TYPES.map(t=><option key={t.label} value={t.label}>{t.emoji} {t.label}</option>)}
          </select>
          <label style={S.label}>Member (optional)</label>
          <select style={{...S.select,marginBottom:14}} value={form.memberId} onChange={e=>setForm(f=>({...f,memberId:e.target.value}))}>
            <option value="">— None —</option>
            {members.map(m=><option key={m.id} value={m.id}>{m.emoji} {m.name}</option>)}
          </select>
          <div style={S.row}>
            <button style={{...S.btn("green"),flex:1,justifyContent:"center"}} onClick={handleAdd}>✓ Save Date</button>
            <button style={{...S.btn("ghost"),flex:1,justifyContent:"center"}} onClick={()=>setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      {sorted.map(d=>{
        const dt=DATE_TYPES.find(x=>x.label===d.type);
        const m=members.find(x=>x.id===d.memberId);
        const days=getDaysUntil(d.date);
        const isToday=days===0, isPast=days<0;
        return (
          <div key={d.id} style={{...S.card,opacity:isPast?0.5:1,border:`1.5px solid ${isToday?COLORS.terracotta:COLORS.creamDark}`}}>
            <div style={S.row}>
              <div style={{fontSize:28,minWidth:36}}>{dt?.emoji||"📅"}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:14,fontWeight:700,color:COLORS.text}}>{d.title}</div>
                <div style={{...S.row,gap:6,marginTop:4,flexWrap:"wrap"}}>
                  <span style={S.chip(COLORS.gold)}>{formatDate(d.date)}</span>
                  {m&&<span style={S.chip(m.color)}>{m.emoji} {m.name}</span>}
                  <span style={S.chip(isToday?COLORS.terracotta:isPast?COLORS.textLight:COLORS.green)}>{isToday?"Today!":isPast?`${Math.abs(days)}d ago`:`In ${days}d`}</span>
                </div>
              </div>
              <button onClick={()=>onDelete(d.id)} style={{background:"none",border:"none",cursor:"pointer",color:COLORS.textLight,fontSize:20}}>×</button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── MEALS ─────────────────────────────────────────────────────────────
const MealsTab = ({ members, meals, onUpdateMeal }) => {
  const [activeDay,setActiveDay]=useState(DAYS[todayDayIndex]);
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState({meal:"",memberId:""});

  const startEdit=(time)=>{
    const cur=meals[activeDay]?.[time]||{meal:"",memberId:null};
    setForm({meal:cur.meal||"",memberId:cur.memberId||""});
    setEditing(time);
  };

  const saveEdit=()=>{
    if(!editing)return;
    onUpdateMeal(activeDay, editing, {meal:form.meal, memberId:form.memberId?Number(form.memberId):null});
    setEditing(null);
  };

  return (
    <div>
      <div style={{...S.secTitle,marginBottom:14}}>🍲 Meal Planner</div>

      <div style={{display:"flex",gap:6,marginBottom:16,overflowX:"auto",paddingBottom:4}}>
        {DAYS.map((d,i)=>(
          <button key={d} onClick={()=>setActiveDay(d)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:"8px 10px",border:`2px solid ${activeDay===d?COLORS.terracotta:COLORS.creamDark}`,borderRadius:12,background:activeDay===d?COLORS.terracotta+"15":COLORS.white,cursor:"pointer",flexShrink:0,minWidth:44}}>
            <span style={{fontSize:11,fontWeight:700,color:activeDay===d?COLORS.terracotta:COLORS.textLight}}>{d}</span>
            {i===todayDayIndex&&<div style={{width:5,height:5,borderRadius:"50%",background:COLORS.terracotta}}/>}
          </button>
        ))}
      </div>

      {MEAL_TIMES.map(time=>{
        const entry=meals[activeDay]?.[time]||{meal:"",memberId:null};
        const m=members.find(x=>x.id===entry.memberId);
        return (
          <div key={time} style={S.card}>
            <div style={{...S.row,justifyContent:"space-between",marginBottom:entry.meal?10:0}}>
              <div style={{fontSize:13,fontWeight:700,color:COLORS.textLight,textTransform:"uppercase",letterSpacing:0.5}}>{time==="Breakfast"?"☀️ Breakfast":time==="Lunch"?"🌤 Lunch":"🌙 Dinner"}</div>
              <button onClick={()=>startEdit(time)} style={{...S.btn("ghost"),padding:"4px 10px",fontSize:12}}>{entry.meal?"Edit":"+ Plan"}</button>
            </div>
            {entry.meal?(
              <div>
                <div style={{fontFamily:"'Playfair Display', serif",fontSize:16,fontWeight:700,color:COLORS.brown}}>{entry.meal}</div>
                {m&&<div style={{...S.row,gap:6,marginTop:6}}><Avatar member={m} size={20}/><span style={{fontSize:12,color:COLORS.textLight}}>by {m.name}</span></div>}
              </div>
            ):(
              <div style={{fontSize:13,color:COLORS.textLight,fontStyle:"italic"}}>Not planned yet</div>
            )}
          </div>
        );
      })}

      {editing&&(
        <div style={S.modal} onClick={()=>setEditing(null)}>
          <div style={S.modalBox} onClick={e=>e.stopPropagation()}>
            <div style={{fontFamily:"'Playfair Display', serif",fontSize:16,fontWeight:700,color:COLORS.brown,marginBottom:14}}>
              {editing==="Breakfast"?"☀️":editing==="Lunch"?"🌤":"🌙"} {activeDay} — {editing}
            </div>
            <label style={S.label}>Meal</label>
            <input list="meals-list" style={{...S.input,marginBottom:10}} placeholder="e.g. Jollof Rice" value={form.meal} onChange={e=>setForm(f=>({...f,meal:e.target.value}))}/>
            <datalist id="meals-list">{NIGERIAN_MEALS.map(m=><option key={m} value={m}/>)}</datalist>
            <label style={S.label}>Who's cooking?</label>
            <select style={{...S.select,marginBottom:16}} value={form.memberId} onChange={e=>setForm(f=>({...f,memberId:e.target.value}))}>
              <option value="">— Select —</option>
              {members.map(m=><option key={m.id} value={m.id}>{m.emoji} {m.name}</option>)}
            </select>
            <button style={{...S.btn("green"),width:"100%",justifyContent:"center"}} onClick={saveEdit}>💾 Save Meal</button>
          </div>
        </div>
      )}
    </div>
  );
};

// ── ROUTINES ──────────────────────────────────────────────────────────
const TIME_PRESETS_WAKE=["5:00 AM","5:30 AM","6:00 AM","6:30 AM","7:00 AM","7:30 AM"];
const TIME_PRESETS_SLEEP=["8:00 PM","8:30 PM","9:00 PM","9:30 PM","10:00 PM","10:30 PM","11:00 PM"];

const RoutinesTab = ({ members, routines, onToggleItem, onAddItem, onDeleteItem, onSaveTime }) => {
  const [activeMember,setActiveMember]=useState(1);
  const [view,setView]=useState("mine");
  const [addingTo,setAddingTo]=useState(null);
  const [newItem,setNewItem]=useState({text:"",category:"personal"});
  const [editingTime,setEditingTime]=useState(null);
  const [timeVal,setTimeVal]=useState("");

  const memberData=routines[activeMember]||{morning:[],evening:[],habits:[],wakeTime:"",sleepTime:""};
  const activeMemberObj=members.find(m=>m.id===activeMember);

  const Section=({title,icon,section,items,color})=>(
    <div style={S.card}>
      <div style={{...S.row,justifyContent:"space-between",marginBottom:10}}>
        <div style={{fontFamily:"'Playfair Display', serif",fontSize:15,fontWeight:700,color:COLORS.brown,display:"flex",gap:6,alignItems:"center"}}>
          <span>{icon}</span>{title}<span style={S.tag(color)}>{items.filter(i=>i.done).length}/{items.length}</span>
        </div>
        <button onClick={()=>setAddingTo(addingTo===section?null:section)} style={{...S.btn("ghost"),padding:"6px 10px",fontSize:12}}>+ Add</button>
      </div>

      {addingTo===section&&(
        <div style={{background:COLORS.cream,borderRadius:10,padding:12,marginBottom:10,border:`2px dashed ${color}50`}}>
          <input style={{...S.input,marginBottom:8}} placeholder="Add a task..." value={newItem.text} onChange={e=>setNewItem(n=>({...n,text:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&onAddItem(activeMember,section,newItem,()=>{setNewItem({text:"",category:"personal"});setAddingTo(null);})}/>
          <div style={{...S.row,gap:8}}>
            <select style={{...S.select,flex:1}} value={newItem.category} onChange={e=>setNewItem(n=>({...n,category:e.target.value}))}>
              {Object.keys(HABIT_CATEGORIES).map(c=><option key={c} value={c}>{HABIT_CATEGORIES[c].emoji} {c}</option>)}
            </select>
            <button style={{...S.btn("green"),padding:"10px 14px"}} onClick={()=>onAddItem(activeMember,section,newItem,()=>{setNewItem({text:"",category:"personal"});setAddingTo(null);})}>Add</button>
          </div>
        </div>
      )}

      {items.length===0&&addingTo!==section&&(
        <div style={{fontSize:13,color:COLORS.textLight,textAlign:"center",padding:"8px 0"}}>No tasks yet — tap "+ Add" to start!</div>
      )}

      {items.map(item=>{
        const cat=HABIT_CATEGORIES[item.category]||HABIT_CATEGORIES.personal;
        return(
          <div key={item.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 0",borderBottom:`1px solid ${COLORS.creamDark}`,opacity:item.done?0.5:1,transition:"opacity 0.3s"}}>
            <button onClick={()=>onToggleItem(activeMember,section,item.id,item.done)} style={{width:24,height:24,borderRadius:6,border:`2px solid ${activeMemberObj?.color||color}`,background:item.done?(activeMemberObj?.color||color):"transparent",cursor:"pointer",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"all 0.2s",color:COLORS.white}}>{item.done?"✓":""}</button>
            <div style={{flex:1}}>
              <div style={{fontSize:13,fontWeight:600,color:COLORS.text,textDecoration:item.done?"line-through":"none"}}>{item.text}</div>
              <div style={{...S.row,gap:4,marginTop:3}}><span style={{fontSize:10}}>{cat.emoji}</span><span style={{fontSize:10,color:cat.color,fontWeight:600}}>{item.category}</span></div>
            </div>
            <button onClick={()=>onDeleteItem(activeMember,section,item.id)} style={{background:"none",border:"none",cursor:"pointer",color:COLORS.textLight,fontSize:16}}>×</button>
          </div>
        );
      })}
    </div>
  );

  const FamilyView=()=>(
    <div>
      {members.map(m=>{
        const r=routines[m.id]||{morning:[],evening:[],habits:[]};
        const all=[...(r.morning||[]),...(r.evening||[]),...(r.habits||[])];
        const done=all.filter(i=>i.done).length;
        const pct=all.length?Math.round((done/all.length)*100):0;
        const pending=all.filter(i=>!i.done);
        return(
          <div key={m.id} style={{...S.card,border:`2px solid ${m.color}25`}}>
            <div style={{...S.row,marginBottom:10}}>
              <Avatar member={m} size={42}/>
              <div style={{flex:1}}>
                <div style={{fontFamily:"'Playfair Display', serif",fontSize:15,fontWeight:700,color:COLORS.text}}>{m.name}</div>
                <div style={{fontSize:11,color:COLORS.textLight,marginTop:2}}>🌅 {r.wakeTime||"—"} &nbsp;·&nbsp; 🌙 {r.sleepTime||"—"}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:22,fontWeight:700,color:m.color}}>{pct}%</div>
                <div style={{fontSize:10,color:COLORS.textLight}}>{done}/{all.length} done</div>
              </div>
            </div>
            <div style={{height:8,background:COLORS.creamDark,borderRadius:4,overflow:"hidden",marginBottom:10}}>
              <div style={{height:"100%",width:`${pct}%`,background:m.color,borderRadius:4,transition:"width 0.4s"}}/>
            </div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
              {pending.slice(0,3).map(i=>{const cat=HABIT_CATEGORIES[i.category]||HABIT_CATEGORIES.personal;return<span key={i.id} style={{...S.chip(cat.color),fontSize:11}}>{cat.emoji} {i.text}</span>;})}
              {pending.length>3&&<span style={S.chip(COLORS.textLight)}>+{pending.length-3} more</span>}
              {pending.length===0&&<span style={{fontSize:12,color:COLORS.green,fontWeight:600}}>🎉 All done!</span>}
            </div>
          </div>
        );
      })}
    </div>
  );

  return(
    <div>
      <div style={{...S.row,gap:6,marginBottom:14,background:COLORS.creamDark,borderRadius:12,padding:4}}>
        {[{id:"mine",label:"My Routine",icon:"👤"},{id:"family",label:"Family View",icon:"👨‍👩‍👧‍👦"}].map(v=>(
          <button key={v.id} onClick={()=>setView(v.id)} style={{flex:1,padding:"8px 0",border:"none",borderRadius:9,background:view===v.id?COLORS.white:"transparent",cursor:"pointer",fontFamily:"'DM Sans', sans-serif",fontSize:12,fontWeight:700,color:view===v.id?COLORS.terracotta:COLORS.textLight,transition:"all 0.2s",boxShadow:view===v.id?"0 2px 8px rgba(0,0,0,0.1)":"none"}}>
            {v.icon} {v.label}
          </button>
        ))}
      </div>

      {view==="family"?<FamilyView/>:(
        <>
          <div style={{display:"flex",gap:8,marginBottom:14,overflowX:"auto",paddingBottom:4}}>
            {members.map(m=>(
              <button key={m.id} onClick={()=>setActiveMember(m.id)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"8px 14px",border:`2px solid ${activeMember===m.id?m.color:COLORS.creamDark}`,borderRadius:12,background:activeMember===m.id?m.color+"15":COLORS.white,cursor:"pointer",flexShrink:0,transition:"all 0.2s"}}>
                <div style={{fontSize:24}}>{m.emoji}</div>
                <div style={{fontSize:11,fontWeight:700,color:activeMember===m.id?m.color:COLORS.textLight}}>{m.name}</div>
              </button>
            ))}
          </div>

          <div style={{...S.card,background:`linear-gradient(135deg,${activeMemberObj?.color}15,${activeMemberObj?.color}05)`,border:`2px solid ${activeMemberObj?.color}30`,marginBottom:14}}>
            <div style={{...S.row,justifyContent:"space-around"}}>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:26}}>🌅</div>
                <div style={{fontSize:10,color:COLORS.textLight,fontWeight:700,marginTop:2,letterSpacing:0.5}}>WAKE UP</div>
                <button onClick={()=>{setEditingTime("wake");setTimeVal(memberData.wakeTime||"");}} style={{fontFamily:"'Playfair Display', serif",fontSize:18,fontWeight:700,color:activeMemberObj?.color||COLORS.terracotta,background:"none",border:"none",cursor:"pointer",marginTop:4,display:"block"}}>{memberData.wakeTime||"Set time"}</button>
              </div>
              <div style={{width:1,background:COLORS.creamDark}}/>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:26}}>🌙</div>
                <div style={{fontSize:10,color:COLORS.textLight,fontWeight:700,marginTop:2,letterSpacing:0.5}}>BEDTIME</div>
                <button onClick={()=>{setEditingTime("sleep");setTimeVal(memberData.sleepTime||"");}} style={{fontFamily:"'Playfair Display', serif",fontSize:18,fontWeight:700,color:activeMemberObj?.color||COLORS.terracotta,background:"none",border:"none",cursor:"pointer",marginTop:4,display:"block"}}>{memberData.sleepTime||"Set time"}</button>
              </div>
            </div>
          </div>

          <Section title="Morning Routine" icon="☀️" section="morning" items={memberData.morning||[]} color={COLORS.gold}/>
          <Section title="Evening Routine" icon="🌆" section="evening" items={memberData.evening||[]} color={COLORS.terracotta}/>
          <Section title="Daily Habits"    icon="⚡" section="habits"  items={memberData.habits||[]}  color={COLORS.green}/>
        </>
      )}

      {editingTime&&(
        <div style={S.modal} onClick={()=>setEditingTime(null)}>
          <div style={S.modalBox} onClick={e=>e.stopPropagation()}>
            <div style={{fontFamily:"'Playfair Display', serif",fontSize:16,fontWeight:700,color:COLORS.brown,marginBottom:14}}>
              {editingTime==="wake"?"🌅 Wake-up Time":"🌙 Bedtime"} for {activeMemberObj?.name}
            </div>
            <input style={{...S.input,marginBottom:14,fontSize:20,textAlign:"center",fontWeight:700}} placeholder="e.g. 6:30 AM" value={timeVal} onChange={e=>setTimeVal(e.target.value)}/>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:16}}>
              {(editingTime==="wake"?TIME_PRESETS_WAKE:TIME_PRESETS_SLEEP).map(t=>(
                <button key={t} onClick={()=>setTimeVal(t)} style={{padding:"10px 6px",border:`2px solid ${timeVal===t?(activeMemberObj?.color||COLORS.terracotta):COLORS.creamDark}`,borderRadius:10,background:timeVal===t?(activeMemberObj?.color||COLORS.terracotta)+"20":COLORS.cream,cursor:"pointer",fontFamily:"'DM Sans', sans-serif",fontSize:12,fontWeight:600,color:timeVal===t?(activeMemberObj?.color||COLORS.terracotta):COLORS.text,transition:"all 0.15s"}}>{t}</button>
              ))}
            </div>
            <button style={{...S.btn("green"),width:"100%",justifyContent:"center"}} onClick={()=>{onSaveTime(activeMember,editingTime,timeVal);setEditingTime(null);}}>💾 Save Time</button>
          </div>
        </div>
      )}
    </div>
  );
};

// ── MAIN APP ──────────────────────────────────────────────────────────
export default function App() {
  const [tab,setTab]=useState("home");
  const [loading,setLoading]=useState(true);
  const [chores,setChores]=useState([]);
  const [groceries,setGroceries]=useState([]);
  const [dates,setDates]=useState([]);
  const [meals,setMeals]=useState(initialMeals);
  const [routines,setRoutines]=useState(initialRoutines);

  const members = MEMBERS;

  // ── Seed initial data if Firestore is empty ──────────────────────────
  const seedCollection = async (colName, items) => {
    const snap = await getDocs(collection(db, colName));
    if(snap.empty){
      const batch = writeBatch(db);
      items.forEach(item => batch.set(doc(db, colName, String(item.id)), item));
      await batch.commit();
    }
  };

  const seedDoc = async (docName, data) => {
    const ref = doc(db, "data", docName);
    const snap = await getDocs(collection(db,"data"));
    const exists = snap.docs.find(d=>d.id===docName);
    if(!exists) await setDoc(ref, data);
  };

  useEffect(()=>{
    const init = async () => {
      await seedCollection("chores", initialChores);
      await seedCollection("groceries", initialGroceries);
      await seedCollection("dates", initialDates);
      await seedDoc("meals", initialMeals);
      await seedDoc("routines", Object.fromEntries(Object.entries(initialRoutines).map(([k,v])=>[k,v])));
      setLoading(false);
    };
    init();
  },[]);

  // ── Real-time listeners ───────────────────────────────────────────────
  useEffect(()=>{
    if(loading) return;
    const u1 = onSnapshot(collection(db,"chores"),   snap=>setChores(snap.docs.map(d=>({...d.data(),id:d.id}))));
    const u2 = onSnapshot(collection(db,"groceries"),snap=>setGroceries(snap.docs.map(d=>({...d.data(),id:d.id}))));
    const u3 = onSnapshot(collection(db,"dates"),    snap=>setDates(snap.docs.map(d=>({...d.data(),id:d.id}))));
    const u4 = onSnapshot(doc(db,"data","meals"),    snap=>{ if(snap.exists()) setMeals(snap.data()); });
    const u5 = onSnapshot(doc(db,"data","routines"), snap=>{ if(snap.exists()) setRoutines(snap.data()); });
    return ()=>{ u1();u2();u3();u4();u5(); };
  },[loading]);

  // ── Chore handlers ────────────────────────────────────────────────────
  const toggleChore = async (id, done) => {
    await updateDoc(doc(db,"chores",String(id)), {done:!done});
  };
  const addChore = async (chore) => {
    const ref = await addDoc(collection(db,"chores"), chore);
    return ref.id;
  };
  const deleteChore = async (id) => {
    await deleteDoc(doc(db,"chores",String(id)));
  };

  // ── Grocery handlers ──────────────────────────────────────────────────
  const toggleGrocery = async (id, bought) => {
    await updateDoc(doc(db,"groceries",String(id)), {bought:!bought});
  };
  const addGrocery = async (item) => {
    await addDoc(collection(db,"groceries"), item);
  };
  const deleteGrocery = async (id) => {
    await deleteDoc(doc(db,"groceries",String(id)));
  };

  // ── Date handlers ─────────────────────────────────────────────────────
  const addDate = async (date) => {
    await addDoc(collection(db,"dates"), date);
  };
  const deleteDate = async (id) => {
    await deleteDoc(doc(db,"dates",String(id)));
  };

  // ── Meal handlers ─────────────────────────────────────────────────────
  const updateMeal = async (day, time, value) => {
    const updated = {...meals, [day]:{...meals[day],[time]:value}};
    setMeals(updated);
    await setDoc(doc(db,"data","meals"), updated);
  };

  // ── Routine handlers ──────────────────────────────────────────────────
  const toggleRoutineItem = async (memberId, section, itemId, done) => {
    const updated = {
      ...routines,
      [memberId]:{
        ...routines[memberId],
        [section]: routines[memberId][section].map(i=>i.id===itemId?{...i,done:!done}:i)
      }
    };
    setRoutines(updated);
    await setDoc(doc(db,"data","routines"), updated);
  };

  const addRoutineItem = async (memberId, section, newItem, onDone) => {
    if(!newItem.text.trim()) return;
    const item = {id:Date.now(), text:newItem.text, category:newItem.category, done:false};
    const updated = {
      ...routines,
      [memberId]:{
        ...routines[memberId],
        [section]:[...(routines[memberId][section]||[]), item]
      }
    };
    setRoutines(updated);
    await setDoc(doc(db,"data","routines"), updated);
    onDone();
  };

  const deleteRoutineItem = async (memberId, section, itemId) => {
    const updated = {
      ...routines,
      [memberId]:{
        ...routines[memberId],
        [section]: routines[memberId][section].filter(i=>i.id!==itemId)
      }
    };
    setRoutines(updated);
    await setDoc(doc(db,"data","routines"), updated);
  };

  const saveRoutineTime = async (memberId, type, value) => {
    const key = type==="wake"?"wakeTime":"sleepTime";
    const updated = {...routines, [memberId]:{...routines[memberId],[key]:value}};
    setRoutines(updated);
    await setDoc(doc(db,"data","routines"), updated);
  };

  const tabs=[
    {id:"home",      label:"Home",     icon:"🏠"},
    {id:"chores",    label:"Chores",   icon:"🧹"},
    {id:"groceries", label:"Shop",     icon:"🛒"},
    {id:"dates",     label:"Dates",    icon:"📅"},
    {id:"meals",     label:"Meals",    icon:"🍲"},
    {id:"routines",  label:"Routines", icon:"⚡"},
  ];
  const tabTitle={home:null,chores:"Chore Manager",groceries:"Grocery List",dates:"Family Dates",meals:"Meal Planner",routines:"Daily Routines"};

  if(loading) return <LoadingScreen/>;

  return(
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@400;600;700&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; background: #E8D5B7; }
        button:active { opacity: 0.75; }
        input:focus, select:focus { border-color: #C1440E !important; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-thumb { background: #C1440E40; border-radius: 4px; }
      `}</style>
      <div style={S.app}>
        <div style={S.header}>
          <div style={S.hPattern}/>
          {tab==="home"?(
            <>
              <p style={S.greeting}>{getGreeting()}, Wright Family! {getHour()<12?"☀️":getHour()<18?"🌤":"🌙"}</p>
              <p style={S.subHead}>{new Date().toLocaleDateString("en-NG",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p>
              <div style={{display:"flex",gap:8,marginTop:10,position:"relative",zIndex:1,flexWrap:"wrap"}}>
                {members.map(m=><Avatar key={m.id} member={m} size={36} showName={true}/>)}
              </div>
            </>
          ):(
            <p style={S.greeting}>{tabs.find(t=>t.id===tab)?.icon} {tabTitle[tab]}</p>
          )}
        </div>

        <div style={S.content}>
          {tab==="home"      &&<HomeTab      members={members} chores={chores} groceries={groceries} meals={meals} dates={dates} routines={routines}/>}
          {tab==="chores"    &&<ChoresTab    members={members} chores={chores} onToggle={toggleChore} onAdd={addChore} onDelete={deleteChore}/>}
          {tab==="groceries" &&<GroceriesTab groceries={groceries} onToggle={toggleGrocery} onAdd={addGrocery} onDelete={deleteGrocery}/>}
          {tab==="dates"     &&<DatesTab     members={members} dates={dates} onAdd={addDate} onDelete={deleteDate}/>}
          {tab==="meals"     &&<MealsTab     members={members} meals={meals} onUpdateMeal={updateMeal}/>}
          {tab==="routines"  &&<RoutinesTab  members={members} routines={routines} onToggleItem={toggleRoutineItem} onAddItem={addRoutineItem} onDeleteItem={deleteRoutineItem} onSaveTime={saveRoutineTime}/>}
        </div>

        <nav style={S.nav}>
          {tabs.map(t=>(
            <button key={t.id} style={S.navBtn(tab===t.id)} onClick={()=>setTab(t.id)}>
              <span style={S.navIcon(tab===t.id)}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}
