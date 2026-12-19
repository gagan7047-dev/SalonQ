
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Scissors, Clock3, CalendarDays, Users, CheckCircle2,
  Plus, Play, Pause, Check, X, Trash2, LogOut, Save, Lock
} from "lucide-react";

type Service = {
  id: string;
  name: string;
  price: number;
};

type Customer = {
  number: number;
  service: string;
  status: "Waiting" | "In service" | "Completed";
  chair?: number;
};

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const demoServices: Service[] = [
  { id: "1", name: "Classic Haircut", price: 150 },
  { id: "2", name: "Beard Trim", price: 80 },
  { id: "3", name: "Haircut + Beard", price: 200 },
  { id: "4", name: "Face Cleanup", price: 250 },
  { id: "5", name: "Hair Spa", price: 450 },
  { id: "6", name: "Head Massage", price: 180 }
];

const initialQueue: Customer[] = [
  { number: 20, service: "Haircut + Beard", status: "In service", chair: 1 },
  { number: 21, service: "Classic Haircut", status: "Waiting" },
  { number: 22, service: "Beard Trim", status: "Waiting" }
];

async function api(path: string, token = KEY, options: RequestInit = {}) {
  const response = await fetch(`${URL}${path}`, {
    ...options,
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.msg || data?.message || data?.error_description || "Request failed");
  }
  return data;
}

