import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Compass,
  Download,
  Eye,
  EyeOff,
  Flag,
  Landmark,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCw,
  Sun,
  Sunset,
  Trees,
  Utensils,
  X,
} from 'lucide-react';
import {
  SCHOOL_LOCATIONS,
  SchoolLocation,
  SchoolZone,
  ZONE_LABELS,
} from './data/locations';
import { createSchoolMapEngine, SchoolMapEngine } from './scene/createSchoolMapEngine';
import { downloadSingleFileHtml } from './utils/exportSingleHtml';

const ZONE_ORDER: SchoolZone[] = ['overview', 'front', 'center', 'left', 'right', 'back'];

function LocationIcon({ icon, className }: { icon: SchoolLocation['icon']; className?: string }) {
  const props = { className: className ?? 'w-4 h-4 shrink-0' };
  switch (icon) {
    case 'compass':
      return <Compass {...props} />;
    case 'temple':
      return <Landmark {...props} />;
    case 'flag':
      return <Flag {...props} />;
    case 'canteen':
      return <Utensils {...props} />;
    case 'lawn':
      return <Trees {...props} />;
    case 'road':
    case 'gate':
    case 'sign':
      return <MapPin {...props} />;
    default:
      return <Building2 {...props} />;
  }
}

function formatThaiTime(hour: number): { clock: string; phase: string; isNight: boolean; isSunset: boolean } {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  const hh = String(m === 60 ? h + 1 : h).padStart(2, '0');
  const mm = String(m === 60 ? 0 : m).padStart(2, '0');
  const isNight = hour >= 19.0 || hour < 6.0;
  const isSunset = (hour >= 16.5 && hour < 19.0) || (hour >= 6.0 && hour < 7.2);
  const phase = isNight ? 'กลางคืน' : isSunset ? 'ยามเย็น' : 'กลางวัน';
  return { clock: `${hh}:${mm} น.`, phase, isNight, isSunset };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SchoolMapEngine | null>(null);

  const [selectedLocation, setSelectedLocation] = useState<SchoolLocation>(SCHOOL_LOCATIONS[0]);
  const [timeHour, setTimeHour] = useState<number>(10.5);
  const [labelsVisible, setLabelsVisible] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [showDetailCard, setShowDetailCard] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Initialize Three.js engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = createSchoolMapEngine(mountEl, {
      onSelectLocation: (loc) => {
        setSelectedLocation(loc);
        setShowDetailCard(true);
      },
      onContextLostChange: (lost) => {
        setContextLost(lost);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync time of day
  useEffect(() => {
    engineRef.current?.setTimeOfDay(timeHour);
  }, [timeHour]);

  // Sync label visibility
  useEffect(() => {
    engineRef.current?.setLabelsVisible(labelsVisible);
  }, [labelsVisible]);

  // Sync auto-rotate
  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  const handleSelectLocation = (loc: SchoolLocation) => {
    setSelectedLocation(loc);
    setShowDetailCard(true);
    engineRef.current?.focusLocation(loc.id);
  };

  const timeInfo = formatThaiTime(timeHour);
  const darkUi = timeInfo.isNight;

  const panelSurface = darkUi
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-xl'
    : 'bg-white/95 text-slate-900 border-slate-200/90 shadow-lg';

  const mutedText = darkUi ? 'text-slate-400' : 'text-slate-500';
  const dividerBorder = darkUi ? 'border-slate-800' : 'border-slate-200/80';

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL + CSS2DRenderer Mount Container */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full"
        aria-label="แผนที่ 3 มิติ โรงเรียนวัดห้วยคู"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center text-white">
            <h2 className="font-display text-lg font-bold">ไม่สามารถแสดงผลกราฟิก 3 มิติได้ชั่วคราว</h2>
            <p className="mt-2 text-sm text-slate-300">
              เบราว์เซอร์กำลังรีเซ็ตบริบท WebGL กรุณารอสักครู่หรือรีเฟรชหน้าเว็บใหม่อีกครั้ง
            </p>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-4">
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-2 transition-colors duration-200 ${panelSurface}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm font-bold leading-tight whitespace-nowrap sm:text-base">
              โรงเรียนวัดห้วยคู
            </h1>
            <p className={`text-xs leading-tight whitespace-nowrap ${mutedText}`}>
              สพป.สงขลา เขต 3 · แผนที่ 3 มิติ
            </p>
          </div>
        </div>

        <div
          className={`pointer-events-auto flex items-center gap-1.5 rounded-xl border p-1.5 transition-colors duration-200 ${panelSurface}`}
        >
          <button
            type="button"
            onClick={() => handleSelectLocation(SCHOOL_LOCATIONS[0])}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedLocation.id === 'overview'
                ? 'bg-blue-600 text-white'
                : darkUi
                  ? 'text-slate-200 hover:bg-slate-800'
                  : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>ภาพรวม</span>
          </button>

          <button
            type="button"
            onClick={() => setLabelsVisible((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              labelsVisible
                ? darkUi
                  ? 'bg-slate-800 text-sky-300'
                  : 'bg-sky-50 text-sky-700'
                : darkUi
                  ? 'text-slate-400 hover:bg-slate-800'
                  : 'text-slate-500 hover:bg-slate-100'
            }`}
            title="แสดงหรือซ่อนป้ายชื่ออาคารบนแผนที่"
          >
            {labelsVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{labelsVisible ? 'ซ่อนป้าย' : 'แสดงป้าย'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              autoRotate
                ? 'bg-amber-500 text-white'
                : darkUi
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
            }`}
            title="หมุนมุมมองรอบโรงเรียนอัตโนมัติ"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">หมุน 360°</span>
          </button>

          <button
            type="button"
            onClick={downloadSingleFileHtml}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              darkUi
                ? 'text-emerald-300 hover:bg-slate-800'
                : 'text-emerald-700 hover:bg-emerald-50'
            }`}
            title="ดาวน์โหลดเป็นไฟล์ HTML เดี่ยวแบบออฟไลน์"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">ไฟล์ HTML เดี่ยว</span>
          </button>
        </div>
      </header>

      {/* Left Menu: Select Buildings & Zones */}
      <aside className="pointer-events-none fixed top-20 bottom-4 left-3 z-20 flex items-start">
        {leftOpen ? (
          <div
            className={`pointer-events-auto flex max-h-full w-60 flex-col rounded-2xl border transition-colors duration-200 sm:w-64 ${panelSurface}`}
          >
            <div className={`flex items-center justify-between border-b px-3.5 py-2.5 ${dividerBorder}`}>
              <div>
                <h2 className="font-display text-sm font-bold leading-snug">จุดสำคัญและอาคาร</h2>
                <p className={`text-[11px] ${mutedText}`}>เลือกเพื่อเลื่อนกล้องเข้าชม</p>
              </div>
              <button
                type="button"
                onClick={() => setLeftOpen(false)}
                className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                  darkUi ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                }`}
                aria-label="ซ่อนเมนูด้านซ้าย"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            <nav className="thin-scroll flex-1 overflow-y-auto p-2 space-y-3" aria-label="รายการอาคาร">
              {ZONE_ORDER.map((zoneKey) => {
                const items = SCHOOL_LOCATIONS.filter((l) => l.zone === zoneKey);
                if (items.length === 0) return null;
                return (
                  <div key={zoneKey}>
                    <div className={`px-2 pb-1 text-[11px] font-semibold ${mutedText}`}>
                      {ZONE_LABELS[zoneKey]}
                    </div>
                    <div className="space-y-1">
                      {items.map((loc) => {
                        const isActive = selectedLocation.id === loc.id;
                        return (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() => handleSelectLocation(loc)}
                            className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                              isActive
                                ? darkUi
                                  ? 'border-blue-500/60 bg-blue-600/20 text-blue-200 font-semibold'
                                  : 'border-blue-200 bg-blue-50 text-blue-700 font-semibold'
                                : darkUi
                                  ? 'border-transparent text-slate-200 hover:bg-slate-800/80'
                                  : 'border-transparent text-slate-700 hover:bg-slate-100/80'
                            }`}
                          >
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
                              style={{ backgroundColor: loc.badgeColor }}
                            >
                              <LocationIcon icon={loc.icon} className="h-3.5 w-3.5" />
                            </span>
                            <span className="truncate">{loc.shortName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLeftOpen(true)}
            className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${panelSurface}`}
          >
            <PanelLeftOpen className="h-4 w-4 text-blue-600" />
            <span>รายการอาคาร</span>
          </button>
        )}
      </aside>

      {/* Right Panel: Day / Night Time Control */}
      <aside className="pointer-events-none fixed top-20 right-3 z-20 flex flex-col items-end">
        {rightOpen ? (
          <div
            className={`pointer-events-auto w-56 rounded-2xl border p-3.5 transition-colors duration-200 sm:w-60 ${panelSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {timeInfo.isNight ? (
                  <Moon className="h-4 w-4 text-amber-300" />
                ) : timeInfo.isSunset ? (
                  <Sunset className="h-4 w-4 text-orange-500" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-500" />
                )}
                <h2 className="font-display text-xs font-bold whitespace-nowrap">เวลา กลางวัน / กลางคืน</h2>
              </div>
              <button
                type="button"
                onClick={() => setRightOpen(false)}
                className={`rounded-md p-1 transition-colors cursor-pointer ${
                  darkUi ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                }`}
                aria-label="ย่อแถบเวลา"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="font-display text-xl font-bold tabular-nums">{timeInfo.clock}</span>
              <span
                className={`text-xs font-semibold ${
                  timeInfo.isNight
                    ? 'text-amber-300'
                    : timeInfo.isSunset
                      ? 'text-orange-500'
                      : 'text-sky-600'
                }`}
              >
                {timeInfo.phase}
              </span>
            </div>

            {/* Time Range Slider */}
            <div className="mt-3">
              <div
                className="relative flex h-6 items-center rounded-full px-1.5"
                style={{
                  background:
                    'linear-gradient(90deg, #0f172a 0%, #fb923c 18%, #38bdf8 40%, #7dd3fc 60%, #fb923c 78%, #0f172a 100%)',
                }}
              >
                <input
                  type="range"
                  min={5}
                  max={23.5}
                  step={0.1}
                  value={timeHour}
                  onChange={(e) => setTimeHour(parseFloat(e.target.value))}
                  className="time-slider w-full"
                  aria-label="ปรับเวลา กลางวัน กลางคืน"
                />
              </div>
              <div className={`mt-1 flex justify-between text-[10px] tabular-nums ${mutedText}`}>
                <span>05:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:30</span>
              </div>
            </div>

            {/* Quick Day / Sunset / Night Buttons */}
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setTimeHour(10.5)}
                className={`flex flex-col items-center gap-0.5 rounded-xl border py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  !timeInfo.isNight && !timeInfo.isSunset
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : darkUi
                      ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>กลางวัน</span>
              </button>
              <button
                type="button"
                onClick={() => setTimeHour(17.8)}
                className={`flex flex-col items-center gap-0.5 rounded-xl border py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  timeInfo.isSunset
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : darkUi
                      ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sunset className="h-3.5 w-3.5" />
                <span>ยามเย็น</span>
              </button>
              <button
                type="button"
                onClick={() => setTimeHour(21.5)}
                className={`flex flex-col items-center gap-0.5 rounded-xl border py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  timeInfo.isNight
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : darkUi
                      ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>กลางคืน</span>
              </button>
            </div>

            <p className={`mt-2.5 border-t pt-2 text-[11px] leading-relaxed ${dividerBorder} ${mutedText}`}>
              {timeInfo.isNight || timeInfo.isSunset
                ? 'ไฟภายในอาคารเรียน วัดห้วยคู และไฟถนนส่องสว่างอัตโนมัติ'
                : 'ลากแถบเวลาเพื่อชมบรรยากาศเย็นหรือไฟส่องสว่างตอนกลางคืน'}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRightOpen(true)}
            className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${panelSurface}`}
          >
            {timeInfo.isNight ? (
              <Moon className="h-4 w-4 text-amber-300" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span className="tabular-nums">{timeInfo.clock}</span>
          </button>
        )}
      </aside>

      {/* Bottom-Center Location Detail Card */}
      {showDetailCard && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 w-[min(460px,calc(100vw-24px))] -translate-x-1/2 hidden md:block">
          <div
            className={`pointer-events-auto rounded-2xl border px-4 py-3 transition-colors duration-200 ${panelSurface}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className={`text-[11px] font-semibold ${mutedText}`}>
                  {selectedLocation.zoneLabel}
                </div>
                <h3 className="font-display text-sm font-bold leading-snug sm:text-base">
                  {selectedLocation.name}
                </h3>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {selectedLocation.id !== 'overview' && (
                  <button
                    type="button"
                    onClick={() => handleSelectLocation(SCHOOL_LOCATIONS[0])}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      darkUi
                        ? 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    }`}
                  >
                    กลับภาพรวม
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowDetailCard(false)}
                  className={`rounded-lg p-1 transition-colors cursor-pointer ${
                    darkUi ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                  aria-label="ปิดรายละเอียด"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className={`mt-1 text-xs leading-relaxed ${darkUi ? 'text-slate-300' : 'text-slate-600'}`}>
              {selectedLocation.description}
            </p>

            <div className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] ${mutedText}`}>
              {selectedLocation.highlights.map((item, idx) => (
                <span key={item} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{item}</span>
                </span>
              ))}
            </div>

            <div className={`mt-2 border-t pt-1.5 text-[11px] ${dividerBorder} ${mutedText}`}>
              ลากเมาส์เพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อนแผนที่ · คลิกที่ป้ายชื่อหรือตัวอาคารเพื่อเข้าชม
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
