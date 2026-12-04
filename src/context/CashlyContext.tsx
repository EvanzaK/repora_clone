import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  AIMessage,
  AssetItem,
  BudgetItem,
  Category,
  DebtItem,
  DraftTransaction,
  Goal,
  RecurringRule,
  ReportRangeOption,
  TextSizeOption,
  Transaction,
  UserProfile,
  Wallet,
} from '../types'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { createSeedData } from '../lib/seedData'
import { parseMessageLocally } from '../lib/localAiParser'
import {
  formatRupiah,
  getCurrentPeriodYM,
  getPeriodProgress,
  getTodayISO,
  isDateInPeriod,
} from '../lib/format'
import { generateId } from '../lib/id'

const STORAGE_KEY = 'cashly_local_state_v1'
const AUTH_KEY = 'cashly_local_auth_v1'
const REPORT_RANGE_KEY = 'cashly_report_range_v1'

function loadReportRange(): ReportRangeOption {
  try {
    const saved = localStorage.getItem(REPORT_RANGE_KEY)
    if (saved === 'mingguan' || saved === 'bulanan' || saved === 'tahunan') {
      return saved
    }
  } catch {
    // ignore storage read errors
  }
  return 'bulanan'
}

interface StoredState {
  profile: UserProfile
  wallets: Wallet[]
  categories: Category[]
  budgets: BudgetItem[]
  goals: Goal[]
  assets: AssetItem[]
  debts: DebtItem[]
  recurringRules: RecurringRule[]
  transactions: Transaction[]
  aiMessages: AIMessage[]
  aiDailyCount: { date: string; count: number }
}

interface CashlyContextValue {
  mode: 'supabase' | 'local'
  loading: boolean
  isAuthenticated: boolean
  privacyMode: boolean
  togglePrivacyMode: () => void
  reportRange: ReportRangeOption
  setReportRange: (range: ReportRangeOption) => void
  profile: UserProfile
  wallets: Wallet[]
  walletBalances: Record<string, number>
  categories: Category[]
  budgets: BudgetItem[]
  goals: Goal[]
  assets: AssetItem[]
  debts: DebtItem[]
  recurringRules: RecurringRule[]
  transactions: Transaction[]
  aiMessages: AIMessage[]
  aiSending: boolean
  aiDailyUsed: number
  aiDailyLimit: number

  // Auth & Profile
  passwordRecovery: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, nama: string) => Promise<{ error?: string }>
  resetPassword: (email: string) => Promise<{ error?: string }>
  updatePassword: (newPassword: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>
  setTextSize: (size: TextSizeOption) => Promise<void>

  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id' | 'created_at'>) => Promise<void>
  updateTransaction: (id: string, patch: Partial<Transaction>) => Promise<void>
  deleteTransaction: (id: string) => Promise<void>

  // Wallets
  addWallet: (wallet: Omit<Wallet, 'id'>) => Promise<void>
  updateWallet: (id: string, patch: Partial<Wallet>) => Promise<void>
  deleteWallet: (id: string) => Promise<void>

  // Budgets & Categories
  upsertBudget: (categoryId: string, batas: number, periode?: string) => Promise<void>
  addCategory: (cat: Omit<Category, 'id'>) => Promise<void>
  deleteCategory: (id: string) => Promise<void>

  // Goals, Assets, Debts, Recurring
  addGoal: (goal: Omit<Goal, 'id'>) => Promise<void>
  updateGoal: (id: string, patch: Partial<Goal>) => Promise<void>
  deleteGoal: (id: string) => Promise<void>

  addAsset: (asset: Omit<AssetItem, 'id'>) => Promise<void>
  updateAsset: (id: string, patch: Partial<AssetItem>) => Promise<void>
  deleteAsset: (id: string) => Promise<void>

  addDebt: (debt: Omit<DebtItem, 'id'>) => Promise<void>
  payDebt: (id: string, amount: number, walletId: string) => Promise<void>
  deleteDebt: (id: string) => Promise<void>

  addRecurring: (rule: Omit<RecurringRule, 'id'>) => Promise<void>
  toggleRecurring: (id: string) => Promise<void>
  runRecurringNow: (id: string) => Promise<void>
  deleteRecurring: (id: string) => Promise<void>

  // AI Assistant
  sendAIMessage: (text: string) => Promise<void>
  confirmAIDrafts: (messageId: string, drafts: DraftTransaction[]) => Promise<void>
  cancelAIDraft: (messageId: string) => void
  clearAIChat: () => void

  // Utilities
  exportTransactionsCSV: () => void
  resetLocalData: () => void
  clearToEmptyLocal: () => void
}

const CashlyContext = createContext<CashlyContextValue | null>(null)

function createWelcomeMessages(): AIMessage[] {
  return [
    {
      id: 'welcome-ai',
      role: 'assistant',
      isi: 'Halo, saya **Cashly AI**.\nKetik aktivitas keuanganmu seperti chat biasa, misalnya:\n- *"kopi 18rb pakai gopay"*\n- *"beli bensin 20rb bca, parkir 2rb tunai"*\n- *"gajian 5jt masuk bca"*\n- *"pengeluaran makan bulan ini berapa?"*\n\nSetiap catatan akan selalu meminta **konfirmasi** darimu sebelum disimpan.',
      status: 'info',
      provider: isSupabaseConfigured ? 'cloudflare' : 'lokal',
      created_at: new Date().toISOString(),
    },
  ]
}