export default function Home() {
  const [owner, setOwner] = useState(false);
  const [services, setServices] = useState(demoServices);
  const [queue, setQueue] = useState(initialQueue);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [token, setToken] = useState("");
  const [salonId, setSalonId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [booking, setBooking] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  async function loadServices() {
    try {
      const salons = await api(
        "/rest/v1/salons?slug=eq.salonq-demo&select=id"
      );
      if (!salons?.length) throw new Error("Salon not found");
      setSalonId(salons[0].id);

      const rows = await api(
        `/rest/v1/services?salon_id=eq.${salons[0].id}&active=eq.true&select=id,name,price,sort_order&order=sort_order.asc`
      );

      setServices(rows.map((s: Service) => ({
        id: String(s.id),
        name: s.name,
        price: Number(s.price)
      })));
      setMessage("Services loaded from Supabase.");
    } catch {
      setMessage("Database unavailable. Showing demo services.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadServices();
  }, []);

  const waiting = queue.filter(x => x.status === "Waiting").length;
  const active = queue.filter(x => x.status === "In service");

  async function authenticate(mode: "login" | "signup") {
    if (!email.trim() || password.length < 8) {
      setMessage("Enter email and password (minimum 8 characters).");
      return;
    }

    setAuthBusy(true);
    setMessage("");

    try {
      const result = await api(
        mode === "login"
          ? "/auth/v1/token?grant_type=password"
          : "/auth/v1/signup",
        KEY,
        {
          method: "POST",
          body: JSON.stringify({ email, password })
        }
      );

      if (!result.access_token) {
        setMessage("Check your email and confirm your account, then return and log in.");
        return;
      }

      const access = result.access_token;
      const userId = result.user?.id;

      if (setupCode.trim()) {
        await api("/rest/v1/rpc/claim_salon_owner", access, {
          method: "POST",
          body: JSON.stringify({ p_code: setupCode.trim() })
        });
        setMessage("Owner account successfully activated.");
        setSetupCode("");
      }

      const membership = await api(
        `/rest/v1/salon_members?user_id=eq.${userId}&select=salon_id,role`,
        access
      );

      if (!membership?.length) {
        setMessage("This account is not an authorized salon owner. Enter the one-time setup code during first login.");
        return;
      }

      setToken(access);
      setSalonId(membership[0].salon_id);
      setIsOwner(true);
      setOwner(true);
      setMessage("Owner login successful.");
      await loadOwnerServices(access, membership[0].salon_id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function loadOwnerServices(access: string, id: string) {
    try {
      const rows = await api(
        `/rest/v1/services?salon_id=eq.${id}&active=eq.true&select=id,name,price,sort_order&order=sort_order.asc`,
        access
      );
      setServices(rows.map((s: Service) => ({
        id: String(s.id),
        name: s.name,
        price: Number(s.price)
      })));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load services.");
    }
  }

  async function saveService(service: Service) {
    try {
      await api(
        `/rest/v1/services?id=eq.${service.id}&salon_id=eq.${salonId}`,
        token,
        {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            name: service.name,
            price: service.price
          })
        }
      );
      setMessage(`${service.name} saved successfully.`);
      await loadOwnerServices(token, salonId);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed.");
    }
  }

  async function addService() {
    const price = Number(newPrice);
    if (!newName.trim() || !newPrice.trim() || !Number.isFinite(price) || price < 0) {
      setMessage("Enter a valid service name and price.");
      return;
    }

    try {
      await api("/rest/v1/services", token, {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          salon_id: salonId,
          name: newName.trim(),
          price,
          duration_minutes: 30,
          active: true,
          sort_order: services.length + 1
        })
      });
      setNewName("");
      setNewPrice("");
      await loadOwnerServices(token, salonId);
      setMessage("New service added.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add service.");
    }
  }

  async function removeService(id: string) {
    if (!confirm("Remove this service from the customer page?")) return;

    try {
      await api(
        `/rest/v1/services?id=eq.${id}&salon_id=eq.${salonId}`,
        token,
        {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ active: false })
        }
      );
      await loadOwnerServices(token, salonId);
      setMessage("Service removed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove service.");
    }
  }

  function logout() {
    setToken("");
    setIsOwner(false);
    setOwner(false);
    setMessage("Logged out.");
  }

  const addWalkin = () => {
    setQueue(old => [
      ...old,
      {
        number: Math.max(19, ...old.map(x => x.number)) + 1,
        service: "Walk-in customer",
        status: "Waiting"
      }
    ]);
  };

  const startNext = () => {
    setQueue(old => {
      const running = old.filter(x => x.status === "In service");
      if (paused || running.length >= 2) return old;
      const next = old.find(x => x.status === "Waiting");
      if (!next) return old;
      const chair = running.some(x => x.chair === 1) ? 2 : 1;
      return old.map(x => x.number === next.number
        ? { ...x, status: "In service", chair }
        : x);
    });
  };

  const completeNext = () => {
    setQueue(old => {
      const current = old.find(x => x.status === "In service");
      if (!current) return old;
      return old.map(x => x.number === current.number
        ? { ...x, status: "Completed" }
        : x);
    });
  };

  function submitBooking(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !/^[6-9]\d{9}$/.test(phone)) {
      setNotice("Enter your name and valid 10-digit mobile number.");
      return;
    }
    if (!selected.length) {
      setNotice("Select at least one service.");
      return;
    }
    setNotice("Demo only: OTP and payment are not connected yet.");
  }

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
                <button className="darkbtn" onClick={() => setBooking(true)}>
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
            <div><span className="dot"/><b>Open today</b><small>8:00 AM – 8:00 PM</small></div>
            <button onClick={() => setBooking(true)}>Reserve your spot ↗</button>
          </section>

          <section className="section wrap" id="services">
            <div className="eyebrow">OUR SERVICES</div>
            <h2>Feel good. <i>Look better.</i></h2>
            <p className="sub">Straightforward services, transparent prices.</p>
            <p className="sub">{loading ? "Loading services..." : message}</p>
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
                  <small>DEMO STATUS</small>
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

          {!isOwner ? (
            <article className="ownerCard">
              <h3><Lock size={18}/> Owner login / setup</h3>
              <p>Create your account once, confirm email if asked, then log in.</p>
              <form onSubmit={e => { e.preventDefault(); authenticate("login"); }}>
                <label>Email
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Your email"/>
                </label>
                <label>Password
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={8} required placeholder="At least 8 characters"/>
                </label>
                <label>One-time setup code (first owner setup only)
                  <input value={setupCode} onChange={e => setSetupCode(e.target.value)} placeholder="Paste your setup code"/>
                </label>
                <button className="darkbtn" type="submit" disabled={authBusy}>
                  {authBusy ? "Please wait..." : "Log in / activate owner"}
                </button>
              </form>
              <button onClick={() => authenticate("signup")} disabled={authBusy}>
                Create account
              </button>
            </article>
          ) : (
            <>
              <button onClick={logout}><LogOut size={16}/> Log out</button>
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
                  <button onClick={completeNext}><Check size={15}/> Mark service complete</button>
                  <button onClick={() => setPaused(!paused)}>
                    {paused ? <Play size={15}/> : <Pause size={15}/>}
                    {paused ? "Resume queue" : "Pause queue"}
                  </button>
                </article>

                <article className="ownerCard">
                  <h3>Chair availability</h3>
                  {[1, 2].map(n => (
                    <div className="chair" key={n}>
                      <b>Chair {n}</b>
                      <span>{active.some(x => x.chair === n) ? "● Occupied" : "● Available"}</span>
                    </div>
                  ))}
                </article>
              </div>

              <article className="ownerCard" style={{marginTop:24}}>
                <h3>Manage services & prices</h3>
                {services.map(s => (
                  <ServiceEditor
                    key={s.id}
                    service={s}
                    onChange={updated => setServices(old => old.map(x => x.id === s.id ? updated : x))}
                    onSave={() => saveService(s)}
                    onDelete={() => removeService(s.id)}
                  />
                ))}
                <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:20}}>
                  <input placeholder="New service name" value={newName} onChange={e => setNewName(e.target.value)}/>
                  <input placeholder="Price ₹" type="number" min="0" value={newPrice} onChange={e => setNewPrice(e.target.value)}/>
                  <button onClick={addService}><Plus size={16}/> Add service</button>
                </div>
              </article>
            </>
          )}

          {message && <p className="notice">{message}</p>}
          <div className="demoNote">
            OTP, real booking, payments and shared live queue are still under development.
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
            <form onSubmit={submitBooking}>
              <label>Name
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/>
              </label>
              <label>Mobile number
                <input value={phone} onChange={e => setPhone(e.target.value)} maxLength={10} inputMode="numeric" placeholder="10-digit mobile number"/>
              </label>
              <label>Select one or more services</label>
              <div className="choices">
                {services.map(s => (
                  <button type="button" className={selected.includes(s.id) ? "chosen" : ""} key={s.id}
                    onClick={() => setSelected(old => old.includes(s.id) ? old.filter(x => x !== s.id) : [...old, s.id])}>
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

function ServiceEditor({
  service,
  onChange,
  onSave,
  onDelete
}: {
  service: Service;
  onChange: (service: Service) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  return (
    <div style={{display:"flex",gap:8,alignItems:"center",margin:"12px 0",flexWrap:"wrap"}}>
      <input
        aria-label="Service name"
        value={service.name}
        onChange={e => onChange({...service,name:e.target.value})}
        style={{flex:"2 1 140px",minWidth:0,padding:12}}
      />
      <input
        aria-label="Service price"
        type="number"
        min="0"
        value={service.price}
        onChange={e => onChange({...service,price:Number(e.target.value)})}
        style={{flex:"1 1 80px",minWidth:0,padding:12}}
      />
      <button onClick={onSave}><Save size={16}/> Save</button>
      <button onClick={onDelete} aria-label="Remove service"><Trash2 size={16}/></button>
    </div>
  );
}
