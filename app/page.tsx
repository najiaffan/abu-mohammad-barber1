
"use client";

import { useEffect, useMemo, useState } from "react";

type Booking = {
  id: string;
  date: string;
  time: string;
  name: string;
  phone: string;
};

type DaySetting = {
  open: boolean;
  start: string;
  end: string;
};

const days = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

const initialSchedule: DaySetting[] = [
  { open: true, start: "16:00", end: "20:00" },
  { open: true, start: "16:00", end: "20:00" },
  { open: true, start: "16:00", end: "20:00" },
  { open: true, start: "16:00", end: "20:00" },
  { open: true, start: "16:00", end: "20:00" },
  { open: true, start: "10:00", end: "14:00" },
  { open: false, start: "16:00", end: "20:00" },
];

function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addMinutes(time: string, amount: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + amount;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function timeSlots(start: string, end: string) {
  const result: string[] = [];
  let current = start;
  while (current < end) {
    result.push(current);
    current = addMinutes(current, 15);
    if (result.length > 60) break;
  }
  return result;
}

function formatDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("ar", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Home() {
  const [date, setDate] = useState(todayString());
  const [selectedTime, setSelectedTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [schedule, setSchedule] = useState(initialSchedule);
  const [delays, setDelays] = useState<Record<string, number>>({});
  const [admin, setAdmin] = useState(false);
  const [code, setCode] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [message, setMessage] = useState("");
  const [cancelPhone, setCancelPhone] = useState("");
  const [showCancel, setShowCancel] = useState(false);

  useEffect(() => {
    try {
      const b = localStorage.getItem("abu-bookings");
      const s = localStorage.getItem("abu-schedule");
      const d = localStorage.getItem("abu-delays");
      if (b) setBookings(JSON.parse(b));
      if (s) setSchedule(JSON.parse(s));
      if (d) setDelays(JSON.parse(d));
    } catch {
      setMessage("تعذر تحميل البيانات المحفوظة.");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("abu-bookings", JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem("abu-schedule", JSON.stringify(schedule));
  }, [schedule]);

  useEffect(() => {
    localStorage.setItem("abu-delays", JSON.stringify(delays));
  }, [delays]);

  const weekday = new Date(date + "T12:00:00").getDay();
  const daySetting = schedule[weekday];
  const dayBookings = bookings.filter((b) => b.date === date);
  const delay = delays[date] || 0;

  const availableSlots = useMemo(() => {
    if (!daySetting?.open) return [];
    return timeSlots(daySetting.start, daySetting.end).filter(
      (slot) => !dayBookings.some((b) => b.time === slot)
    );
  }, [daySetting, dayBookings]);

  function reserve() {
    if (!name.trim() || !phone.trim() || !selectedTime) {
      setMessage("يرجى إدخال الاسم ورقم الهاتف واختيار الموعد.");
      return;
    }
    if (dayBookings.some((b) => b.time === selectedTime)) {
      setMessage("عذراً، هذا الموعد حُجز بالفعل.");
      setSelectedTime("");
      return;
    }
    const booking: Booking = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date,
      time: selectedTime,
      name: name.trim(),
      phone: phone.trim(),
    };
    setBookings((old) => [...old, booking]);
    setMessage(`تم حجز موعدك بنجاح يا ${name}! موعدك ${addMinutes(selectedTime, delay)}.`);
    setSelectedTime("");
    setName("");
    setPhone("");
  }

  function login() {
    if (code === "555") {
      setLoggedIn(true);
      setCode("");
      setMessage("");
    } else {
      setMessage("رمز الدخول غير صحيح.");
    }
  }

  function updateDay(index: number, field: keyof DaySetting, value: string | boolean) {
    setSchedule((old) =>
      old.map((day, i) => (i === index ? { ...day, [field]: value } : day))
    );
  }

  function addDelay() {
    setDelays((old) => ({ ...old, [date]: (old[date] || 0) + 10 }));
    setMessage("تمت إضافة 10 دقائق إلى المواعيد المتأثرة في هذا اليوم.");
  }

  function resetDelay() {
    setDelays((old) => ({ ...old, [date]: 0 }));
    setMessage("تمت إعادة التأخير إلى صفر.");
  }

  function cancelBooking(id: string) {
    setBookings((old) => old.filter((b) => b.id !== id));
    setMessage("تم إلغاء الحجز.");
  }

  const customerBookings = bookings.filter(
    (b) => b.phone === cancelPhone.trim()
  );

  return (
    <main dir="rtl" className="min-h-screen bg-[#080808] text-[#f6eddc]">
      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #080808; }
        .gold { color: #e6b957; }
        .gold-button {
          background: linear-gradient(135deg,#f5d37e,#b77b20);
          color: #17100a;
          font-weight: 800;
          transition: .2s;
        }
        .gold-button:hover { filter: brightness(1.12); transform: translateY(-1px); }
        .panel {
          background: linear-gradient(145deg,rgba(24,22,18,.97),rgba(8,8,8,.98));
          border: 1px solid rgba(216,169,76,.45);
          box-shadow: 0 15px 55px rgba(0,0,0,.35);
        }
        .field {
          width: 100%;
          border: 1px solid #6d542c;
          background: #11100e;
          color: #fff;
          border-radius: 12px;
          padding: 13px 15px;
          outline: none;
        }
        .field:focus { border-color: #e6b957; }
        .slot {
          border: 1px solid #8b682e;
          background: #12110f;
          border-radius: 12px;
          padding: 13px 8px;
          transition: .2s;
        }
        .slot:hover { background: #332513; }
        .slot.selected {
          background: linear-gradient(135deg,#f5d37e,#b77b20);
          color: #17100a;
          font-weight: 900;
        }
        .muted { color: #aaa092; }
      `}</style>

      <header className="sticky top-0 z-20 border-b border-[#8d682e] bg-black/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div>
            <div className="text-2xl font-black tracking-wide gold md:text-3xl">
              ✂ صالون أبو محمد
            </div>
            <div className="text-[10px] tracking-[4px] text-[#bda16b]">
              PREMIUM BARBER SHOP
            </div>
          </div>
          <nav className="flex gap-2 text-sm md:gap-6">
            <a href="#booking" className="gold hover:text-white">الرئيسية</a>
            <a href="#booking" className="hover:text-[#e6b957]">حجز موعد</a>
            <button onClick={() => { setAdmin(true); setLoggedIn(false); }} className="hover:text-[#e6b957]">
              🔒 لوحة الحلاق
            </button>
          </nav>
        </div>
      </header>

      <section className="relative min-h-[470px] overflow-hidden border-b border-[#8d682e]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/barber-hero.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-l from-black via-black/65 to-black/15" />
        <div className="relative mx-auto flex min-h-[470px] max-w-7xl items-center px-6 py-16">
          <div className="max-w-xl">
            <div className="mb-4 text-sm font-bold tracking-[5px] gold">أهلاً وسهلاً بكم</div>
            <h1 className="mb-5 text-5xl font-black leading-tight md:text-7xl">
              أناقة تليق <span className="gold">بك.</span>
            </h1>
            <p className="mb-8 max-w-md text-lg leading-8 text-[#d1c5b0]">
              تجربة حلاقة مميزة، اهتمام بالتفاصيل، وحجز موعدك أصبح أسهل من أي وقت.
            </p>
            <a href="#booking" className="gold-button inline-block rounded-xl px-8 py-4">
              احجز موعدك الآن ←
            </a>
          </div>
        </div>
      </section>

      <section id="booking" className="mx-auto grid max-w-7xl gap-8 px-5 py-14 lg:grid-cols-[1.5fr_.8fr]">
        <div className="panel rounded-3xl p-6 md:p-9">
          <div className="mb-8 text-center">
            <div className="mb-2 text-sm tracking-[4px] gold">BOOK YOUR VISIT</div>
            <h2 className="text-3xl font-black md:text-4xl">احجز موعدك الآن</h2>
            <p className="mt-3 muted">اختر اليوم والوقت المناسب لك</p>
          </div>

          <label className="mb-2 block font-bold gold">اختر يوم الحجز</label>
          <input
            type="date"
            min={todayString()}
            value={date}
            onChange={(e) => { setDate(e.target.value); setSelectedTime(""); setMessage(""); }}
            className="field mb-3"
          />
          <div className="mb-7 text-sm muted">{formatDate(date)}</div>

          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold gold">الأوقات المتاحة</h3>
            <span className="text-xs muted">كل موعد 15 دقيقة</span>
          </div>

          {!daySetting?.open ? (
            <div className="rounded-xl border border-[#6d542c] bg-black/40 p-7 text-center">
              <div className="mb-2 text-3xl">✦</div>
              <p className="gold font-bold">الصالون مغلق في هذا اليوم</p>
              <p className="mt-2 text-sm muted">يرجى اختيار يوم آخر.</p>
            </div>
          ) : availableSlots.length === 0 ? (
            <div className="rounded-xl border border-[#6d542c] p-7 text-center muted">
              لا توجد مواعيد متاحة حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {availableSlots.map((slot) => (
                <button
                  key={slot}
                  onClick={() => setSelectedTime(slot)}
                  className={`slot ${selectedTime === slot ? "selected" : ""}`}
                >
                  {addMinutes(slot, delay)}
                </button>
              ))}
            </div>
          )}

          <div className="my-8 border-t border-[#604a28]" />
          <h3 className="mb-5 text-xl font-bold gold">بيانات الحجز</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm">الاسم الكامل</label>
              <input className="field" placeholder="أدخل اسمك..." value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-2 block text-sm">رقم الهاتف</label>
              <input className="field" placeholder="05X-XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <button onClick={reserve} disabled={!selectedTime || !daySetting?.open} className="gold-button mt-6 w-full rounded-xl py-4 disabled:cursor-not-allowed disabled:opacity-40">
            تأكيد الحجز ✦
          </button>

          {message && (
            <div className="mt-5 rounded-xl border border-[#9b7738] bg-[#21190d] p-4 text-center text-sm gold">
              {message}
            </div>
          )}

          <div className="mt-8 border-t border-[#604a28] pt-5 text-center">
            <button onClick={() => setShowCancel(!showCancel)} className="text-sm text-[#d6b66d] underline">
              هل تريد إلغاء حجزك؟
            </button>
            {showCancel && (
              <div className="mt-4 rounded-xl border border-[#6d542c] p-4 text-right">
                <label className="mb-2 block text-sm">أدخل رقم الهاتف الذي حجزت به</label>
                <input className="field" value={cancelPhone} onChange={(e) => setCancelPhone(e.target.value)} placeholder="رقم الهاتف" />
                <div className="mt-3 space-y-2">
                  {customerBookings.map((b) => (
                    <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#17130d] p-3 text-sm">
                      <span>{formatDate(b.date)} — {addMinutes(b.time, delays[b.date] || 0)}</span>
                      <button onClick={() => cancelBooking(b.id)} className="rounded-lg border border-red-800 px-3 py-2 text-red-300">
                        إلغاء
                      </button>
                    </div>
                  ))}
                  {cancelPhone && customerBookings.length === 0 && <p className="text-sm muted">لا توجد حجوزات بهذا الرقم.</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="panel rounded-3xl p-7 text-center">
            <div className="mb-4 text-5xl gold">♛</div>
            <h3 className="text-2xl font-black gold">صالون أبو محمد</h3>
            <p className="mt-2 text-sm muted">جودة • أناقة • احترافية</p>
            <div className="my-6 border-t border-[#604a28]" />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[#17130d] p-4">
                <div className="mb-2 text-2xl gold">◷</div>
                <b>15 دقيقة</b>
                <p className="mt-1 text-xs muted">مدة الموعد</p>
              </div>
              <div className="rounded-xl bg-[#17130d] p-4">
                <div className="mb-2 text-2xl gold">✦</div>
                <b>حجز سهل</b>
                <p className="mt-1 text-xs muted">بخطوات بسيطة</p>
              </div>
            </div>
          </div>
          <div className="panel rounded-3xl p-6">
            <h3 className="mb-4 text-lg font-bold gold">مواعيد العمل</h3>
            {days.map((day, i) => (
              <div key={day} className="flex justify-between border-b border-[#382c1b] py-3 text-sm last:border-0">
                <span>{day}</span>
                <span className="muted">
                  {schedule[i].open ? `${schedule[i].start} - ${schedule[i].end}` : "مغلق"}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <footer className="border-t border-[#8d682e] bg-black px-5 py-8 text-center">
        <div className="mb-2 text-xl font-black gold">✂ أبو محمد</div>
        <p className="text-xs tracking-widest text-[#a99a7b]">BARBER SHOP · STYLE WITH CLASS</p>
        <p className="mt-4 text-xs muted">© {new Date().getFullYear()} صالون أبو محمد</p>
      </footer>

      {admin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 p-4 backdrop-blur-sm">
          <div className="panel my-5 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 md:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="text-xs tracking-[3px] gold">PRIVATE CONTROL</div>
                <h2 className="mt-1 text-2xl font-black gold">لوحة الحلاق</h2>
              </div>
              <button onClick={() => setAdmin(false)} className="rounded-full border border-[#765b30] px-4 py-2">✕</button>
            </div>

            {!loggedIn ? (
              <div className="mx-auto max-w-sm py-8 text-center">
                <div className="mb-4 text-5xl gold">♙</div>
                <h3 className="mb-2 text-xl font-bold">دخول الحلاق</h3>
                <p className="mb-5 text-sm muted">أدخل رمز الدخول الخاص بك</p>
                <input className="field text-center" type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="أدخل الرمز" />
                <button onClick={login} className="gold-button mt-4 w-full rounded-xl py-3">دخول</button>
                <p className="mt-4 text-xs muted">رمز التجربة: 555</p>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="rounded-xl border border-[#765b30] bg-[#17130d] p-4">
                  <h3 className="mb-4 font-bold gold">إدارة الدوام الأسبوعي</h3>
                  <div className="space-y-3">
                    {days.map((day, i) => (
                      <div key={day} className="grid items-center gap-3 rounded-xl border border-[#3c2e1a] p-3 sm:grid-cols-[.8fr_1fr_1fr_1fr]">
                        <b>{day}</b>
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={schedule[i].open} onChange={(e) => updateDay(i, "open", e.target.checked)} />
                          مفتوح
                        </label>
                        <div>
                          <label className="mb-1 block text-xs muted">من الساعة</label>
                          <input type="time" className="field" value={schedule[i].start} onChange={(e) => updateDay(i, "start", e.target.value)} />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs muted">حتى الساعة</label>
                          <input type="time" className="field" value={schedule[i].end} onChange={(e) => updateDay(i, "end", e.target.value)} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#765b30] bg-[#17130d] p-4">
                  <h3 className="mb-2 font-bold gold">إدارة التأخير</h3>
                  <p className="mb-4 text-sm muted">التاريخ المحدد: {formatDate(date)}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button onClick={addDelay} className="gold-button rounded-xl px-5 py-3">＋ إضافة 10 دقائق</button>
                    <button onClick={resetDelay} className="rounded-xl border border-[#765b30] px-5 py-3">إلغاء التأخير</button>
                    <span className="text-sm gold">التأخير الحالي: {delay} دقيقة</span>
                  </div>
                  <p className="mt-3 text-xs muted">في هذا النموذج، يتغير الوقت المعروض للمواعيد عند إضافة التأخير.</p>
                </div>

                <div>
                  <h3 className="mb-4 font-bold gold">الحجوزات — {formatDate(date)}</h3>
                  {dayBookings.length === 0 ? (
                    <p className="rounded-xl border border-[#604a28] p-5 text-center muted">لا توجد حجوزات في هذا اليوم.</p>
                  ) : (
                    <div className="space-y-2">
                      {[...dayBookings].sort((a, b) => a.time.localeCompare(b.time)).map((b) => (
                        <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#4d3b20] bg-[#15120e] p-4">
                          <div>
                            <b>{b.name}</b>
                            <div className="mt-1 text-xs muted">{b.phone}</div>
                          </div>
                          <div className="gold font-bold">{addMinutes(b.time, delay)}</div>
                          <button onClick={() => cancelBooking(b.id)} className="rounded-lg border border-red-900 px-3 py-2 text-sm text-red-300">إلغاء الحجز</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={() => setLoggedIn(false)} className="w-full rounded-xl border border-[#765b30] py-3 text-sm">تسجيل الخروج</button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}