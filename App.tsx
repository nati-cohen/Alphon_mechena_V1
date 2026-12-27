import React, { useEffect, useState, useRef, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { fetchStudents, getCachedStudents, getLastUpdated } from './services/dataService';
import { Student } from './types';
import StudentList from './components/StudentList';
import StudentDetail from './components/StudentDetail';
import BirthdayPage from './components/BirthdayPage';
import DonationPage from './components/DonationPage';
import ContactPage from './components/ContactPage';
import InstallPwa from './components/InstallPwa';
import BirthdayPopup from './components/BirthdayPopup';
import { 
  getCurrentHebrewDateInfo, 
  normalizeHebrew, 
  isBirthdayMonthMatch 
} from './utils/hebrewDate';
import { initTheme } from './utils/theme';

const FAVORITES_STORAGE_KEY = 'favorite_student_ids_v1';

const App: React.FC = () => {
  // Stale-While-Revalidate: קריאה חד-פעמית מהמטמון המקומי
  const initialCacheRef = useRef<Student[] | null>(null);
  if (initialCacheRef.current === null) {
    initialCacheRef.current = getCachedStudents() || [];
  }
  const [students, setStudents] = useState<Student[]>(() => initialCacheRef.current || []);
  const [loading, setLoading] = useState<boolean>(() => !initialCacheRef.current || initialCacheRef.current.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(() => getLastUpdated());
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [birthdayTodayStudents, setBirthdayTodayStudents] = useState<Student[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const toggleFavorite = useCallback((studentId: string) => {
    setFavoriteIds(prev => {
      const next = prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const [mainListClass, setMainListClass] = useState('all');
  const [mainSearchQuery, setMainSearchQuery] = useState('');
  const [birthdayListClass, setBirthdayListClass] = useState('all');
  
  const [cardScaleLevel, setCardScaleLevel] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('app-card-scale-level');
      return saved ? parseInt(saved, 10) : 3;
    } catch {
      return 3;
    }
  });

  const findTodayBirthdays = useCallback((studentsData: Student[]) => {
    try {
      const { dayGematria, monthName } = getCurrentHebrewDateInfo();
      const cleanDay = normalizeHebrew(dayGematria);
      const cleanMonth = normalizeHebrew(monthName);

      const matches = studentsData.filter(s => {
        if (!s.birthday_hebrew) return false;
        const bDayRaw = s.birthday_hebrew.trim();
        const bDayParts = bDayRaw.split(/\s+/);
        if (bDayParts.length < 2) return false;
        const studentDay = normalizeHebrew(bDayParts[0]);
        const isSameDay = studentDay === cleanDay;
        const matchesMonth = isBirthdayMonthMatch(bDayRaw, cleanMonth);
        return isSameDay && matchesMonth;
      });

      setBirthdayTodayStudents(matches);
    } catch (e) {
      console.error("Error in findTodayBirthdays:", e);
    }
  }, []);

  useEffect(() => {
    // אתחול ערכת נושא וסנכרון סרגלי מערכת (Status Bar ו-Navigation Bar)
    initTheme();

    // בדיקת ימי הולדת על בסיס הנתונים שכבר במטמון
    const cachedData = initialCacheRef.current;
    if (cachedData && cachedData.length > 0) {
      findTodayBirthdays(cachedData);
    }

    // סנכרון שקט מול ה-Google Sheet CSV
    const loadData = async () => {
      try {
        const freshData = await fetchStudents();
        setStudents(freshData);
        findTodayBirthdays(freshData);
        setLastUpdated(getLastUpdated() || Date.now());
        setError(null);
      } catch (err) {
        console.warn("Could not fetch fresh data, using cached:", err);
        if (!cachedData || cachedData.length === 0) {
          setError('לא ניתן לטעון את רשימת התלמידים כרגע. אנא בדוק את החיבור לאינטרנט ונסה שוב.');
        }
      } finally {
        setLoading(false);
      }
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    loadData();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [findTodayBirthdays]);

  // סנכרון גודל כרטיסים ל-CSS Variable
  useEffect(() => {
    try {
      const root = document.documentElement;
      const scaleMap: Record<number, number> = {
        1: 0.75, 2: 0.88, 3: 1.0, 4: 1.15, 5: 1.35
      };
      const scaleValue = scaleMap[cardScaleLevel] || 1.0;
      root.style.setProperty('--card-scale', scaleValue.toString());
      localStorage.setItem('app-card-scale-level', cardScaleLevel.toString());
    } catch (e) {
      console.warn("Could not save cardScaleLevel:", e);
    }
  }, [cardScaleLevel]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const freshData = await fetchStudents();
      setStudents(freshData);
      findTodayBirthdays(freshData);
      setLastUpdated(getLastUpdated() || Date.now());
      setError(null);
    } catch (err) {
      console.warn("Could not refresh data:", err);
      if (students.length === 0) {
        setError('לא ניתן לטעון את רשימת התלמידים כרגע. אנא בדוק את החיבור לאינטרנט ונסה שוב.');
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-[#FAF8F5] dark:bg-stone-950 h-[100dvh] flex flex-col overflow-hidden shadow-2xl" dir="rtl" aria-label="טוען אלפון תלמידים">
        <div className="flex-shrink-0 border-b border-stone-200/80 dark:border-stone-800 px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3 space-y-3 animate-pulse">
          <div className="flex items-center justify-between min-h-[44px]">
            <div className="w-10 h-10 rounded-xl bg-stone-200 dark:bg-stone-800" />
            <div className="flex-1 flex flex-col items-center gap-1.5 px-2">
              <div className="h-5 w-36 rounded-lg bg-stone-200 dark:bg-stone-800" />
              <div className="h-3 w-24 rounded-md bg-stone-200/80 dark:bg-stone-800/80" />
            </div>
            <div className="w-10" />
          </div>
          <div className="h-10 w-full rounded-xl bg-stone-200/80 dark:bg-stone-800/80" />
          <div className="flex gap-1.5 overflow-hidden">
            <div className="h-7 w-24 rounded-lg bg-stone-300/70 dark:bg-stone-700/70 shrink-0" />
            <div className="h-7 w-16 rounded-lg bg-stone-200 dark:bg-stone-800 shrink-0" />
            <div className="h-7 w-20 rounded-lg bg-stone-200 dark:bg-stone-800 shrink-0" />
            <div className="h-7 w-20 rounded-lg bg-stone-200 dark:bg-stone-800 shrink-0" />
          </div>
        </div>

        <div className="flex-1 px-4 py-3 space-y-2.5 overflow-hidden animate-pulse">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800/90 p-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="w-12 h-12 rounded-full bg-stone-200 dark:bg-stone-800 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-28 rounded-md bg-stone-200 dark:bg-stone-800" />
                  <div className="h-3 w-36 rounded-md bg-stone-200/70 dark:bg-stone-800/70" />
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="w-8 h-8 rounded-xl bg-stone-200/70 dark:bg-stone-800/70" />
                <div className="w-8 h-8 rounded-xl bg-stone-200/70 dark:bg-stone-800/70" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error && students.length === 0) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center bg-[#FAF8F5] dark:bg-stone-950 flex-col gap-4 p-6 text-center" dir="rtl">
        <p className="text-sm font-medium text-stone-700 dark:text-stone-300 max-w-xs leading-relaxed">
          {error}
        </p>
        <button
          onClick={() => {
            setLoading(true);
            handleRefresh().finally(() => setLoading(false));
          }}
          className="bg-stone-900 hover:bg-stone-800 text-white dark:bg-stone-100 dark:text-stone-900 font-semibold py-2.5 px-5 rounded-xl shadow-sm transition-all active:scale-95 text-xs"
        >
          נסה שוב
        </button>
      </div>
    );
  }

  return (
    <HashRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <div className="max-w-md mx-auto bg-[#FAF8F5] dark:bg-stone-950 h-[100dvh] shadow-2xl overflow-hidden relative transition-colors duration-200">
        {birthdayTodayStudents.length > 0 && (
          <BirthdayPopup students={birthdayTodayStudents} />
        )}
        
        <Routes>
          <Route 
            path="/" 
            element={
              <StudentList 
                students={students} 
                selectedClass={mainListClass} 
                setSelectedClass={setMainListClass}
                searchQuery={mainSearchQuery}
                setSearchQuery={setMainSearchQuery}
                cardScaleLevel={cardScaleLevel}
                onScaleChange={setCardScaleLevel}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                lastUpdated={lastUpdated}
                isOnline={isOnline}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
              />
            } 
          />

          
          <Route 
            path="/student/:id" 
            element={
              <StudentDetail 
                students={students} 
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
              />
            } 
          />
          
          <Route 
            path="/birthdays" 
            element={
              <BirthdayPage 
                students={students} 
                selectedClass={birthdayListClass}
                setSelectedClass={setBirthdayListClass}
              />
            } 
          />

          <Route path="/donate" element={<DonationPage />} />
          <Route path="/donations" element={<DonationPage />} />
          <Route path="/contact" element={<ContactPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        
        <InstallPwa />
      </div>
    </HashRouter>
  );
};

export default App;
