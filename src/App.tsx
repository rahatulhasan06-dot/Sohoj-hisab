import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { CloudUserSummary } from './services/cloudSession';
import {
  buildCsvContent,
  createEntryId,
  createSeedState,
  currentTimeBangla,
  EntryType,
  formatTaka,
  isValidThemeId,
  LedgerEntry,
  LEGACY_STORAGE_KEY,
  LocalAppState,
  sanitizeCustomBazarItems,
  sanitizeEntry,
  STORAGE_KEY,
  TabId,
  ThemeId,
  todayISO,
} from './utils/ledger';
import { applyDevicePerfClass } from './utils/devicePerf';
import { parseApkAuthParams } from './utils/apkAuth';
import { AmbientOrbs } from './components/AmbientOrbs';
import { HeaderBar } from './components/HeaderBar';
import { AddEntryView } from './components/AddEntryView';
import { Toast } from './components/Toast';
import { OfflineIndicator } from './components/OfflineIndicator';

const ApkAuthBridge = lazy(() =>
  import('./components/ApkAuthBridge').then((m) => ({ default: m.ApkAuthBridge }))
);
const HistoryView = lazy(() =>
  import('./components/HistoryView').then((m) => ({ default: m.HistoryView }))
);
const SummaryView = lazy(() =>
  import('./components/SummaryView').then((m) => ({ default: m.SummaryView }))
);
const EditSheet = lazy(() =>
  import('./components/EditSheet').then((m) => ({ default: m.EditSheet }))
);
const ConfirmDialog = lazy(() =>
  import('./components/ConfirmDialog').then((m) => ({ default: m.ConfirmDialog }))
);

interface AndroidBridgeWindow extends Window {
  AndroidBridge?: {
    saveCsv?: (name: string, content: string) => boolean;
    startGoogleLogin?: () => boolean;
  };
  __sohojHisabCompleteApkLogin?: (idToken: string, accessToken: string) => void;
  __sohojHisabApkLoginError?: (reason: string) => void;
  __sohojHisabPendingApkAuth?: { idToken: string; accessToken: string } | null;
}

const CLOUD_ENABLED_KEY = 'sohoj_hisab_cloud_active';
type CloudSessionModule = typeof import('./services/cloudSession');

function hasSavedCloudSession(): boolean {
  try {
    return localStorage.getItem(CLOUD_ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

function setSavedCloudSession(enabled: boolean) {
  try {
    if (enabled) localStorage.setItem(CLOUD_ENABLED_KEY, '1');
    else localStorage.removeItem(CLOUD_ENABLED_KEY);
  } catch {
    // Ignore storage quota issues
  }
}

function loadLocalState(): LocalAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      let theme: ThemeId = 'ocean';
      if (isValidThemeId(parsed.theme)) theme = parsed.theme;
      else if (parsed.theme === 'dark') theme = 'midnight';

      const entries: LedgerEntry[] = Array.isArray(parsed.entries)
        ? parsed.entries
            .map((item: Record<string, unknown>) =>
              sanitizeEntry({
                id: item.id != null ? String(item.id) : undefined,
                type: item.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
                categoryId: String(item.categoryId || 'other'),
                categoryName: String(item.categoryName || 'অন্যান্য'),
                subcategory: String(item.subcategory || ''),
                emoji: String(item.emoji || '📝'),
                amount: Number(item.amount) || 0,
                note: String(item.note || ''),
                date: String(item.date || todayISO()),
                time: String(item.time || currentTimeBangla()),
                createdAtMs: Number(item.createdAtMs) || Date.now(),
              })
            )
            .filter((e: LedgerEntry | null): e is LedgerEntry => e !== null)
        : [];

      const customBazarItems = Array.isArray(parsed.customBazarItems)
        ? sanitizeCustomBazarItems(parsed.customBazarItems.map(String))
        : [];

      return { theme, customBazarItems, entries };
    }
  } catch {
    // Fall back to deterministic seed state
  }
  return createSeedState();
}