function createEmptyCloudState(): StoredState {
  return {
    profile: {
      id: '',
      email: '',
      nama: 'Pengguna',
      awal_periode: 1,
      dompet_default_id: null,
      persen_kebutuhan: 50,
      persen_keinginan: 30,
      persen_tabungan: 20,
      ukuran_teks: 'normal',
      onboarding_selesai: true,
    },
    wallets: [],
    categories: [],
    budgets: [],
    goals: [],
    assets: [],
    debts: [],
    recurringRules: [],
    transactions: [],
    aiMessages: createWelcomeMessages(),
    aiDailyCount: { date: getTodayISO(), count: 0 },
  }
}

function createInitialState(email = 'kepin@cashly.app', nama = 'Kepin'): StoredState {
  const seed = createSeedData(email, nama)
  return {
    ...seed,
    aiMessages: createWelcomeMessages(),
    aiDailyCount: { date: getTodayISO(), count: 0 },
  }
}

function loadLocalState(): StoredState {
  if (isSupabaseConfigured) {
    return createEmptyCloudState()
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as StoredState
    }
  } catch {
    // ignore parse errors
  }
  return createInitialState()
}

export const CashlyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const mode: 'supabase' | 'local' = isSupabaseConfigured ? 'supabase' : 'local'
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [privacyMode, setPrivacyMode] = useState(false)
  const [reportRange, setReportRangeState] = useState<ReportRangeOption>(() => loadReportRange())
  const [state, setState] = useState<StoredState>(() => loadLocalState())
  const [aiSending, setAiSending] = useState(false)
  const aiDailyLimit = 50

  // Sync text size class to <html>
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('text-scale-kecil', 'text-scale-normal', 'text-scale-besar')
    root.classList.add(`text-scale-${state.profile.ukuran_teks || 'normal'}`)
  }, [state.profile.ukuran_teks])

  // Persist local state in local mode
  useEffect(() => {
    if (mode === 'local') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch {
        // ignore quota errors
      }
    }
  }, [state, mode])

  // Bootstrap auth & data
  useEffect(() => {
    let mounted = true
    let unsubscribe: (() => void) | undefined

    async function init() {
      if (mode === 'local') {
        const savedAuth = localStorage.getItem(AUTH_KEY)
        if (mounted) {
          setIsAuthenticated(savedAuth === '1')
          setLoading(false)
        }
        return
      }

      if (!supabase) return
      const { data } = await supabase.auth.getSession()
      if (mounted) {
        if (data.session?.user) {
          setIsAuthenticated(true)
          await fetchSupabaseData(data.session.user.id, data.session.user.email || '')
        } else {
          setIsAuthenticated(false)
        }
        setLoading(false)
      }

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecovery(true)
        }
        if (session?.user) {
          setIsAuthenticated(true)
          await fetchSupabaseData(session.user.id, session.user.email || '')
        } else {
          setIsAuthenticated(false)
          setPasswordRecovery(false)
          setState(createEmptyCloudState())
        }
      })

      unsubscribe = () => subscription.unsubscribe()
    }

    init()
    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [mode])

  async function getSupabaseUserId(): Promise<string> {
    if (!supabase) return state.profile.id
    const { data } = await supabase.auth.getSession()
    return data.session?.user?.id || state.profile.id
  }

  async function fetchSupabaseData(userId: string, email: string) {
    if (!supabase) return
    const todayISO = getTodayISO()
    const [prof, wal, cat, tx, bud, gl, ast, dbt, rec, usage] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('wallets').select('*').order('created_at', { ascending: true }),
      supabase.from('categories').select('*').order('created_at', { ascending: true }),
      supabase.from('transactions').select('*').order('tanggal', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('budgets').select('*'),
      supabase.from('goals').select('*').order('created_at', { ascending: true }),
      supabase.from('assets').select('*').order('created_at', { ascending: true }),
      supabase.from('debts').select('*').order('created_at', { ascending: true }),
      supabase.from('recurring_rules').select('*').order('created_at', { ascending: true }),
      supabase
        .from('ai_usage')
        .select('jumlah_pesan')
        .eq('user_id', userId)
        .eq('tanggal', todayISO)
        .maybeSingle(),
    ])

    let profileData = prof.data
    if (!profileData) {
      const fallbackName = email.split('@')[0] || 'Pengguna'
      const { data: createdProf } = await supabase
        .from('profiles')
        .upsert({ id: userId, nama: fallbackName })
        .select()
        .maybeSingle()
      profileData = createdProf
    }

    setState((prev) => ({
      ...prev,
      profile: profileData
        ? {
            id: profileData.id,
            email,
            nama: profileData.nama,
            awal_periode: profileData.awal_periode,
            dompet_default_id: profileData.dompet_default_id,
            persen_kebutuhan: profileData.persen_kebutuhan,
            persen_keinginan: profileData.persen_keinginan,
            persen_tabungan: profileData.persen_tabungan,
            ukuran_teks: profileData.ukuran_teks || 'normal',
            onboarding_selesai: profileData.onboarding_selesai,
          }
        : {
            ...prev.profile,
            id: userId,
            email,
            onboarding_selesai: true,
          },
      wallets: ((wal.data as Wallet[]) || []).map((w) => ({
        ...w,
        saldo_awal: Number(w.saldo_awal) || 0,
      })),
      categories: (cat.data as Category[]) || [],
      transactions: ((tx.data as Transaction[]) || []).map((t) => ({
        ...t,
        nominal: Number(t.nominal) || 0,
      })),
      budgets: ((bud.data as BudgetItem[]) || []).map((b) => ({
        ...b,
        batas: Number(b.batas) || 0,
      })),
      goals: ((gl.data as Goal[]) || []).map((g) => ({
        ...g,
        target: Number(g.target) || 0,
        terkumpul: Number(g.terkumpul) || 0,
      })),
      assets: ((ast.data as AssetItem[]) || []).map((a) => ({
        ...a,
        nilai_modal: Number(a.nilai_modal) || 0,
        nilai_kini: Number(a.nilai_kini) || 0,
      })),
      debts: ((dbt.data as DebtItem[]) || []).map((d) => ({
        ...d,
        total: Number(d.total) || 0,
        sisa: Number(d.sisa) || 0,
      })),
      recurringRules: ((rec.data as RecurringRule[]) || []).map((r) => ({
        ...r,
        nominal: Number(r.nominal) || 0,
      })),
      aiDailyCount: { date: todayISO, count: usage.data?.jumlah_pesan ?? 0 },
    }))
  }

  // Real-time wallet balance calculation
  const walletBalances = useMemo(() => {
    const map: Record<string, number> = {}
    for (const w of state.wallets) {
      map[w.id] = Number(w.saldo_awal) || 0
    }
    for (const tx of state.transactions) {
      if (tx.tipe === 'masuk') {
        if (map[tx.wallet_id] !== undefined) map[tx.wallet_id] += tx.nominal
      } else if (tx.tipe === 'keluar') {
        if (map[tx.wallet_id] !== undefined) map[tx.wallet_id] -= tx.nominal
      } else if (tx.tipe === 'transfer') {
        if (map[tx.wallet_id] !== undefined) map[tx.wallet_id] -= tx.nominal
        if (tx.wallet_tujuan_id && map[tx.wallet_tujuan_id] !== undefined) {
          map[tx.wallet_tujuan_id] += tx.nominal
        }
      }
    }
    return map
  }, [state.wallets, state.transactions])

  const aiDailyUsed =
    state.aiDailyCount.date === getTodayISO() ? state.aiDailyCount.count : 0

  // ---- AUTH ----
  const signIn = async (email: string, password: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error: error.message }
      return {}
    }
    localStorage.setItem(AUTH_KEY, '1')
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, email: email || prev.profile.email },
    }))
    setIsAuthenticated(true)
    return {}
  }

  const signUp = async (email: string, password: string, nama: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { nama },
        },
      })
      if (error) return { error: error.message }
      return {}
    }
    const fresh = createInitialState(email, nama || 'Pengguna')
    fresh.profile.onboarding_selesai = true
    setState(fresh)
    localStorage.setItem(AUTH_KEY, '1')
    setIsAuthenticated(true)
    return {}
  }

  const resetPassword = async (email: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })
      if (error) return { error: error.message }
      return {}
    }
    return { error: 'Fitur reset password hanya tersedia saat terhubung ke Supabase.' }
  }

  const updatePassword = async (newPassword: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) return { error: error.message }
      setPasswordRecovery(false)
      return {}
    }
    setPasswordRecovery(false)
    return {}
  }

  const signOut = async () => {
    if (mode === 'supabase' && supabase) {
      await supabase.auth.signOut()
      setState(createEmptyCloudState())
    } else {
      localStorage.removeItem(AUTH_KEY)
    }
    setPasswordRecovery(false)
    setIsAuthenticated(false)
  }

  const updateProfile = async (patch: Partial<UserProfile>) => {
    const normalizedPatch: Partial<UserProfile> = {
      ...patch,
      ...(patch.dompet_default_id !== undefined
        ? { dompet_default_id: patch.dompet_default_id || null }
        : {}),
    }
    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const dbPatch: Record<string, unknown> = { ...normalizedPatch }
      delete dbPatch.email
      delete dbPatch.id
      const { error } = await supabase.from('profiles').update(dbPatch).eq('id', uid)
      if (error) {
        console.error('Gagal memperbarui profil:', error)
        throw new Error(error.message)
      }
    }
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...normalizedPatch } }))
  }

  const setTextSize = (size: TextSizeOption) => {
    return updateProfile({ ukuran_teks: size })
  }

  // ---- TRANSACTIONS ----
  const addTransaction = async (tx: Omit<Transaction, 'id' | 'created_at'>) => {
    const now = new Date().toISOString()
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(tx.tanggal || '') ? tx.tanggal : getTodayISO()
    const cleanPayload = {
      tanggal: validDate,
      tipe: tx.tipe,
      nominal: Math.round(Number(tx.nominal) || 0),
      wallet_id: tx.wallet_id,
      wallet_tujuan_id: tx.tipe === 'transfer' && tx.wallet_tujuan_id ? tx.wallet_tujuan_id : null,
      category_id: tx.tipe !== 'transfer' && tx.category_id ? tx.category_id : null,
      judul: (tx.judul || 'Transaksi').trim(),
      catatan: (tx.catatan || '').trim(),
      sumber: tx.sumber || 'manual',
      goal_id: tx.goal_id ? tx.goal_id : null,
    }

    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const { data, error } = await supabase
        .from('transactions')
        .insert({ ...cleanPayload, user_id: uid })
        .select()
        .single()

      if (error) {
        console.error('Gagal menyimpan transaksi ke Supabase:', error)
        throw new Error(error.message)
      }

      if (data) {
        const savedTx: Transaction = {
          ...(data as Transaction),
          nominal: Number((data as Transaction).nominal) || 0,
        }
        setState((prev) => ({
          ...prev,
          transactions: [savedTx, ...prev.transactions],
        }))
        if (cleanPayload.goal_id) {
          const targetGoal = state.goals.find((g) => g.id === cleanPayload.goal_id)
          if (targetGoal) {
            const nextVal = targetGoal.terkumpul + cleanPayload.nominal
            await supabase.from('goals').update({ terkumpul: nextVal }).eq('id', targetGoal.id)
            setState((prev) => ({
              ...prev,
              goals: prev.goals.map((g) =>
                g.id === targetGoal.id ? { ...g, terkumpul: nextVal } : g
              ),
            }))
          }
        }
      }
    } else {
      const created: Transaction = { ...cleanPayload, id: generateId(), created_at: now }
      setState((prev) => ({
        ...prev,
        transactions: [created, ...prev.transactions],
        goals: cleanPayload.goal_id
          ? prev.goals.map((g) =>
              g.id === cleanPayload.goal_id ? { ...g, terkumpul: g.terkumpul + cleanPayload.nominal } : g
            )
          : prev.goals,
      }))
    }
  }

  const updateTransaction = async (id: string, patch: Partial<Transaction>) => {
    if (mode === 'supabase' && supabase) {
      await supabase.from('transactions').update(patch).eq('id', id)
    }
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }))
  }

  const deleteTransaction = async (id: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) {
        console.error('Gagal menghapus transaksi:', error)
        throw new Error(error.message)
      }
    }
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }))
  }

  // ---- WALLETS ----
  const addWallet = async (wallet: Omit<Wallet, 'id'>) => {
    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const { data, error } = await supabase
        .from('wallets')
        .insert({ ...wallet, parent_id: wallet.parent_id || null, user_id: uid })
        .select()
        .single()
      if (error) {
        console.error('Gagal menambah dompet:', error)
        throw new Error(error.message)
      }
      if (data) {
        const w = { ...(data as Wallet), saldo_awal: Number((data as Wallet).saldo_awal) || 0 }
        setState((prev) => ({ ...prev, wallets: [...prev.wallets, w] }))
      }
      return
    }
    setState((prev) => ({
      ...prev,
      wallets: [...prev.wallets, { ...wallet, id: generateId() }],
    }))
  }

  const updateWallet = async (id: string, patch: Partial<Wallet>) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('wallets').update(patch).eq('id', id)
      if (error) {
        console.error('Gagal mengubah dompet:', error)
        throw new Error(error.message)
      }
    }
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }))
  }

  const deleteWallet = async (id: string) => {
    const usedCount = state.transactions.filter(
      (t) => t.wallet_id === id || t.wallet_tujuan_id === id
    ).length
    if (usedCount > 0) {
      throw new Error(
        `Dompet masih dipakai oleh ${usedCount} transaksi. Hapus transaksinya dulu sebelum menghapus dompet.`
      )
    }
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('wallets').delete().eq('id', id)
      if (error) {
        if (error.code === '23503') {
          throw new Error(
            'Dompet tidak bisa dihapus karena masih terhubung dengan transaksi atau aturan automasi.'
          )
        }
        throw new Error(error.message)
      }
    }
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.filter((w) => w.id !== id),
      profile:
        prev.profile.dompet_default_id === id
          ? { ...prev.profile, dompet_default_id: null }
          : prev.profile,
    }))
  }

  // ---- BUDGETS & CATEGORIES ----
  const upsertBudget = async (categoryId: string, batas: number, periode = getCurrentPeriodYM()) => {
    const existing = state.budgets.find((b) => b.category_id === categoryId && b.periode === periode)
    if (mode === 'supabase' && supabase) {
      if (existing) {
        const { error } = await supabase.from('budgets').update({ batas }).eq('id', existing.id)
        if (error) throw new Error(error.message)
      } else {
        const uid = await getSupabaseUserId()
        const { data, error } = await supabase
          .from('budgets')
          .insert({ user_id: uid, periode, category_id: categoryId, batas })
          .select()
          .single()
        if (error) throw new Error(error.message)
        if (data) {
          const item = { ...(data as BudgetItem), batas: Number((data as BudgetItem).batas) || 0 }
          setState((prev) => ({ ...prev, budgets: [...prev.budgets, item] }))
          return
        }
      }
    }
    setState((prev) => ({
      ...prev,
      budgets: existing
        ? prev.budgets.map((b) => (b.id === existing.id ? { ...b, batas } : b))
        : [...prev.budgets, { id: generateId(), periode, category_id: categoryId, batas }],
    }))
  }

  const addCategory = async (cat: Omit<Category, 'id'>) => {
    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const { data, error } = await supabase
        .from('categories')
        .insert({ ...cat, user_id: uid })
        .select()
        .single()
      if (error) throw new Error(error.message)
      if (data) setState((prev) => ({ ...prev, categories: [...prev.categories, data as Category] }))
      return
    }
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...cat, id: generateId() }],
    }))
  }

  const deleteCategory = async (id: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
      budgets: prev.budgets.filter((b) => b.category_id !== id),
    }))
  }

  // ---- GOALS, ASSETS, DEBTS, RECURRING ----
  const addGoal = async (goal: Omit<Goal, 'id'>) => {
    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const { data, error } = await supabase
        .from('goals')
        .insert({ ...goal, tanggal_target: goal.tanggal_target || null, user_id: uid })
        .select()
        .single()
      if (error) throw new Error(error.message)
      if (data) {
        const g = {
          ...(data as Goal),
          target: Number((data as Goal).target) || 0,
          terkumpul: Number((data as Goal).terkumpul) || 0,
        }
        setState((prev) => ({ ...prev, goals: [...prev.goals, g] }))
      }
      return
    }
    setState((prev) => ({ ...prev, goals: [...prev.goals, { ...goal, id: generateId() }] }))
  }

  const updateGoal = async (id: string, patch: Partial<Goal>) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('goals').update(patch).eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }))
  }

  const deleteGoal = async (id: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('goals').delete().eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }))
  }

  const addAsset = async (asset: Omit<AssetItem, 'id'>) => {
    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const { data, error } = await supabase
        .from('assets')
        .insert({ ...asset, goal_id: asset.goal_id || null, user_id: uid })
        .select()
        .single()
      if (error) throw new Error(error.message)
      if (data) {
        const a = {
          ...(data as AssetItem),
          nilai_modal: Number((data as AssetItem).nilai_modal) || 0,
          nilai_kini: Number((data as AssetItem).nilai_kini) || 0,
        }
        setState((prev) => ({ ...prev, assets: [...prev.assets, a] }))
      }
      return
    }
    setState((prev) => ({ ...prev, assets: [...prev.assets, { ...asset, id: generateId() }] }))
  }

  const updateAsset = async (id: string, patch: Partial<AssetItem>) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('assets').update(patch).eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }))
  }

  const deleteAsset = async (id: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('assets').delete().eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== id) }))
  }

  const addDebt = async (debt: Omit<DebtItem, 'id'>) => {
    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const { data, error } = await supabase
        .from('debts')
        .insert({ ...debt, jatuh_tempo: debt.jatuh_tempo || null, user_id: uid })
        .select()
        .single()
      if (error) throw new Error(error.message)
      if (data) {
        const d = {
          ...(data as DebtItem),
          total: Number((data as DebtItem).total) || 0,
          sisa: Number((data as DebtItem).sisa) || 0,
        }
        setState((prev) => ({ ...prev, debts: [...prev.debts, d] }))
      }
      return
    }
    setState((prev) => ({ ...prev, debts: [...prev.debts, { ...debt, id: generateId() }] }))
  }

  const payDebt = async (id: string, amount: number, walletId: string) => {
    const target = state.debts.find((d) => d.id === id)
    if (!target || amount <= 0) return
    if (!walletId) {
      throw new Error('Tambahkan minimal 1 dompet dulu sebelum mencatat pembayaran.')
    }
    const nextSisa = Math.max(0, target.sisa - amount)
    const lunas = nextSisa === 0

    await addTransaction({
      tanggal: getTodayISO(),
      tipe: target.arah === 'utang' ? 'keluar' : 'masuk',
      nominal: amount,
      wallet_id: walletId,
      category_id: null,
      judul:
        target.arah === 'utang' ? `Bayar Utang: ${target.pihak}` : `Terima Piutang: ${target.pihak}`,
      catatan: target.catatan || 'Pembayaran tercatat otomatis dari menu Utang',
      sumber: 'manual',
    })

    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('debts').update({ sisa: nextSisa, lunas }).eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => (d.id === id ? { ...d, sisa: nextSisa, lunas } : d)),
    }))
  }

  const deleteDebt = async (id: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('debts').delete().eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({ ...prev, debts: prev.debts.filter((d) => d.id !== id) }))
  }

  const addRecurring = async (rule: Omit<RecurringRule, 'id'>) => {
    if (mode === 'supabase' && supabase) {
      const uid = await getSupabaseUserId()
      const { data, error } = await supabase
        .from('recurring_rules')
        .insert({
          ...rule,
          wallet_tujuan_id: rule.wallet_tujuan_id || null,
          category_id: rule.category_id || null,
          user_id: uid,
        })
        .select()
        .single()
      if (error) throw new Error(error.message)
      if (data) {
        const r = { ...(data as RecurringRule), nominal: Number((data as RecurringRule).nominal) || 0 }
        setState((prev) => ({
          ...prev,
          recurringRules: [...prev.recurringRules, r],
        }))
      }
      return
    }
    setState((prev) => ({
      ...prev,
      recurringRules: [...prev.recurringRules, { ...rule, id: generateId() }],
    }))
  }

  const toggleRecurring = async (id: string) => {
    const target = state.recurringRules.find((r) => r.id === id)
    if (!target) return
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase
        .from('recurring_rules')
        .update({ aktif: !target.aktif })
        .eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({
      ...prev,
      recurringRules: prev.recurringRules.map((r) =>
        r.id === id ? { ...r, aktif: !r.aktif } : r
      ),
    }))
  }

  const runRecurringNow = async (id: string) => {
    const rule = state.recurringRules.find((r) => r.id === id)
    if (!rule) return
    await addTransaction({
      tanggal: getTodayISO(),
      tipe: rule.tipe,
      nominal: rule.nominal,
      wallet_id: rule.wallet_id,
      wallet_tujuan_id: rule.wallet_tujuan_id,
      category_id: rule.category_id,
      judul: rule.nama,
      catatan: `Automasi (${rule.frekuensi})`,
      sumber: 'automasi',
    })
  }

  const deleteRecurring = async (id: string) => {
    if (mode === 'supabase' && supabase) {
      const { error } = await supabase.from('recurring_rules').delete().eq('id', id)
      if (error) throw new Error(error.message)
    }
    setState((prev) => ({
      ...prev,
      recurringRules: prev.recurringRules.filter((r) => r.id !== id),
    }))
  }

  // ---- AI ASSISTANT ----
  const sendAIMessage = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMsg: AIMessage = {
      id: generateId(),
      role: 'user',
      isi: trimmed,
      status: 'info',
      created_at: new Date().toISOString(),
    }

    setState((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, userMsg] }))

    if (aiDailyUsed >= aiDailyLimit) {
      const limitMsg: AIMessage = {
        id: generateId(),
        role: 'assistant',
        isi: `Batas **${aiDailyLimit} pesan AI** hari ini sudah tercapai. Kamu tetap bisa mencatat tanpa batas lewat tombol **Catat Manual** di bawah ini ya!`,
        status: 'info',
        fallbackText: trimmed,
        created_at: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, limitMsg] }))
      return
    }

    setAiSending(true)
    try {
      const defaultWallet =
        state.wallets.find((w) => w.id === state.profile.dompet_default_id) || state.wallets[0]

      if (mode === 'supabase' && supabase) {
        const period = getPeriodProgress(state.profile.awal_periode)
        const monthTx = state.transactions.filter((t) =>
          isDateInPeriod(t.tanggal, period.startISO, period.endISO)
        )
        const totalIn = monthTx.filter((t) => t.tipe === 'masuk').reduce((s, t) => s + t.nominal, 0)
        const totalOut = monthTx.filter((t) => t.tipe === 'keluar').reduce((s, t) => s + t.nominal, 0)

        const { data: sessionData } = await supabase.auth.getSession()
        const accessToken = sessionData.session?.access_token
        if (!accessToken) {
          throw new Error('Sesi login belum aktif. Silakan keluar lalu masuk kembali.')
        }

        const { data, error } = await supabase.functions.invoke('ai-assistant', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: {
            message: trimmed,
            wallets: state.wallets.map((w) => w.nama),
            categories: state.categories.map((c) => `${c.nama} (${c.tipe})`),
            defaultWallet: defaultWallet?.nama || 'Tunai',
            summaryContext: `Total masuk bulan ini: Rp${totalIn}, Total keluar bulan ini: Rp${totalOut}`,
          },
        })

        if (error || !data) {
          let detail = error?.message || 'AI tidak merespons'
          try {
            const ctxRes = (error as any)?.context
            if (ctxRes && typeof ctxRes.json === 'function') {
              const errBody = await ctxRes.json()
              if (errBody?.message || errBody?.error) {
                detail = `${errBody.message || errBody.error}`
              }
            }
          } catch {
            // ignore body parse failure
          }
          throw new Error(detail)
        }

        const mappedDrafts: DraftTransaction[] = (data.drafts || []).map((d: any) => {
          const matchedWallet =
            state.wallets.find((w) => w.nama.toLowerCase() === String(d.dompet_nama || '').toLowerCase()) ||
            defaultWallet
          const matchedTarget = d.dompet_tujuan_nama
            ? state.wallets.find(
                (w) => w.nama.toLowerCase() === String(d.dompet_tujuan_nama).toLowerCase()
              )
            : null
          const matchedCat = state.categories.find(
            (c) => c.nama.toLowerCase() === String(d.kategori_nama || '').toLowerCase()
          )
          return {
            id: generateId(),
            tipe: d.tipe || 'keluar',
            nominal: Math.max(0, Math.round(Number(d.nominal) || 0)),
            judul: d.judul || d.kategori_nama || 'Transaksi',
            kategori_nama: matchedCat?.nama || d.kategori_nama || 'Lainnya',
            category_id: matchedCat?.id || null,
            dompet_nama: matchedWallet?.nama || d.dompet_nama || 'Tunai',
            wallet_id: matchedWallet?.id,
            dompet_tujuan_nama: matchedTarget?.nama || d.dompet_tujuan_nama || null,
            wallet_tujuan_id: matchedTarget?.id || null,
            tanggal: d.tanggal || getTodayISO(),
            catatan: d.catatan || '',
            perlu_cek_dompet: Boolean(d.perlu_cek_dompet),
            perlu_cek_kategori: Boolean(d.perlu_cek_kategori),
          }
        })

        const replyMsg: AIMessage = {
          id: generateId(),
          role: 'assistant',
          isi: data.reply,
          drafts: mappedDrafts.length > 0 ? mappedDrafts : undefined,
          status: mappedDrafts.length > 0 ? 'draf' : 'info',
          provider: data.provider || 'groq',
          created_at: new Date().toISOString(),
        }
        setState((prev) => ({
          ...prev,
          aiMessages: [...prev.aiMessages, replyMsg],
          aiDailyCount: {
            date: getTodayISO(),
            count: typeof data.quotaUsed === 'number' ? data.quotaUsed : aiDailyUsed + 1,
          },
        }))
        return
      }

      // Local preview mode: tiny delay for natural chat feel
      await new Promise((r) => setTimeout(r, 380))
      const parsed = parseMessageLocally(
        trimmed,
        state.wallets,
        state.categories,
        state.transactions,
        state.profile.dompet_default_id
      )

      const replyMsg: AIMessage = {
        id: generateId(),
        role: 'assistant',
        isi: parsed.reply,
        drafts: parsed.drafts.length > 0 ? parsed.drafts : undefined,
        status: parsed.drafts.length > 0 ? 'draf' : 'info',
        provider: 'lokal',
        created_at: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        aiMessages: [...prev.aiMessages, replyMsg],
        aiDailyCount: { date: getTodayISO(), count: aiDailyUsed + 1 },
      }))
    } catch (err) {
      const reason = err instanceof Error && err.message ? err.message : 'Layanan AI sedang sibuk.'
      console.error('Cashly AI error:', err)
      const errMsg: AIMessage = {
        id: generateId(),
        role: 'assistant',
        isi: `Gagal memproses pesan (${reason}). Kamu bisa langsung simpan pakai tombol **Catat Manual** di bawah, karena catatanmu sudah saya isikan otomatis.`,
        status: 'info',
        fallbackText: trimmed,
        created_at: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, errMsg] }))
    } finally {
      setAiSending(false)
    }
  }

  const confirmAIDrafts = async (messageId: string, drafts: DraftTransaction[]) => {
    let availableWallets = state.wallets

    // Jika user belum punya dompet sama sekali, otomatis buatkan dompet "Tunai" agar transaksi bisa tersimpan
    if (availableWallets.length === 0) {
      if (mode === 'supabase' && supabase) {
        const uid = await getSupabaseUserId()
        const { data: createdWallet, error: wErr } = await supabase
          .from('wallets')
          .insert({
            user_id: uid,
            nama: 'Tunai',
            tipe: 'tunai',
            saldo_awal: 0,
            ikon: '💵',
            warna: '#157A52',
          })
          .select()
          .single()
        if (wErr || !createdWallet) {
          throw new Error('Dompet belum tersedia. Tambahkan 1 dompet dulu di menu Dompet.')
        }
        availableWallets = [createdWallet as Wallet]
        setState((prev) => ({ ...prev, wallets: [createdWallet as Wallet, ...prev.wallets] }))
      } else {
        const w: Wallet = {
          id: generateId(),
          nama: 'Tunai',
          tipe: 'tunai',
          saldo_awal: 0,
          ikon: '💵',
          warna: '#157A52',
        }
        availableWallets = [w]
        setState((prev) => ({ ...prev, wallets: [w] }))
      }
    }

    const defaultWallet =
      availableWallets.find((w) => w.id === state.profile.dompet_default_id) || availableWallets[0]

    let savedCount = 0
    let totalSaved = 0

    for (const d of drafts) {
      const nominal = Math.round(Number(d.nominal) || 0)
      if (nominal <= 0) continue

      const walletId =
        (d.wallet_id && availableWallets.some((w) => w.id === d.wallet_id) ? d.wallet_id : undefined) ||
        availableWallets.find((w) => w.nama.toLowerCase() === (d.dompet_nama || '').toLowerCase())?.id ||
        defaultWallet?.id

      if (!walletId) {
        throw new Error('Dompet tidak ditemukan. Pilih dompet pada kartu konfirmasi.')
      }

      const categoryId =
        d.tipe === 'transfer'
          ? null
          : (d.category_id && state.categories.some((c) => c.id === d.category_id)
              ? d.category_id
              : state.categories.find(
                  (c) => c.nama.toLowerCase() === (d.kategori_nama || '').toLowerCase()
                )?.id || null)

      const targetWalletId =
        d.tipe === 'transfer'
          ? (d.wallet_tujuan_id && availableWallets.some((w) => w.id === d.wallet_tujuan_id)
              ? d.wallet_tujuan_id
              : availableWallets.find(
                  (w) => w.nama.toLowerCase() === (d.dompet_tujuan_nama || '').toLowerCase()
                )?.id || null)
          : null

      if (d.tipe === 'transfer' && (!targetWalletId || targetWalletId === walletId)) {
        throw new Error('Untuk transfer, pilih dompet tujuan yang berbeda dari dompet asal.')
      }

      await addTransaction({
        tanggal: d.tanggal || getTodayISO(),
        tipe: d.tipe,
        nominal,
        wallet_id: walletId,
        wallet_tujuan_id: targetWalletId,
        category_id: categoryId,
        judul: d.judul || d.kategori_nama || 'Transaksi',
        catatan: d.catatan || '',
        sumber: 'ai',
      })
      savedCount += 1
      totalSaved += nominal
    }

    if (savedCount === 0) {
      throw new Error('Tidak ada transaksi valid untuk disimpan (pastikan nominal > 0).')
    }

    const doneNote: AIMessage = {
      id: generateId(),
      role: 'assistant',
      isi: `Tercatat. **${savedCount} transaksi** senilai **${formatRupiah(totalSaved)}** berhasil disimpan ke dompetmu.`,
      status: 'info',
      created_at: new Date().toISOString(),
    }

    setState((prev) => ({
      ...prev,
      aiMessages: [
        ...prev.aiMessages.map((m) =>
          m.id === messageId ? { ...m, drafts, status: 'dikonfirmasi' as const } : m
        ),
        doneNote,
      ],
    }))
  }

  const cancelAIDraft = (messageId: string) => {
    setState((prev) => ({
      ...prev,
      aiMessages: prev.aiMessages.map((m) =>
        m.id === messageId ? { ...m, status: 'batal' as const } : m
      ),
    }))
  }

  const clearAIChat = () => {
    setState((prev) => ({
      ...prev,
      aiMessages: createInitialState(prev.profile.email, prev.profile.nama).aiMessages,
    }))
  }

  // ---- UTILITIES ----
  const exportTransactionsCSV = () => {
    const sanitizeCsvText = (raw: string) => {
      const cleaned = raw.replace(/\r?\n/g, ' ')
      const safe = /^[=+\-@\t\r]/.test(cleaned) ? `'${cleaned}` : cleaned
      return `"${safe.replace(/"/g, '""')}"`
    }

    const header = ['Tanggal', 'Tipe', 'Judul', 'Kategori', 'Dompet', 'Nominal', 'Sumber', 'Catatan']
    const rows = state.transactions.map((tx) => {
      const cat = state.categories.find((c) => c.id === tx.category_id)?.nama || 'Transfer'
      const wal = state.wallets.find((w) => w.id === tx.wallet_id)?.nama || '-'
      return [
        tx.tanggal,
        tx.tipe,
        sanitizeCsvText(tx.judul || ''),
        sanitizeCsvText(cat),
        sanitizeCsvText(wal),
        tx.nominal,
        tx.sumber,
        sanitizeCsvText(tx.catatan || ''),
      ].join(',')
    })
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cashly-transaksi-${getTodayISO()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const resetLocalData = () => {
    const fresh = createInitialState(state.profile.email, state.profile.nama)
    setState(fresh)
  }

  const clearToEmptyLocal = () => {
    setState((prev) => ({
      ...prev,
      transactions: [],
      budgets: [],
      goals: [],
      assets: [],
      debts: [],
      recurringRules: [],
      wallets: prev.wallets.slice(0, 1).map((w) => ({ ...w, saldo_awal: 0 })),
    }))
  }

  const setReportRange = (range: ReportRangeOption) => {
    setReportRangeState(range)
    try {
      localStorage.setItem(REPORT_RANGE_KEY, range)
    } catch {
      // ignore storage quota errors
    }
  }

  return (
    <CashlyContext.Provider
      value={{
        mode,
        loading,
        isAuthenticated,
        privacyMode,
        togglePrivacyMode: () => setPrivacyMode((p) => !p),
        reportRange,
        setReportRange,
        profile: state.profile,
        wallets: state.wallets,
        walletBalances,
        categories: state.categories,
        budgets: state.budgets,
        goals: state.goals,
        assets: state.assets,
        debts: state.debts,
        recurringRules: state.recurringRules,
        transactions: state.transactions,
        aiMessages: state.aiMessages,
        aiSending,
        aiDailyUsed,
        aiDailyLimit,
        passwordRecovery,
        signIn,
        signUp,
        resetPassword,
        updatePassword,
        signOut,
        updateProfile,
        setTextSize,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addWallet,
        updateWallet,
        deleteWallet,
        upsertBudget,
        addCategory,
        deleteCategory,
        addGoal,
        updateGoal,
        deleteGoal,
        addAsset,
        updateAsset,
        deleteAsset,
        addDebt,
        payDebt,
        deleteDebt,
        addRecurring,
        toggleRecurring,
        runRecurringNow,
        deleteRecurring,
        sendAIMessage,
        confirmAIDrafts,
        cancelAIDraft,
        clearAIChat,
        exportTransactionsCSV,
        resetLocalData,
        clearToEmptyLocal,
      }}
    >
      {children}
    </CashlyContext.Provider>
  )
}

export function useCashly() {
  const ctx = useContext(CashlyContext)
  if (!ctx) throw new Error('useCashly must be used inside CashlyProvider')
  return ctx
}
