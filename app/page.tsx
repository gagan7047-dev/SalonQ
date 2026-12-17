
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Scissors, Clock3, CalendarDays, Users, CheckCircle2,
  Plus, Play, Pause, Check, X, Trash2, Save
} from "lucide-react";

type Service = { id: number; name: string; price: number };
type Customer = {
  number: number;
  service: string;
  status: "Waiting" | "In service" | "Completed";
  chair?: number;
};

const defaultServices: Service[] = [
  { id: 1, name: "Classic Haircut", price: 150 },
  { id: 2, name: "Beard Trim", price: 80 },
  { id: 3, name: "Haircut + Beard", price: 200 },
  { id: 4, name: "Face Cleanup", price: 250 },
  { id: 5, name: "Hair Spa", price: 450 },
  { id: 6, name: "Head Massage", price: 180 }
];

const seed: Customer[] = [
  { number: 20, service: "Haircut + Beard", status: "In service", chair: 1 },
  { number: 21, service: "Classic Haircut", status: "Waiting" },
  { number: 22, service: "Beard Trim", status: "Waiting" }
];

export default function Home() {
  const [owner, setOwner] = useState(false);
  const [queue, setQueue] = useState(seed);
  const [paused, setPaused] = useState(false);
  const [services, setServices] = useState(defaultServices);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [booking, setBooking] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("salonq-services");
      if (saved) setServices(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem("salonq-services", JSON.stringify(services));
  }, [services]);

  const waiting = queue.filter(x => x.status === "Waiting").length;
  const active = queue.filter(x => x.status === "In service");
  const nextNumber = Math.max(19, ...queue.map(x => x.number)) + 1;

  const addWalkin = () => {
    setQueue(q => [
      ...q,
      { number: Math.max(19, ...q.map(x => x.number)) + 1,
        service: "Walk-in customer", status: "Waiting" }
    ]);
  };

  const startNext = () => {
    setQueue(q => {
      const running = q.filter(x => x.status === "In service");
      if (paused || running.length >= 2) return q;
      const next = q.find(x => x.status === "Waiting");
      if (!next) return q;
      const chair = running.some(x => x.chair === 1) ? 2 : 1;
      return q.map(x =>
        x.number === next.number
          ? { ...x, status: "In service", chair }
          : x
      );
    });
  };

  const complete = () => {
    setQueue(q => {
      const current = q.find(x => x.status === "In service");
      if (!current) return q;
      return q.map(x =>
        x.number === current.number
          ? { ...x, status: "Completed" }
          : x
      );
    });
  };

  const updateService = (id: number, field: "name" | "price", value: string) => {
    setServices(old => old.map(s =>
      s.id === id
        ? { ...s, [field]: field === "price" ? Number(value) : value }
        : s
    ));
  };

  const addService = () => {
    const price = Number(newPrice);
    if (!newName.trim() || !newPrice.trim() || !Number.isFinite(price) || price < 0) return;
    setServices(old => [
      ...old,
      { id: Date.now(), name: newName.trim(), price }
    ]);
    setNewName("");
    setNewPrice("");
  };

  const deleteService = (id: number) => {
    setServices(old => old.filter(s => s.id !== id));
    setSelected(old => old.filter(x => x !== id));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^[6-9]\d{9}$/.test(phone)) {
      setNotice("Please enter a valid name and 10-digit mobile number.");
      return;
    }
    if (!selected.length) {
      setNotice("Please select at least one service.");
      return;
    }
    setNotice("Demo only: OTP and ₹20 payment are not connected yet.");
  };

  return (
    <main>
      <nav className="nav wrap">
        <a className="logo" href="#">
          <span className="logoIcon"><Scissors size={18}/></span>
          Salon<span>Q</span>
        </a>
        <div className="navlinks">
          <a href="#services">Services</a>
          <a href="#queue">Live queue</a>
          <a href="#how">How it works</a>
        </div>
        <button className="navbtn" onClick={() => setOwner(!owner)}>
          {owner ? "Customer view" : "Owner dashboard"} ↗
        </button>
      </nav>

      {!owner ? (
        <>
          <section className="hero wrap">
            <div>
              <div className="eyebrow">SMART SALON EXPERIENCE</div>
              <h1>Your style.<br/><i>Your time.</i></h1>
              <p>Book your visit, check the live queue, and arrive when it’s almost your turn. No login needed to explore.</p>
              <div className="heroActions">
                <button className="darkbtn" onClick={() => { setBooking(true); setNotice(""); }}>
                  Book an appointment <CalendarDays size={16}/>
                </button>
                <a href="#queue">Check live queue ↓</a>
              </div>
              <div className="proof">
                <span><CheckCircle2 size={15}/> Browse without login</span>
                <span><Clock3 size={15}/> Live queue updates</span>
              </div>
            </div>
            <div className="heroPhoto">
              <div className="photoBadge">THE<br/><b>GOOD CUT</b><small>STARTS HERE</small></div>
            </div>
          </section>

          <section className="quick wrap">
            <div><Users/><b>{waiting + active.length}</b><small>In today’s queue</small></div>
            <div><Clock3/><b>~{waiting * 20 + 10} min</b><small>Estimated wait</small></div>
            <div><span className="dot"/> <b>Open today</b><small>8:00 AM – 8:00 PM</small></div>
            <button onClick={() => setBooking(true)}>Reserve your spot ↗</button>
          </section>

          <section className="section wrap" id="services">
            <div className="eyebrow">OUR SERVICES</div>
            <h2>Feel good. <i>Look better.</i></h2>
            <p className="sub">Straightforward services, transparent prices.</p>
            <div className="services">
              {services.map((s, i) => (
                <article key={s.id}>
                  <small>{String(i + 1).padStart(2, "0")}</small>
                  <Scissors/>
                  <h3>{s.name}</h3>
                  <b>₹{s.price}</b>
                </article>
              ))}
            </div>
          </section>

          <section className="queueSection" id="queue">
            <div className="wrap queueLayout">
              <div>
                <div className="eyebrow">LIVE QUEUE</div>
                <h2>Know before<br/><i>you go.</i></h2>
                <p>Queue positions are shared publicly. Your name and phone number are never shown.</p>
                <div className="legend"><span>● In service</span><span>● Waiting</span></div>
              </div>
              <div className="queueCard">
                <div className="queueHead">
                  <b><span className="dot"/> LIVE STATUS</b>
                  <small>{paused ? "QUEUE PAUSED" : "DEMO STATUS"}</small>
                </div>
                {queue.filter(x => x.status !== "Completed").map((x, i) => (
                  <div className="queueRow" key={x.number}>
                    <b>#{x.number}</b>
                    <span>{x.service}</span>
                    <strong className={x.status === "In service" ? "serving" : ""}>
                      {x.status === "In service" ? "In service" : i === 0 ? "Up next" : "Waiting"}
                    </strong>
                  </div>
                ))}
                <div className="queueFoot">Estimated times can change as services progress.</div>
              </div>
            </div>
          </section>

          <section className="bottom wrap" id="how">
            <div>
              <div className="eyebrow">SIMPLE BY DESIGN</div>
              <h2>Less waiting.<br/><i>More living.</i></h2>
            </div>
            <button className="darkbtn" onClick={() => setBooking(true)}>Book with ₹20 token ↗</button>
          </section>
        </>
      ) : (
        <section className="owner wrap">
          <div className="eyebrow">SALONQ CONTROL CENTER</div>
          <h1>Owner <i>Dashboard</i></h1>
          <p className="sub">Service edits are saved in this browser only.</p>

          <div className="metrics">
            <div><small>TODAY’S TOKENS</small><b>{queue.length + 17}</b></div>
            <div><small>WAITING</small><b>{waiting}</b></div>
            <div><small>CHAIRS OCCUPIED</small><b>{active.length}/2</b></div>
            <div><small>QUEUE</small><b>{paused ? "Paused" : "Live"}</b></div>
          </div>

          <div className="ownerGrid">
            <article className="ownerCard">
              <h3>Queue controls</h3>
              <button onClick={addWalkin}><Plus size={15}/> Add walk-in token</button>
              <button onClick={startNext}><Play size={15}/> Start next customer</button>
              <button onClick={complete}><Check size={15}/> Mark service complete</button>
              <button onClick={() => setPaused(!paused)}>
                {paused ? <Play size={15}/> : <Pause size={15}/>}
                {paused ? "Resume queue" : "Pause queue"}
              </button>
              {paused && <p>Queue is paused. New customers cannot be started.</p>}
              {active.length >= 2 && <p>Both chairs are occupied.</p>}
            </article>

            <article className="ownerCard">
              <h3>Chair availability</h3>
              {[1, 2].map(n => (
                <div className="chair" key={n}>
                  <b>Chair {n}</b>
                  <span>{active.some(x => x.chair === n) ? "● Occupied" : "● Available"}</span>
                </div>
              ))}
              <h3 className="listTitle">Current queue</h3>
              {queue.filter(x => x.status !== "Completed").map(x => (
                <div className="adminRow" key={x.number}>
                  <b>#{x.number} · {x.service}</b>
                  <span>{x.status}</span>
                </div>
              ))}
            </article>
          </div>

          <article className="ownerCard" style={{marginTop: 24}}>
            <h3>Manage services & prices</h3>
            <p>Edit names and rates here. Customer page will show the updated list.</p>
            {services.map(s => (
              <div key={s.id} style={{display:"flex",gap:8,alignItems:"center",margin:"12px 0",flexWrap:"wrap"}}>
                <input
                  aria-label="Service name"
                  value={s.name}
                  onChange={e => updateService(s.id, "name", e.target.value)}
                  style={{flex:"2 1 150px",minWidth:0,padding:12,border:"1px solid #ccc"}}
                />
                <input
                  aria-label="Service price"
                  type="number"
                  min="0"
                  value={s.price}
                  onChange={e => updateService(s.id, "price", e.target.value)}
                  style={{flex:"1 1 90px",minWidth:0,padding:12,border:"1px solid #ccc"}}
                />
                <button aria-label="Delete service" onClick={() => deleteService(s.id)}>
                  <Trash2 size={17}/>
                </button>
              </div>
            ))}
            <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:18}}>
              <input
                placeholder="New service name"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                style={{flex:"2 1 150px",minWidth:0,padding:12,border:"1px solid #ccc"}}
              />
              <input
                placeholder="Price ₹"
                type="number"
                min="0"
                value={newPrice}
                onChange={e => setNewPrice(e.target.value)}
                style={{flex:"1 1 90px",minWidth:0,padding:12,border:"1px solid #ccc"}}
              />
              <button onClick={addService}><Plus size={16}/> Add service</button>
            </div>
            <p style={{fontSize:13,marginTop:14}}>Changes are stored on this device/browser only for now.</p>
          </article>

          <div className="demoNote">
            DEMO ONLY — customer records, OTP, payments, shared queue and notifications are not connected yet.
          </div>
        </section>
      )}

      <footer className="footer wrap">
        <a className="logo" href="#"><span className="logoIcon"><Scissors size={17}/></span>Salon<span>Q</span></a>
        <span>Smart booking. Better salon days.</span>
        <small>© 2026 SalonQ</small>
      </footer>

      {booking && (
        <div className="overlay" onClick={() => setBooking(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setBooking(false)}><X/></button>
            <div className="eyebrow">BOOK YOUR VISIT</div>
            <h2>Reserve a <i>slot.</i></h2>
            <p>Demo booking — OTP and payment integration comes next.</p>
            <form onSubmit={submit}>
              <label>Name
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/>
              </label>
              <label>Mobile number
                <input value={phone} onChange={e => setPhone(e.target.value)} maxLength={10} inputMode="numeric" placeholder="10-digit mobile number"/>
              </label>
              <label>Select one or more services</label>
              <div className="choices">
                {services.map(s => (
                  <button
                    type="button"
                    className={selected.includes(s.id) ? "chosen" : ""}
                    key={s.id}
                    onClick={() => setSelected(old => old.includes(s.id) ? old.filter(x => x !== s.id) : [...old, s.id])}
                  >
                    {s.name}<b>₹{s.price}</b>
                  </button>
                ))}
              </div>
              <div className="token"><span>Fixed booking token</span><b>₹20</b></div>
              {notice && <p className="notice">{notice}</p>}
              <button className="darkbtn submit" type="submit">Continue →</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
         }
