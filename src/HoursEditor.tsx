import { useState } from "react";
import { days, parseSchedule, type DayKey, type Schedule, type Slot } from "../businessHours";

const labels: Record<string, string[]> = {
  az: ["Həftəlik cədvəl", "Hər gün", "Bağlı", "Bakı vaxtı", "Saat əlavə et", "Sil"],
  en: ["Weekly schedule", "Every day", "Closed", "Baku time", "Add hours", "Remove"],
  tr: ["Haftalık program", "Her gün", "Kapalı", "Bakü saati", "Saat ekle", "Sil"],
  ru: ["По дням недели", "Каждый день", "Закрыто", "Время Баку", "Добавить часы", "Удалить"],
};
export function HoursEditor({ value, lang, onChange }: {
  value: string; lang: string; onChange: (value: string) => void;
}) {
  const [week, daily, closed, zone, add, remove] = labels[lang] || labels.az;
  const times: Record<string, string[]> = {
    az: ["Açılış", "Bağlanış"], en: ["Opening", "Closing"], ru: ["Открытие", "Закрытие"], tr: ["Açılış", "Kapanış"]
  };
  const slots = parseSchedule(value, true);
  const weekly = !!slots && value.trim().startsWith("{");
  const [saved, setSaved] = useState<Schedule | null>(null);
  const input = "min-w-0 rounded-lg border border-slate-300 bg-transparent p-2";
  const update = (day: DayKey, list: Slot[]) =>
    onChange(JSON.stringify({ slots: { ...slots, [day]: list } }));
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm">{zone} · Asia/Baku</span>
      <button type="button" className="rounded-lg border px-3 py-2 text-sm font-semibold" onClick={() => {
        if (weekly) {
          setSaved(slots);
          const first = slots.mon?.[0];
          onChange(first ? first.open + " - " + first.close : "");
        } else {
          onChange(JSON.stringify({ slots: saved || slots || parseSchedule("09:00 - 23:00") }));
        }
      }}>{weekly ? daily : week}</button>
    </div>
    {!weekly ? <input className={input + " w-full"} aria-label={daily} placeholder="09:00 - 23:00 / 24/7"
      value={value} onChange={e => { setSaved(null); onChange(e.target.value); }} /> :
      [...days.slice(1), days[0]].map(day => {
        const name = lang === "az" ? ["Bazar", "Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə"][days.indexOf(day)] : new Date(2026, 1, 1 + days.indexOf(day)).toLocaleDateString(lang, { weekday: "long" });
        const list = slots[day] || [];
        return <div key={day} className="space-y-2 border-t py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold capitalize">{name}{!list.length && " · " + closed}</span>
            <button type="button" className="rounded border px-3 py-1" aria-label={name + " " + add}
              onClick={() => update(day, [...list, { open: "09:00", close: "23:00" }])}>+</button>
          </div>
          {list.map((slot, i) => <div key={i} className="flex items-center gap-2">
            {(["open", "close"] as const).map(field => <input key={field}
              type="time" className={input + " w-28"}
              aria-label={name + " " + (times[lang] || times.az)[field === "open" ? 0 : 1]} value={slot[field] === "24:00" ? "00:00" : slot[field]}
              onChange={e => {
                if (!e.target.value) return;
                update(day, list.map((s, j) => j === i ? { ...s, [field]: field === "close" && e.target.value === "00:00" ? "24:00" : e.target.value } : s));
              }} />)}
            <button type="button" className="px-2 text-lg" aria-label={name + " " + remove}
              onClick={() => update(day, list.filter((_, j) => j !== i))}>×</button>
          </div>)}
        </div>;
      })}
  </div>;
}
