
"use client";

import { useEffect, useState } from "react";

type DaySchedule = {
  open: boolean;
  start: string;
  end: string;
};

type Appointment = {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
};

const dayNames = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

const initialSchedule: Record<number, DaySchedule> = {
  0: { open: true, start: "16:00", end: "20:00" },
  1: { open: true, start: "16:00", end: "20:00" },
  2: { open: true, start: "16:00", end: "20:00" },
  3: { open: true, start: "16:00", end: "20:00" },
  4: { open: true, start: "16:00", end: "20:00" },
  5: { open: true, start: "10:00", end: "14:00" },
  6: { open: false, start: "16:00", end: "20:00" },
};

function getSlots(start: string, end: string) {
  const slots: string[] = [];

  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);

  const startTotal = startH * 60 + startM;
  const endTotal = endH * 60 + endM;

  for (let time = startTotal; time + 15 <= endTotal; time += 15) {
    const h = Math.floor(time / 60);
    const m = time % 60;

    slots.push(
      `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
    );
  }

  return slots;
}

function formatDate(date: string) {
  if (!date) return "";

  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function getTodayInfo() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return {
    date: `${year}-${month}-${day}`,
    time: `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`,
    weekday: now.getDay(),
  };
}

export default function Home() {
  const [todayDate, setTodayDate] = useState("");
  const [todayWeekday, setTodayWeekday] = useState(-1);
  const [currentTime, setCurrentTime] = useState("");

  const [selectedTime, setSelectedTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [schedule, setSchedule] =
    useState<Record<number, DaySchedule>>(initialSchedule);

  const [delay, setDelay] = useState(0);

  const [adminMode, setAdminMode] = useState(false);
  const [adminDay, setAdminDay] = useState(-1);
  const [adminBookingsDate, setAdminBookingsDate] = useState("");

  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");

  // تحديث التاريخ والوقت بعد تحميل الصفحة
  useEffect(() => {
    const updateClock = () => {
      const info = getTodayInfo();

      setTodayDate((previous) => {
        if (previous && previous !== info.date) {
          setSelectedTime("");
          setMessage("");
        }
        return info.date;
      });

      setTodayWeekday(info.weekday);
      setCurrentTime(info.time);

      setAdminDay((previous) =>
        previous === -1 ? info.weekday : previous
      );

      setAdminBookingsDate((previous) =>
        !previous ? info.date : previous
      );
    };

    updateClock();

    const timer = window.setInterval(updateClock, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // تحميل البيانات المحفوظة
  useEffect(() => {
    try {
      const savedAppointments = localStorage.getItem("nhive-appointments");
      const savedSchedule = localStorage.getItem("nhive-schedule");
      const savedDelay = localStorage.getItem("nhive-delay");

      if (savedAppointments) {
        setAppointments(JSON.parse(savedAppointments));
      }

      if (savedSchedule) {
        const parsed = JSON.parse(savedSchedule);
        setSchedule({ ...initialSchedule, ...parsed });
      }

      if (savedDelay) {
        setDelay(Math.max(0, Number(savedDelay) || 0));
      }
    } catch {
      setMessage("حدث خطأ أثناء تحميل البيانات المحفوظة.");
    }

    setLoaded(true);
  }, []);

  // حفظ البيانات
  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem(
      "nhive-appointments",
      JSON.stringify(appointments)
    );

    localStorage.setItem("nhive-schedule", JSON.stringify(schedule));
    localStorage.setItem("nhive-delay", String(delay));
  }, [appointments, schedule, delay, loaded]);

  const customerSchedule = schedule[todayWeekday];

  const customerAppointments = appointments.filter(
    (appointment) => appointment.date === todayDate
  );

  const slots = customerSchedule?.open
    ? getSlots(customerSchedule.start, customerSchedule.end)
    : [];

  const adminAppointments = appointments
    .filter((appointment) => appointment.date === adminBookingsDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const adminSchedule = schedule[adminDay];

  function handleBooking() {
    if (!todayDate || !selectedTime || !name.trim() || !phone.trim()) {
      setMessage("يرجى تعبئة الاسم ورقم الهاتف واختيار موعد.");
      return;
    }

    const now = getTodayInfo();

    if (now.date !== todayDate) {
      setMessage("تغير اليوم. يرجى تحديث الصفحة واختيار موعد جديد.");
      return;
    }

    if (selectedTime <= now.time) {
      setMessage("هذا الموعد انتهى. اختر وقتًا لاحقًا.");
      setSelectedTime("");
      return;
    }

    const alreadyBooked = appointments.some(
      (appointment) =>
        appointment.date === todayDate &&
        appointment.time === selectedTime
    );

    if (alreadyBooked) {
      setMessage("عذرًا، هذا الموعد محجوز بالفعل.");
      setSelectedTime("");
      return;
    }

    const newAppointment: Appointment = {
      id: crypto.randomUUID(),
      name: name.trim(),
      phone: phone.trim(),
      date: todayDate,
      time: selectedTime,
    };

    setAppointments((previous) => [...previous, newAppointment]);

    setName("");
    setPhone("");
    setSelectedTime("");
    setMessage("تم حجز موعدك بنجاح! نتطلع لرؤيتك.");
  }

  function updateSchedule(field: keyof DaySchedule, value: string | boolean) {
    if (adminDay < 0) return;

    setSchedule((previous) => ({
      ...previous,
      [adminDay]: {
        ...previous[adminDay],
        [field]: value,
      },
    }));
  }

  function cancelAppointment(id: string) {
    const confirmed = window.confirm("هل أنت متأكد من إلغاء هذا الحجز؟");

    if (!confirmed) return;

    setAppointments((previous) =>
      previous.filter((appointment) => appointment.id !== id)
    );
  }

  if (!todayDate || !loaded || adminDay === -1) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[#101010] text-white flex items-center justify-center"
      >
        <p className="text-xl">جارٍ تحميل NHIVE BARBER...</p>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#101010] text-white"
    >
      <header className="border-b border-[#333] bg-[#171717] px-5 py-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-wider text-[#d6ad60]">
              NHIVE BARBER
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              تجربة حلاقة مميزة وحجز سهل
            </p>
          </div>

          <button
            onClick={() => {
              setAdminMode(!adminMode);
              setMessage("");
            }}
            className="rounded-xl border border-[#d6ad60] px-4 py-3 text-sm font-bold text-[#d6ad60] transition hover:bg-[#d6ad60] hover:text-black"
          >
            {adminMode ? "واجهة الزبائن" : "لوحة الحلاق"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10">
        {!adminMode ? (
          <section className="mx-auto max-w-xl">
            <div className="mb-8 text-center">
              <p className="mb-3 text-sm font-bold tracking-[0.3em] text-[#d6ad60]">
                WELCOME TO
              </p>

              <h2 className="text-4xl font-black">
                احجز موعدك اليوم
              </h2>

              <p className="mt-3 text-gray-400">
                اختر الوقت المناسب لك واحصل على موعدك بسهولة.
              </p>
            </div>

            <div className="rounded-3xl border border-[#393939] bg-[#1b1b1b] p-6 shadow-2xl">
              <div className="mb-6 rounded-2xl bg-[#252525] p-4 text-center">
                <p className="text-sm text-gray-400">تاريخ اليوم</p>
                <p className="mt-1 text-2xl font-bold text-[#d6ad60]">
                  {formatDate(todayDate)}
                </p>

                <p className="mt-2 text-sm text-gray-400">
                  {dayNames[todayWeekday]}
                </p>
              </div>

              <div className="mb-6">
                <h3 className="mb-3 text-lg font-bold">
                  1. اختر موعدك
                </h3>

                {!customerSchedule?.open ? (
                  <div className="rounded-xl bg-red-950/40 p-5 text-center text-red-300">
                    عذرًا، الصالون مغلق اليوم.
                  </div>
                ) : slots.length === 0 ? (
                  <div className="rounded-xl bg-[#252525] p-5 text-center text-gray-400">
                    لا توجد مواعيد متاحة اليوم.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {slots.map((time) => {
                      const booked = customerAppointments.some(
                        (appointment) => appointment.time === time
                      );

                      const past = time <= currentTime;
                      const disabled = booked || past;

                      return (
                        <button
                          key={time}
                          disabled={disabled}
                          onClick={() => {
                            setSelectedTime(time);
                            setMessage("");
                          }}
                          className={`rounded-xl border p-3 text-sm font-bold transition ${
                            booked
                              ? "cursor-not-allowed border-red-900 bg-red-950/60 text-red-300"
                              : past
                              ? "cursor-not-allowed border-gray-700 bg-gray-800 text-gray-500"
                              : selectedTime === time
                              ? "border-[#d6ad60] bg-[#d6ad60] text-black"
                              : "border-[#444] bg-[#252525] text-white hover:border-[#d6ad60]"
                          }`}
                        >
                          <span className="block">{time}</span>

                          <span className="mt-1 block text-xs">
                            {booked ? "محجوز" : past ? "انتهى" : "متاح"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="mt-4 text-xs text-gray-500">
                  المواعيد باللون الأحمر محجوزة، والرمادية انتهى وقتها.
                </p>
              </div>

              <div className="mb-6">
                <h3 className="mb-3 text-lg font-bold">
                  2. معلوماتك
                </h3>

                <label className="mb-2 block text-sm text-gray-300">
                  الاسم الكامل
                </label>

                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="اكتب اسمك"
                  className="mb-4 w-full rounded-xl border border-[#444] bg-[#252525] p-4 text-white outline-none focus:border-[#d6ad60]"
                />

                <label className="mb-2 block text-sm text-gray-300">
                  رقم الهاتف
                </label>

                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="05X-XXXXXXX"
                  className="w-full rounded-xl border border-[#444] bg-[#252525] p-4 text-white outline-none focus:border-[#d6ad60]"
                />
              </div>

              {selectedTime && (
                <div className="mb-5 rounded-xl border border-[#d6ad60]/40 bg-[#d6ad60]/10 p-4 text-center">
                  <p className="text-sm text-gray-300">
                    الموعد الذي اخترته
                  </p>
                  <p className="mt-1 text-2xl font-black text-[#d6ad60]">
                    {selectedTime}
                  </p>
                </div>
              )}

              <button
                onClick={handleBooking}
                className="w-full rounded-xl bg-[#d6ad60] p-4 font-black text-black transition hover:bg-[#efc77b]"
              >
                تأكيد الحجز
              </button>

              {message && (
                <p className="mt-5 rounded-xl bg-[#292929] p-4 text-center text-sm text-[#d6ad60]">
                  {message}
                </p>
              )}
            </div>
          </section>
        ) : (
          <section>
            <div className="mb-8">
              <p className="text-sm font-bold tracking-widest text-[#d6ad60]">
                ADMIN DASHBOARD
              </p>

              <h2 className="mt-2 text-3xl font-black">
                لوحة إدارة الصالون
              </h2>

              <p className="mt-2 text-gray-400">
                إدارة ساعات العمل والحجوزات والتأخير.
              </p>
            </div>

            <div className="mb-7 grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-[#393939] bg-[#1b1b1b] p-6">
                <h3 className="mb-5 text-xl font-bold text-[#d6ad60]">
                  ساعات العمل الأسبوعية
                </h3>

                <label className="mb-2 block text-sm text-gray-300">
                  اختر اليوم
                </label>

                <select
                  value={adminDay}
                  onChange={(e) => setAdminDay(Number(e.target.value))}
                  className="mb-5 w-full rounded-xl border border-[#444] bg-[#252525] p-3 text-white"
                >
                  {dayNames.map((day, index) => (
                    <option key={day} value={index}>
                      {day}
                    </option>
                  ))}
                </select>

                <label className="mb-5 flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={adminSchedule?.open ?? false}
                    onChange={(e) =>
                      updateSchedule("open", e.target.checked)
                    }
                    className="h-5 w-5 accent-[#d6ad60]"
                  />
                  <span>الصالون مفتوح في هذا اليوم</span>
                </label>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-2 block text-sm text-gray-400">
                      من الساعة
                    </label>

                    <input
                      type="time"
                      value={adminSchedule?.start ?? "16:00"}
                      onChange={(e) =>
                        updateSchedule("start", e.target.value)
                      }
                      className="w-full rounded-xl border border-[#444] bg-[#252525] p-3 text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-400">
                      إلى الساعة
                    </label>

                    <input
                      type="time"
                      value={adminSchedule?.end ?? "20:00"}
                      onChange={(e) =>
                        updateSchedule("end", e.target.value)
                      }
                      className="w-full rounded-xl border border-[#444] bg-[#252525] p-3 text-white"
                    />
                  </div>
                </div>

                <p className="mt-5 text-xs text-gray-500">
                  مدة كل موعد 15 دقيقة.
                </p>
              </div>

              <div className="rounded-2xl border border-[#393939] bg-[#1b1b1b] p-6">
                <h3 className="mb-5 text-xl font-bold text-[#d6ad60]">
                  إعدادات التأخير
                </h3>

                <label className="mb-2 block text-sm text-gray-300">
                  عدد دقائق التأخير
                </label>

                <input
                  type="number"
                  min="0"
                  max="300"
                  value={delay}
                  onChange={(e) =>
                    setDelay(
                      Math.min(300, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full rounded-xl border border-[#444] bg-[#252525] p-4 text-white"
                />

                <p className="mt-4 text-sm text-gray-400">
                  قيمة التأخير الحالية: {delay} دقيقة.
                </p>

                <p className="mt-3 text-xs text-gray-500">
                  هذا الإعداد يحفظ قيمة التأخير فقط؛ لا يغيّر مواعيد الحجوزات تلقائيًا في هذه النسخة.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#393939] bg-[#1b1b1b] p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <h3 className="text-xl font-bold text-[#d6ad60]">
                  إدارة الحجوزات
                </h3>

                <span className="rounded-full bg-[#303030] px-4 py-2 text-sm">
                  عدد الحجوزات: {adminAppointments.length}
                </span>
              </div>

              <label className="mb-2 block text-sm text-gray-300">
                اختر تاريخ الحجوزات
              </label>

              <input
                type="date"
                value={adminBookingsDate}
                onChange={(e) => setAdminBookingsDate(e.target.value)}
                className="mb-6 w-full rounded-xl border border-[#444] bg-[#252525] p-3 text-white sm:w-auto"
              />

              {adminAppointments.length === 0 ? (
                <div className="rounded-xl bg-[#252525] p-8 text-center text-gray-400">
                  لا توجد حجوزات في هذا التاريخ.
                </div>
              ) : (
                <div className="space-y-3">
                  {adminAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#393939] bg-[#252525] p-4"
                    >
                      <div>
                        <p className="font-bold">
                          {appointment.name}
                        </p>

                        <p className="mt-1 text-sm text-gray-400">
                          {appointment.phone}
                        </p>

                        <p className="mt-2 font-bold text-[#d6ad60]">
                          الساعة {appointment.time}
                        </p>
                      </div>

                      <button
                        onClick={() => cancelAppointment(appointment.id)}
                        className="rounded-lg border border-red-800 px-4 py-2 text-sm text-red-300 transition hover:bg-red-950"
                      >
                        إلغاء الحجز
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <footer className="mt-10 border-t border-[#333] bg-[#171717] px-5 py-7 text-center">
        <p className="font-black tracking-widest text-[#d6ad60]">
          NHIVE AI
        </p>

        <p className="mt-2 text-xs text-gray-500">
          Smart Booking Experience
        </p>
      </footer>
    </main>
  );
}