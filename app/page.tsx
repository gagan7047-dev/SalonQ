
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Scissors, Clock3, CalendarDays, Users, CheckCircle2,
  Plus, Play, Pause, Check, X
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

const fallbackServices: Service[] = [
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

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export default function Home() {
  const [owner, setOwner] = useState(false);
  const [services, setServices] = useState(fallbackServices);
  const [queue, setQueue] = useState(initialQueue);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [databaseMessage, setDatabaseMessage] = useState("");
  const [booking, setBooking] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    async function loadServices() {
      if (!SUPABASE_URL || !SUPABASE_KEY) {
        setDatabaseMessage("Database connection settings are missing.");
        setLoading(false);
        return;
      }

      try {
        const salonResponse = await fetch(
          `${SUPABASE_URL}/rest/v1/salons?slug=eq.salonq-demo&select=id`,
          { headers: { apikey: SUPABASE_KEY } }
        );

        if (!salonResponse.ok) throw new Error("Salon lookup failed");

        const salons = await salonResponse.json();
        if (!salons.length) throw new Error("Salon not found");

        const serviceResponse = await fetch(
          `${SUPABASE_URL}/rest/v1/services?salon_id=eq.${salons[0].id}&active=eq.true&select=id,name,price,sort_order&order=sort_order.asc`,
          { headers: { apikey: SUPABASE_KEY } }
        );

        if (!serviceResponse.ok) throw new Error("Services lookup failed");

        const rows = await serviceResponse.json();

        setServices(rows.map((item: {
          id: string;
          name: string;
          price: number;
        }) => ({
          id: item.id,
          name: item.name,
          price: Number(item.price)
        })));

        setDatabaseMessage("Services loaded from database.");
      } catch {
        setDatabaseMessage("Database unavailable. Showing demo services.");
      } finally {
        setLoading(false);
      }
    }

    loadServices();
  }, []);

  const waiting = queue.filter(x => x.status === "Waiting").length;
  const active = queue.filter(x => x.status === "In service");
  const occupied = active.length;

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

      return old.map(x =>
        x.number === next.number
          ? { ...x, status: "In service", chair }
          : x
      );
    });
  };

  const completeNext = () => {
    setQueue(old => {
      const current = old.find(x => x.status === "In service");
      if (!current) return old;

      return old.map(x =>
        x.number === current.number
          ? { ...x, status: "Completed" }
          : x
      );
    });
  };

  const submitBooking = (event: FormEvent) => {
    event.preventDefault();

    if (!name.trim() || !/^[6-9]\d{9}$/.test(phone)) {
      setNotice("Enter your name and a valid 10-digit mobile number.");
      return;
    }

    if (!selected.length) {
      setNotice("Please select at least one service.");
      return;
    }

    setNotice(
      "Demo only: OTP verification and ₹20 payment are not connected yet."
    );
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
              <p>
                Book your visit, check the live queue, and arrive when
                it’s almost your turn. No login needed to explore.
              </p>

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
              <div className="photoBadge">
                THE<br/><b>GOOD CUT</b><small>STARTS HERE</small>
              </div>
            </div>
          </section>

          <section className="quick wrap">
            <div><Users/><b>{waiting + occupied}</b><small>In today’s queue</small></div>
            <div><Clock3/><b>~{waiting * 20 + 10} min</b><small>Estimated wait</small></div>
            <div><span className="dot"/><b>Open today</b><small>8:00 AM – 8:00 PM</small></div>
            <button onClick={() => setBooking(true)}>Reserve your spot ↗</button>
          </section>

          <section className="section wrap" id="services">
            <div className="eyebrow">OUR SERVICES</div>
            <h2>Feel good. <i>Look better.</i></h2>
            <p className="sub">Straightforward services, transparent prices.</p>

            {loading && <p>Loading services...</p>}
            {!loading && <p className="sub">{databaseMessage}</p>}

            <div className="services">
              {services.map((service, index) => (
                <article key={service.id}>
                  <small>{String(index + 1).padStart(2, "0")}</small>
                  <Scissors/>
                  <h3>{service.name}</h3>
                  <b>₹{service.price}</b>
                </article>
              ))}
            </div>
          </section>

          <section className="queueSection" id="queue">
            <div className="wrap queueLayout">
              <div>
                <div className="eyebrow">LIVE QUEUE</div>
                <h2>Know before<br/><i>you go.</i></h2>
                <p>
                  Queue positions are shared publicly. Your name and
                  phone number are never shown.
                </p>
                <div className="legend">
                  <span>● In service</span><span>● Waiting</span>
                </div>
              </div>

              <div className="queueCard">
                <div className="queueHead">
                  <b><span className="dot"/> LIVE STATUS</b>
                  <small>DEMO STATUS</small>
                </div>

                {queue.filter(x => x.status !== "Completed").map((item, index) => (
                  <div className="queueRow" key={item.number}>
                    <b>#{item.number}</b>
                    <span>{item.service}</span>
                    <strong className={item.status === "In service" ? "serving" : ""}>
                      {item.status === "In service"
                        ? "In service"
                        : index === 0 ? "Up next" : "Waiting"}
                    </strong>
                  </div>
                ))}

                <div className="queueFoot">
                  Estimated times can change as services progress.
                </div>
              </div>
            </div>
          </section>

          <section className="bottom wrap" id="how">
            <div>
              <div className="eyebrow">SIMPLE BY DESIGN</div>
              <h2>Less waiting.<br/><i>More living.</i></h2>
            </div>
            <button className="darkbtn" onClick={() => setBooking(true)}>
              Book with ₹20 token ↗
            </button>
          </section>
        </>
      ) : (
        <section className="owner wrap">
          <div className="eyebrow">SALONQ CONTROL CENTER</div>
          <h1>Owner <i>Dashboard</i></h1>
          <p className="sub">Queue controls — demo mode.</p>

          <div className="metrics">
            <div><small>TODAY’S TOKENS</small><b>{queue.length + 17}</b></div>
            <div><small>WAITING</small><b>{waiting}</b></div>
            <div><small>CHAIRS OCCUPIED</small><b>{occupied}/2</b></div>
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
              {occupied >= 2 && <p>Both chairs are occupied.</p>}
            </article>

            <article className="ownerCard">
              <h3>Chair availability</h3>
              {[1, 2].map(chair => (
                <div className="chair" key={chair}>
                  <b>Chair {chair}</b>
                  <span>
                    {active.some(x => x.chair === chair)
                      ? "● Occupied"
                      : "● Available"}
                  </span>
                </div>
              ))}

              <h3 className="listTitle">Current queue</h3>
              {queue.filter(x => x.status !== "Completed").map(item => (
                <div className="adminRow" key={item.number}>
                  <b>#{item.number} · {item.service}</b>
                  <span>{item.status}</span>
                </div>
              ))}
            </article>
          </div>

          <article className="ownerCard" style={{marginTop: 24}}>
            <h3>Services from database</h3>
            <p>These services are currently loaded from Supabase.</p>
            {services.map(service => (
              <div className="adminRow" key={service.id}>
                <b>{service.name}</b>
                <span>₹{service.price}</span>
              </div>
            ))}
            <p style={{fontSize: 13, marginTop: 14}}>
              Secure service editing will be enabled after owner login is
              connected.
            </p>
          </article>

          <div className="demoNote">
            DEMO ONLY — real bookings, OTP, payments and shared live queue
            are not active yet.
          </div>
        </section>
      )}

      <footer className="footer wrap">
        <a className="logo" href="#">
          <span className="logoIcon"><Scissors size={17}/></span>
          Salon<span>Q</span>
        </a>
        <span>Smart booking. Better salon days.</span>
        <small>© 2026 SalonQ</small>
      </footer>

      {booking && (
        <div className="overlay" onClick={() => setBooking(false)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <button className="close" onClick={() => setBooking(false)}>
              <X/>
            </button>
            <div className="eyebrow">BOOK YOUR VISIT</div>
            <h2>Reserve a <i>slot.</i></h2>
            <p>Demo booking — OTP and payment integration comes next.</p>

            <form onSubmit={submitBooking}>
              <label>
                Name
                <input
                  value={name}
                  onChange={event => setName(event.target.value)}
                  placeholder="Your name"
                />
              </label>

              <label>
                Mobile number
                <input
                  value={phone}
                  onChange={event => setPhone(event.target.value)}
                  maxLength={10}
                  inputMode="numeric"
                  placeholder="10-digit mobile number"
                />
              </label>

              <label>Select one or more services</label>
              <div className="choices">
                {services.map(service => (
                  <button
                    type="button"
                    className={selected.includes(service.id) ? "chosen" : ""}
                    key={service.id}
                    onClick={() => setSelected(old =>
                      old.includes(service.id)
                        ? old.filter(id => id !== service.id)
                        : [...old, service.id]
                    )}
                  >
                    {service.name}<b>₹{service.price}</b>
                  </button>
                ))}
              </div>

              <div className="token">
                <span>Fixed booking token</span><b>₹20</b>
              </div>

              {notice && <p className="notice">{notice}</p>}

              <button className="darkbtn submit" type="submit">
                Continue →
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