function saveLocalState(state: LocalAppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

function TabLoadingFallback() {
  return (
    <div
      className="glass-card rounded-[24px] p-8 text-center text-[15px] font-semibold"
      style={{ color: 'var(--text-secondary)' }}
    >
      লোড হচ্ছে…
    </div>
  );
}

export default function App() {
  const apkAuthParams =
    typeof window !== 'undefined' ? parseApkAuthParams(window.location.search) : null;

  if (apkAuthParams) {
    return (
      <Suspense fallback={<TabLoadingFallback />}>
        <ApkAuthBridge authState={apkAuthParams.state} />
      </Suspense>
    );
  }

  return <MainApp />;
}

function MainApp() {
  const [localState, setLocalState] = useState<LocalAppState>(() => loadLocalState());
  const [cloudEntries, setCloudEntries] = useState<LedgerEntry[] | null>(null);
  const [cloudTheme, setCloudTheme] = useState<ThemeId | null>(null);
  const [cloudCustomItems, setCloudCustomItems] = useState<string[] | null>(null);

  const [user, setUser] = useState<CloudUserSummary | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [cloudRequested, setCloudRequested] = useState<boolean>(() => hasSavedCloudSession());

  const [activeTab, setActiveTab] = useState<TabId>('add');
  const [editingEntry, setEditingEntry] = useState<LedgerEntry | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const [toast, setToast] = useState<{ visible: boolean; message: string; canUndo: boolean }>({
    visible: false,
    message: '',
    canUndo: false,
  });
  const lastDeletedRef = useRef<LedgerEntry | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cloudModRef = useRef<CloudSessionModule | null>(null);

  const isCloudActive = Boolean(user && authReady && profileReady);
  const activeTheme: ThemeId = isCloudActive && cloudTheme ? cloudTheme : localState.theme;
  const activeEntries: LedgerEntry[] =
    isCloudActive && cloudEntries !== null ? cloudEntries : localState.entries;
  const activeCustomBazarItems: string[] =
    isCloudActive && cloudCustomItems !== null ? cloudCustomItems : localState.customBazarItems;

  const showToast = useCallback((message: string, canUndo = false) => {
    setToast({ visible: true, message, canUndo });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3600);
  }, []);

  const loadCloudModule = useCallback(async (): Promise<CloudSessionModule> => {
    if (cloudModRef.current) return cloudModRef.current;
    const mod = await import('./services/cloudSession');
    cloudModRef.current = mod;
    return mod;
  }, []);

  // Configure lightweight graphics automatically for 4GB RAM / mobile / APK devices
  useEffect(() => {
    applyDevicePerfClass();
  }, []);

  // Apply active theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
  }, [activeTheme]);

  // Persist local state whenever localState updates
  useEffect(() => {
    saveLocalState(localState);
  }, [localState]);

  // Lazily attach Firebase Auth observer only when user has opted into cloud sync
  useEffect(() => {
    if (!cloudRequested) return;
    let active = true;
    let unsubscribe: (() => void) | null = null;

    void loadCloudModule()
      .then((mod) => {
        if (!active) return;
        unsubscribe = mod.subscribeAuthUser((firebaseUser) => {
          if (!active) return;
          setUser(firebaseUser);
          setAuthReady(true);
          if (!firebaseUser) {
            setProfileReady(false);
            setCloudEntries(null);
            setCloudTheme(null);
            setCloudCustomItems(null);
          }
        });
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [cloudRequested, loadCloudModule]);

  // Bootstrap UserProfile and attach bounded real-time Firestore listener when signed in
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    let active = true;
    let unsubscribeEntries: (() => void) | null = null;

    (async () => {
      try {
        const mod = await loadCloudModule();
        if (!active) return;
        const profile = await mod.ensureUserProfile(
          uid,
          localState.theme,
          localState.customBazarItems
        );
        if (!active) return;
        setCloudTheme(profile.theme);
        setCloudCustomItems(profile.customBazarItems);
        setProfileReady(true);

        unsubscribeEntries = mod.subscribeUserEntries(
          uid,
          (entries) => {
            if (active) setCloudEntries(entries);
          },
          () => {
            if (active) showToast('ক্লাউড ডেটা লোড করতে সমস্যা হয়েছে');
          }
        );
      } catch {
        if (active) {
          setProfileReady(false);
          showToast('ক্লাউড প্রোফাইল যুক্ত করতে সমস্যা হয়েছে');
        }
      }
    })();

    return () => {
      active = false;
      if (unsubscribeEntries) unsubscribeEntries();
    };
    // Intentionally keyed only on authReady and uid to avoid re-subscribing on local edits
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, uid]);

  // Receive Google OAuth tokens back from Android APK Chrome Custom Tab deep link
  useEffect(() => {
    const win = window as AndroidBridgeWindow;

    const completeLogin = async (idToken: string, accessToken: string) => {
      setAuthBusy(true);
      try {
        setCloudRequested(true);
        const mod = await loadCloudModule();
        const signedInUser = await mod.completeApkGoogleLogin(
          idToken || null,
          accessToken || null
        );
        if (signedInUser) {
          setSavedCloudSession(true);
          setUser(signedInUser);
          setAuthReady(true);
          showToast('গুগল ক্লাউড সিঙ্ক চালু হয়েছে');
        } else {
          showToast('গুগল সাইন-ইন যাচাই করা যায়নি');
        }
      } catch {
        showToast('গুগল সাইন-ইন সম্পন্ন হয়নি');
      } finally {
        setAuthBusy(false);
      }
    };

    win.__sohojHisabCompleteApkLogin = (idToken: string, accessToken: string) => {
      void completeLogin(idToken, accessToken);
    };

    win.__sohojHisabApkLoginError = (reason: string) => {
      setAuthBusy(false);
      if (reason === 'CANCELLED') {
        showToast('সাইন-ইন বাতিল করা হয়েছে');
      } else {
        showToast('সাইন-ইন সম্পন্ন হয়নি, আবার চেষ্টা করুন');
      }
    };

    if (win.__sohojHisabPendingApkAuth) {
      const pending = win.__sohojHisabPendingApkAuth;
      win.__sohojHisabPendingApkAuth = null;
      void completeLogin(pending.idToken, pending.accessToken);
    }

    return () => {
      delete win.__sohojHisabCompleteApkLogin;
      delete win.__sohojHisabApkLoginError;
    };
  }, [loadCloudModule, showToast]);

  const handleSignIn = async () => {
    const win = window as AndroidBridgeWindow;
    if (win.AndroidBridge?.startGoogleLogin) {
      setAuthBusy(true);
      const launched = win.AndroidBridge.startGoogleLogin();
      if (!launched) {
        setAuthBusy(false);
        showToast('ব্রাউজার খোলা যায়নি');
      }
      return;
    }

    setAuthBusy(true);
    try {
      setCloudRequested(true);
      const mod = await loadCloudModule();
      const signedInUser = await mod.signInWithGoogleCloud();
      if (signedInUser) {
        setSavedCloudSession(true);
        setUser(signedInUser);
        setAuthReady(true);
        showToast('গুগল ক্লাউড সিঙ্ক চালু হয়েছে');
      }
    } catch {
      showToast('সাইন-ইন সম্পন্ন হয়নি');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      const mod = await loadCloudModule();
      await mod.signOutFromCloud();
      setSavedCloudSession(false);
      setCloudRequested(false);
      setUser(null);
      setProfileReady(false);
      setCloudEntries(null);
      showToast('সাইন আউট হয়েছে (লোকাল মোড চালু)');
    } catch {
      showToast('সাইন আউট করতে সমস্যা হয়েছে');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleChangeTheme = (theme: ThemeId) => {
    setLocalState((prev) => ({ ...prev, theme }));
    if (isCloudActive && uid && cloudModRef.current) {
      setCloudTheme(theme);
      void cloudModRef.current.updateUserTheme(uid, theme).catch(() => {
        showToast('থিম ক্লাউডে সেভ করতে সমস্যা হয়েছে');
      });
    }
  };

  const handleAddCustomBazarItem = (item: string) => {
    const trimmed = item.trim();
    if (!trimmed) return;
    const nextItems = sanitizeCustomBazarItems([...activeCustomBazarItems, trimmed]);
    setLocalState((prev) => ({ ...prev, customBazarItems: nextItems }));
    if (isCloudActive && uid && cloudModRef.current) {
      setCloudCustomItems(nextItems);
      void cloudModRef.current.updateUserCustomBazarItems(uid, nextItems).catch(() => {
        showToast('নতুন আইটেম ক্লাউডে সেভ করতে সমস্যা হয়েছে');
      });
    }
  };

  const handleAddEntry = (payload: {
    type: EntryType;
    categoryId: string;
    categoryName: string;
    subcategory: string;
    emoji: string;
    amount: number;
    note: string;
  }) => {
    const entry = sanitizeEntry({
      id: createEntryId(),
      type: payload.type,
      categoryId: payload.categoryId,
      categoryName: payload.categoryName,
      subcategory: payload.subcategory,
      emoji: payload.emoji,
      amount: payload.amount,
      note: payload.note,
      date: todayISO(),
      time: currentTimeBangla(),
      createdAtMs: Date.now(),
    });
    if (!entry) {
      showToast('আগে টাকার পরিমাণ লিখুন');
      return;
    }

    if (isCloudActive && uid && cloudModRef.current) {
      void cloudModRef.current
        .createCloudEntry(uid, entry)
        .then(() => {
          showToast(`সেভ হয়েছে: ${entry.subcategory || entry.categoryName} (${formatTaka(entry.amount)})`);
        })
        .catch(() => {
          showToast('ক্লাউডে সেভ করতে সমস্যা হয়েছে');
        });
    } else {
      setLocalState((prev) => ({
        ...prev,
        entries: [entry, ...prev.entries],
      }));
      showToast(`সেভ হয়েছে: ${entry.subcategory || entry.categoryName} (${formatTaka(entry.amount)})`);
    }
  };

  const handleSaveEdit = (entry: LedgerEntry, newAmount: number, newNote: string) => {
    setEditingEntry(null);
    if (isCloudActive && uid && cloudModRef.current) {
      void cloudModRef.current
        .updateCloudEntry(uid, entry.id, newAmount, newNote)
        .then(() => showToast('হিসাব আপডেট হয়েছে'))
        .catch(() => showToast('আপডেট করতে সমস্যা হয়েছে'));
    } else {
      setLocalState((prev) => ({
        ...prev,
        entries: prev.entries.map((item) =>
          item.id === entry.id ? { ...item, amount: newAmount, note: newNote } : item
        ),
      }));
      showToast('হিসাব আপডেট হয়েছে');
    }
  };

  const handleDeleteEntry = (entry: LedgerEntry) => {
    lastDeletedRef.current = entry;
    if (isCloudActive && uid && cloudModRef.current) {
      void cloudModRef.current
        .deleteCloudEntry(uid, entry.id)
        .then(() => showToast('হিসাব মুছে ফেলা হয়েছে', true))
        .catch(() => showToast('মুছতে সমস্যা হয়েছে'));
    } else {
      setLocalState((prev) => ({
        ...prev,
        entries: prev.entries.filter((item) => item.id !== entry.id),
      }));
      showToast('হিসাব মুছে ফেলা হয়েছে', true);
    }
  };

  const handleUndoDelete = () => {
    const restored = lastDeletedRef.current;
    if (!restored) return;
    lastDeletedRef.current = null;
    setToast((prev) => ({ ...prev, visible: false }));

    if (isCloudActive && uid && cloudModRef.current) {
      void cloudModRef.current
        .createCloudEntry(uid, restored)
        .then(() => showToast('হিসাব ফেরত আনা হয়েছে'))
        .catch(() => showToast('ফেরত আনতে সমস্যা হয়েছে'));
    } else {
      setLocalState((prev) => ({
        ...prev,
        entries: [restored, ...prev.entries],
      }));
      showToast('হিসাব ফেরত আনা হয়েছে');
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvContent(activeEntries);
    const filename = 'sohoj_hisab_report.csv';
    const androidBridge = (
      window as Window & {
        AndroidBridge?: { saveCsv?: (name: string, content: string) => boolean };
      }
    ).AndroidBridge;

    if (androidBridge?.saveCsv) {
      const saved = androidBridge.saveCsv(filename, csv);
      showToast(saved ? 'এক্সেল ফাইল Downloads ফোল্ডারে সেভ হয়েছে' : 'এক্সেল ফাইল সেভ করতে সমস্যা হয়েছে');
      return;
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('এক্সেল ফাইল ডাউনলোড হয়েছে');
  };

  const handleConfirmClearAll = () => {
    setClearConfirmOpen(false);
    if (isCloudActive && uid && cloudModRef.current) {
      const ids = activeEntries.map((e) => e.id);
      void cloudModRef.current
        .clearAllCloudEntries(uid, ids)
        .then(() => showToast('সব হিসাব মুছে ফেলা হয়েছে'))
        .catch(() => showToast('সব হিসাব মুছতে সমস্যা হয়েছে'));
    } else {
      setLocalState((prev) => ({ ...prev, entries: [] }));
      showToast('সব হিসাব মুছে ফেলা হয়েছে');
    }
  };

  const handleMigrateLocalToCloud = async () => {
    if (!isCloudActive || !uid || !cloudModRef.current || localState.entries.length === 0) return;
    try {
      const count = await cloudModRef.current.migrateLocalEntriesToCloud(uid, localState.entries);
      if (count > 0) {
        setLocalState((prev) => ({ ...prev, entries: [] }));
        showToast('লোকাল হিসাব ক্লাউডে যুক্ত হয়েছে');
      }
    } catch {
      showToast('লোকাল হিসাব তুলতে সমস্যা হয়েছে');
    }
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="min-h-screen relative">
      <AmbientOrbs />

      <Toast
        visible={toast.visible}
        message={toast.message}
        canUndo={toast.canUndo}
        onUndo={handleUndoDelete}
      />

      <HeaderBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        user={user}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="relative z-10 max-w-6xl mx-auto px-4 md:px-6 pt-3 pb-28 md:pb-12">
        {activeTab === 'add' && (
          <AddEntryView
            entries={activeEntries}
            customBazarItems={activeCustomBazarItems}
            activeTheme={activeTheme}
            onChangeTheme={handleChangeTheme}
            onAddEntry={handleAddEntry}
            onAddCustomBazarItem={handleAddCustomBazarItem}
            onEditEntry={setEditingEntry}
            onDeleteEntry={handleDeleteEntry}
            onViewAllHistory={() => handleSelectTab('history')}
            onNotify={(msg) => showToast(msg)}
          />
        )}

        {activeTab === 'history' && (
          <Suspense fallback={<TabLoadingFallback />}>
            <HistoryView
              entries={activeEntries}
              activeTheme={activeTheme}
              onChangeTheme={handleChangeTheme}
              onEditEntry={setEditingEntry}
              onDeleteEntry={handleDeleteEntry}
              onGoToAdd={() => handleSelectTab('add')}
            />
          </Suspense>
        )}

        {activeTab === 'summary' && (
          <Suspense fallback={<TabLoadingFallback />}>
            <SummaryView
              entries={activeEntries}
              activeTheme={activeTheme}
              isSignedIn={isCloudActive}
              localBackupCount={localState.entries.length}
              onChangeTheme={handleChangeTheme}
              onExportCsv={handleExportCsv}
              onRequestClearAll={() => setClearConfirmOpen(true)}
              onMigrateLocalToCloud={handleMigrateLocalToCloud}
            />
          </Suspense>
        )}
      </main>

      {editingEntry && (
        <Suspense fallback={null}>
          <EditSheet
            entry={editingEntry}
            onClose={() => setEditingEntry(null)}
            onSave={handleSaveEdit}
            onInvalid={(msg) => showToast(msg)}
          />
        </Suspense>
      )}

      {clearConfirmOpen && (
        <Suspense fallback={null}>
          <ConfirmDialog
            open={clearConfirmOpen}
            title="সব হিসাব মুছে ফেলবেন?"
            description="এই কাজটি করলে তালিকার সব হিসাব মুছে যাবে। প্রয়োজনে আগে এক্সেল (CSV) ব্যাকআপ ডাউনলোড করে রাখুন।"
            confirmLabel="হ্যাঁ, সব মুছুন"
            onCancel={() => setClearConfirmOpen(false)}
            onConfirm={handleConfirmClearAll}
          />
        </Suspense>
      )}

      <OfflineIndicator />
    </div>
  );
}
