import React, { useEffect, useLayoutEffect, useState, useMemo, useCallback, useRef, createContext, useContext } from "react";
import { reloadUserData, storageDelete, storageGet, storageSet } from "./src/lib/userData.js";
import { getSupabase } from "./src/lib/supabase.js";
import { localDateStr } from "./src/lib/localDate.js";
import { habitStreak } from "./src/lib/habitStreak.js";
import {
  financeLinkKey, currentFinanceLink, financeUnregisterRequested, groupEntries, isProcedureExpense, linkedCardFor, planInstallments, procedureSessionCount,
  procedureTotal, shiftMonth as shiftMonthStr, syncCardFromFinance, syncFinanceFromCard,
} from "./src/lib/procedureLink.js";
import { cleanSelfCareTitle, syncSelfCareSessions } from "./src/lib/selfCareSync.js";
import { reprocessProcedurePlanned } from "./src/lib/procedurePlanned.js";
import { procedureHasFutureSession, procedureNextSession } from "./src/lib/procedureSessions.js";
import { garmentBox, zoomFrame } from "./src/lib/garmentPhoto.js";
import {
  OPPORTUNITY_STATUSES, OPPORTUNITY_TYPES, PLAN_LEVELS, addChecklistItem, checklistProgress, daysUntil, normalizeCareerHub, removeChecklistItem,
  resetChecklist, sortOpportunities, toggleChecklistItem, EVENT_FORMATS, checklistMatchesFormat, filterChecklistByFormat, checklistsForExport,
} from "./src/lib/careerHub.js";
import { careerDeepLink } from "./src/lib/deepLink.js";
import { updateAgendaRoutines } from "./src/lib/agendaImport.js";
import { addShoppingList } from "./src/lib/wishlistImport.js";
import { addFitnessGoals } from "./src/lib/fitnessGoals.js";
import { formatMoneyText, parseMoneyText } from "./src/lib/money.js";
import { confirmReceipt as confirmReceiptEntry, findReceiptIncome, pendingReceipts, receiptDateFor } from "./src/lib/receipts.js";
import { GIFT_STATUSES, emptyGift, giftToItem, giftsByStatus, isGiftItem, itemToGift, moveGiftsToWishlist, normalizeGift } from "./src/lib/gifts.js";
import { AUDIENCES, CHANNELS, KPIS, OBJECTIVES, PLAN_STEPS, PORTES, TONES, TOUCHPOINT_STATUSES, newCommsPlan, phaseOf, planProgress, recommendChannels, sortTouchpoints, suggestRegua } from "./src/lib/commsPlan.js";
import {
  WARDROBE_CARE, WARDROBE_CATEGORIES, albumsWithPiece, setPieceAlbums, WARDROBE_COLORS, WARDROBE_FABRICS, WARDROBE_OCCASIONS, WARDROBE_SIZES, arrangeLookItems, emptyWardrobe,
  facetOptions, monthGrid, normalizePiece, normalizeWardrobe, pieceTitle, referencedPhotoIds, removeLook, removePiece,
  searchPieces, setDayEntry, toggleInList, parseWardrobeImport, piecesToImport, mergeImportedPieces, dropWheringOriginals, importPhotoSources, stripWheringNotes, cleanWheringNotes, placeAfter,
} from "./src/lib/wardrobe.js";
import {
  applyCardInvoiceChanges, financeEntriesForProcedure, financeSettingsFromEntries, financeSettingsSignature,
  materializeFinanceEntries, procedureFinanceForm, procedureSignatureExtra,
} from "./src/lib/financeEntries.js";
import { countInWeek, normalizeTarget, numericGoalProgress, shiftDays, weekStartOf, weeklyMessage, weeklyStreak } from "./src/lib/workoutWeek.js";
import { shareOrDownloadFile } from "./src/lib/shareFile.js";
import { allocationValue, monthSpendingStatus, summarizeFinanceMonth } from "./src/lib/financePlan.js";
import { monthGroups, monthsWithActivity } from "./src/lib/monthGroups.js";
import { findDuplicateName, normalizeOptionName, remapField, unifyListOptions } from "./src/lib/listDedupe.js";
import { investmentGoalFor, monthInvestments, setDefaultInvestmentGoal, setMonthInvestmentGoal } from "./src/lib/investmentGoals.js";
import {
  actualExpenseAverages, buildFinanceAlerts, buildFinanceForecast, buildIntegratedFinance,
  cardInvoiceMonthForDate, cardInvoiceMonthForEntry, cardLimitSummary, createCardFinanceInstallments,
  financeEntryWithInvoiceMonth, createFinanceInstallments, nextFinanceDate,
} from "./src/lib/financeIntegration.js";
import { buildCardInvoices, cardInvoiceDueDate, defaultInvoicePaymentDate, ensureInvoiceRecord } from "./src/lib/cardInvoices.js";
import { notify } from "./src/components/ToastHost.jsx";
import { CALENDAR_REFRESH_EVERY_MS, calendarRefreshDue, findMeetLink, gcalDateStr, gcalLocalStr, parseICS } from "./src/lib/ics.js";
import {
  Home, CalendarDays, Target, Repeat, Wallet, NotebookPen, Link2, Settings as SettingsIcon,
  Plus, Trash2, Pencil, X, Check, Search, Download, Upload, Sparkles, Flame, ChevronLeft, ChevronRight,
  GraduationCap, Briefcase, Sparkle, Image as ImageIcon, BookHeart, SearchCheck, Compass,
  HardDrive, Brain, Mail, FileText, BookOpen, ShoppingBag, ShoppingCart, Heart, Bot, Palette, ListChecks,
  Music2, Play, Pause, SkipBack, SkipForward, Star, Instagram, Info, Merge, ChevronUp, ChevronDown, Camera, Ruler, Trophy, Dumbbell, ExternalLink, Bell,
  Shirt, LayoutGrid, Images, Layers, RotateCcw, RotateCw, ImagePlus, Filter, FileSpreadsheet,
  MessageCircle, Megaphone, Globe, Users, Handshake, Newspaper, Building2, Monitor, Gift, MapPin, Route, Lightbulb,
  Video, Youtube, Facebook, AtSign, Ticket, MessagesSquare, UserPlus, Presentation, Podcast, Radio, Signpost, Store, QrCode,
  AlertTriangle, CalendarClock
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

/* ---------------------------------------------------------------------- */
/* STORAGE                                                                 */
/* ---------------------------------------------------------------------- */

const KEYS = {
  tasks: "central:tasks",
  goals: "central:goals",
  habits: "central:habits",
  finance: "central:finance",
  notes: "central:notes",
  areas: "central:areas",
  apps: "central:apps",
  settings: "central:settings",
  study: "central:study",
  career: "central:career",
  routines: "central:routines",
  beauty: "central:beauty",
  vision: "central:vision",
  journal: "central:journal",
  shopping: "central:shopping",
  house: "central:house",
  hobbies: "central:hobbies",
  personaldev: "central:personaldev",
  selfcare: "central:selfcare",
  accounts: "central:accounts",
  cards: "central:cards",
  pages: "central:pages",
  places: "central:places",
  investments: "central:investments",
  studyareas: "central:studyareas",
  gcal: "central:gcal",
  fitness: "central:fitness",
  fitnessMedia: "central:fitness-media",
  wardrobe: "central:wardrobe",
  careerHub: "central:career-hub",
};
// cada foto do armário fica num registro próprio: salvar uma peça não reenvia as fotos de todas
const WARDROBE_PHOTO_KEY = (id) => `central:wardrobe-photo:${id}`;

const uid = () => Math.random().toString(36).slice(2, 10);
const todayStr = () => localDateStr();
const fmtBRL = (n) =>
  (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDateShort = (d) => {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${day}/${m}`;
};

/* ---------------------------------------------------------------------- */
/* BASE: cores de progresso, autosave, confirmações                       */
/* ---------------------------------------------------------------------- */

// Cor proporcional ao percentual: quanto menor, mais vermelho; perto de 50%, amarelo; perto de 100%, verde.
function progressColor(pct) {
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  if (p >= 100) return "#3E9A5A";
  if (p >= 90) return "#74BA5C";
  if (p >= 70) return "#B4BC32";
  if (p >= 50) return "#E3B22E";
  if (p >= 30) return "#D9532F";
  return "#C8453A";
}

function routineCategoryId(routine) {
  return routine.category || (routine.steps || []).map((step) => stepCategoryId(step)).find(Boolean) || "";
}

function upsertById(list, data, extraNew) {
  const exists = list.some((x) => x.id === data.id);
  return exists
    ? list.map((x) => (x.id === data.id ? { ...x, ...data } : x))
    : [{ ...data, ...(extraNew || {}) }, ...list];
}

function removeHistoryEvent(history, eventId) {
  return (Array.isArray(history) ? history : [])
    .map((entry, index) => ({ ...entry, id: entry.id || `legacy:${entry.date || "sem-data"}:${index}` }))
    .filter((entry) => entry.id !== eventId);
}

function latestHistoryEntry(history) {
  return history.slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0] || null;
}

const READY_KEYS = ["name", "title", "criterio", "subject", "content", "desc", "item", "text", "gratitude"];
function isFormReady(form) {
  if (form && form.id) return true;
  return READY_KEYS.some((k) => typeof form[k] === "string" && form[k].trim() !== "");
}

// Salva sozinho, pouco depois de qualquer alteração (e ao fechar a janela).
function useAutoSave(form, onSave, finalize, forcedId, isReady = isFormReady) {
  const [status, setStatus] = useState("");
  const latest = useRef({ form, onSave, finalize, isReady });
  latest.current = { form, onSave, finalize, isReady };
  const timer = useRef(null);
  const dirty = useRef(false);
  const mounted = useRef(true);
  const first = useRef(true);
  const newId = useRef(forcedId || uid());

  const flush = () => {
    clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return;
    const { form: f, onSave: save, finalize: fin, isReady: ready } = latest.current;
    if (!ready(f)) { if (mounted.current) setStatus(""); return; }
    dirty.current = false;
    const data = fin ? fin(f) : f;
    if (!data) { if (mounted.current) setStatus(""); return; }
    save(data.id ? data : { ...data, id: newId.current });
    if (mounted.current) setStatus("salvo");
  };

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    dirty.current = true;
    setStatus("salvando");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 450);
  }, [form]);

  useEffect(() => () => { mounted.current = false; flush(); }, []);
  return status;
}

function AutoSaveFooter({ status, onClose }) {
  return (
    <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 14, alignItems: "center" }}>
      <span className="cr-sub" style={{ margin: 0, fontSize: 12 }}>
        {status === "salvando" ? "Salvando…" : status === "salvo" ? "✓ Salvo automaticamente" : "As alterações são salvas sozinhas"}
      </span>
      <button className="cr-btn primary" onClick={onClose}>Concluir</button>
    </div>
  );
}

function ConfirmModal({ title, message, confirmLabel, onConfirm, onCancel }) {
  return (
    <Modal size="small" title={title || "Tem certeza?"} onClose={onCancel}>
      <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>{message}</p>
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button className="cr-btn" onClick={onCancel}>Cancelar</button>
        <button className="cr-btn primary" style={{ background: "#A1493C" }} onClick={onConfirm}>{confirmLabel || "Excluir"}</button>
      </div>
    </Modal>
  );
}

// Ao concluir uma tarefa recorrente, já cria a próxima ocorrência.
function nextRecurringDate(dateStr, repeat) {
  if (!dateStr) return "";
  if (repeat === "diaria") return addDays(dateStr, 1);
  if (repeat === "semanal") return addDays(dateStr, 7);
  if (repeat === "quinzenal") return addDays(dateStr, 14);
  if (repeat === "mensal") return addMonths(dateStr, 1);
  return "";
}

function toggleTaskDone(tasks, id) {
  const target = tasks.find((x) => x.id === id);
  if (!target) return tasks;
  const nowDone = !target.done;
  const nextStatus = defaultTaskStatus(nowDone);
  let next = tasks.map((x) => (x.id === id ? {
    ...x,
    done: nowDone,
    status: nextStatus.id,
    doneAt: nowDone ? todayStr() : "",
  } : x));
  if (nowDone && target.repeat && target.repeat !== "nenhuma" && !target.nextCreated && target.dueDate) {
    const nextDate = nextRecurringDate(target.dueDate, target.repeat);
    if (nextDate) {
      next = next.map((x) => (x.id === id ? { ...x, nextCreated: true } : x));
      next = [{
        ...target, id: uid(), dueDate: nextDate, done: false, status: defaultTaskStatus(false).id,
        doneAt: "", nextCreated: false,
      }, ...next];
    }
  }
  return next;
}


async function verifyStorageWrite(content) {
  try {
    const testKey = "central:vision-write-test";
    const written = await storageSet(testKey, content);
    if (!written) throw new Error("Falha ao gravar no Supabase");
    const readBack = await storageGet(testKey, null);
    if (readBack !== content) throw new Error("Falha ao confirmar a gravação");
    await storageDelete(testKey);
    return true;
  } catch (e) {
    console.error("Falha ao verificar gravação no Supabase", e);
    return false;
  }
}

/* ---------------------------------------------------------------------- */
/* LISTAS EDITÁVEIS (status, categorias, tipos): criar, renomear, excluir, reordenar */
/* ---------------------------------------------------------------------- */

const WISHLIST_CATEGORIES = ["Lazer", "Skincare", "Haircare", "Quarto", "Utensílios", "Higiene", "Maquiagem", "Roupas", "Acessórios", "Saúde", "Casa", "Estudos", "Tecnologia", "Presentes", "Outros"];

const LIST_REGISTRY = {
  cardTopic: {
    label: "Tópicos dos cards",
    usedBy: [["goals", "topic"], ["notes", "topic"], ["beauty", "topic"], ["vision", "topic"], ["shopping", "topic"], ["hobbies", "topic"], ["selfcare", "topic"], ["apps", "topic"]],
    defaults: [{ id: "quero fazer", name: "Quero fazer" }, { id: "cuidando", name: "Cuidando" }],
  },
  goalStatus: {
    label: "Status das metas", closedFlag: true, flagLabel: "encerra a meta", usedBy: [["goals", "status"]],
    defaults: [
      { id: "planejada", name: "Não iniciada" }, { id: "em andamento", name: "Em andamento" }, { id: "pausada", name: "Pausada" },
      { id: "concluida", name: "Concluída", closed: true }, { id: "cancelada", name: "Cancelada", closed: true },
    ],
  },
  procStatus: {
    label: "Status dos procedimentos", usedBy: [["beauty", "procStatus"]],
    legacy: { vou: "Vou fazer", avaliacao: "Comentei / estou avaliando" },
    defaults: [
      { id: "quero", name: "Quero fazer" }, { id: "comecei", name: "Comecei" }, { id: "jafiz", name: "Já fiz" },
      { id: "novamente", name: "Quero fazer novamente" }, { id: "pausado", name: "Pausado" },
      { id: "nunca", name: "Nunca mais vou fazer" }, { id: "talvez", name: "Talvez mais para frente" },
    ],
  },
  procRegion: {
    label: "Área dos procedimentos", usedBy: [["beauty", "region"]],
    defaults: [{ id: "Facial", name: "Facial" }, { id: "Corporal", name: "Corporal" }],
  },
  procDegree: {
    label: "Tipo de procedimento", usedBy: [["beauty", "degree"]],
    defaults: [{ id: "Invasivo", name: "Invasivo" }, { id: "Minimamente invasivo", name: "Minimamente invasivo" }, { id: "Não invasivo", name: "Não invasivo" }],
  },
  selfcareStatus: {
    label: "Status do Self-care", usedBy: [["selfcare", "status"]],
    defaults: [
      { id: "cuidando", name: "Cuidando" }, { id: "planejado", name: "Planejado" }, { id: "concluido", name: "Concluído" },
      { id: "pausado", name: "Pausado" }, { id: "comecar", name: "Quero começar" },
    ],
  },
  hobbyCategory: {
    label: "Categorias de hobbies", usedBy: [["hobbies", "category"]],
    defaults: ["Corpo", "Mente", "Criatividade", "Social", "Aprendizado"].map((n) => ({ id: n, name: n })),
  },
  hobbyStatus: {
    label: "Status dos hobbies", usedBy: [["hobbies", "status"]],
    defaults: [{ id: "quero experimentar", name: "Quero experimentar" }, { id: "praticando", name: "Praticando" }, { id: "pausado", name: "Pausado" }],
  },
  careerType: {
    label: "Tipos de item de carreira", usedBy: [["career", "type"]],
    defaults: [
      { id: "candidatura", name: "Candidatura" }, { id: "reuniao", name: "Reunião" }, { id: "curso", name: "Curso" },
      { id: "conquista", name: "Conquista" }, { id: "networking", name: "Networking" }, { id: "documento", name: "Documento (Drive)" },
    ],
  },
  careerStatus: {
    label: "Status de carreira", usedBy: [["career", "status"]],
    defaults: [{ id: "em andamento", name: "Em andamento" }, { id: "aguardando retorno", name: "Aguardando retorno" }, { id: "concluido", name: "Concluído" }],
  },
  courseStatus: {
    label: "Status dos cursos", closedFlag: true, flagLabel: "conclui o curso", usedBy: [["study", "status"]],
    defaults: [
      { id: "para estudar", name: "Para estudar" }, { id: "estudando", name: "Estudando" },
      { id: "pausado", name: "Pausado" }, { id: "concluido", name: "Concluído", closed: true },
    ],
  },
  priority: {
    label: "Prioridades", colorFlag: true, usedBy: [["tasks", "priority"], ["shopping", "priority"]],
    defaults: [{ id: "alta", name: "Alta", color: "#C8453A" }, { id: "media", name: "Média", color: "#E3B22E" }, { id: "baixa", name: "Baixa", color: "#F2B27C" }],
  },
  taskStatus: {
    label: "Status das tarefas", closedFlag: true, flagLabel: "conclui a tarefa", usedBy: [["tasks", "status"]],
    defaults: [
      { id: "pendente", name: "Pendente" },
      { id: "em andamento", name: "Em andamento" },
      { id: "concluida", name: "Concluída", closed: true },
    ],
  },
  routineCategory: {
    label: "Categorias das rotinas (cores do calendário)", colorFlag: true,
    defaults: [
      { id: "treino", name: "Treino", color: "#6B1426" }, { id: "trabalho", name: "Trabalho", color: "#3A342C" },
      { id: "estudos", name: "Estudos", color: "#5E7C88" }, { id: "autocuidado", name: "Autocuidado", color: "#B07A6A" },
      { id: "casa", name: "Casa", color: "#8C7A57" }, { id: "pessoal", name: "Pessoal", color: "#7B6A94" },
      { id: "outros", name: "Outros", color: "#8C8177" },
    ],
  },
  habitFrequency: {
    label: "Frequência dos hábitos", usedBy: [["habits", "frequency"]],
    defaults: [{ id: "diario", name: "Diário" }, { id: "semanal", name: "Semanal" }, { id: "mensal", name: "Mensal" }],
  },
  wishCategory: { label: "Categorias da Wishlist", kind: "strings", settingsKey: "wishCategories", usedBy: [["shopping", "category"]],
    defaults: WISHLIST_CATEGORIES.map((n) => ({ id: n, name: n })) },
  visionCategory: { label: "Categorias do Vision Board", kind: "strings", settingsKey: "visionCategories", usedBy: [["vision", "category"]],
    defaults: ["pessoal", "carreira", "saúde", "viagens"].map((n) => ({ id: n, name: n })) },
  selfcareCategory: { label: "Categorias do Self-care", kind: "strings", settingsKey: "selfcareCategories", usedBy: [["selfcare", "category"]],
    defaults: ["relaxamento", "análise", "rotina"].map((n) => ({ id: n, name: n })) },
  procCategory: { label: "Categorias de procedimentos", kind: "strings", settingsKey: "procCategories", usedBy: [["beauty", "category"]],
    defaults: ["Procedimento", "Tratamento Estético"].map((n) => ({ id: n, name: n })) },
  procBodyArea: { label: "Partes do corpo e rosto", kind: "strings", settingsKey: "procBodyAreas", usedBy: [["beauty", "bodyArea"]],
    defaults: ["olhos", "rosto", "glúteos", "abdômen"].map((n) => ({ id: n, name: n })) },
  hobbyFrequency: { label: "Frequência dos hobbies", kind: "strings", settingsKey: "hobbyFrequencies", usedBy: [["hobbies", "frequency"]],
    defaults: ["diária", "semanal", "mensal"].map((n) => ({ id: n, name: n })) },
  hobbyLevel: { label: "Nível dos hobbies", kind: "strings", settingsKey: "hobbyLevels", usedBy: [["hobbies", "level"]],
    defaults: ["iniciante", "intermediário", "avançado"].map((n) => ({ id: n, name: n })) },
  wheelPilar: { label: "Pilares da Roda da Vida", kind: "strings", settingsKey: "wheelPilares", usedBy: [["personaldev", "pilar"]],
    defaults: ["Qualidade de vida", "Profissional", "Pessoal", "Relacionamentos"].map((n) => ({ id: n, name: n })) },
  wheelSetor: { label: "Setores da Roda da Vida", kind: "strings", settingsKey: "wheelSetores", usedBy: [["personaldev", "setor"]],
    defaults: [] },
  accountType: { label: "Tipos de conta", kind: "strings", settingsKey: "accountTypes", usedBy: [["accounts", "type"]],
    defaults: ["conta bancária", "carteira", "outra"].map((n) => ({ id: n, name: n })) },
  financeStatus: { label: "Status dos lançamentos", usedBy: [["finance", "status"]],
    defaults: [{ id: "pago", name: "Pago" }, { id: "pendente", name: "Pendente" }, { id: "agendado", name: "Agendado" }, { id: "previsto", name: "Previsto" }, { id: "cancelado", name: "Cancelado" }] },
  wishStatus: { label: "Status dos desejos da Wishlist", closedFlag: true, flagLabel: "já comprado ou cancelado", usedBy: [["shopping", "status", (it) => inferShoppingKind(it) === "desejo"]],
    defaults: [{ id: "desejado", name: "Desejado" }, { id: "comprado", name: "Comprado", closed: true }, { id: "ganhei", name: "Ganhei", closed: true }, { id: "recomprar", name: "Recomprar" }] },
  courseTheme: {
    label: "Temas dos cursos", kind: "strings", settingsKey: "courseThemes", usedBy: [["study", "theme"]],
    defaults: ["Marketing", "Jornalismo", "Design", "Comunicação", "Dados", "Tecnologia"].map((name) => ({ id: name, name })),
  },
  coursePriority: {
    label: "Prioridades dos cursos", kind: "strings", settingsKey: "coursePriorities", usedBy: [["study", "priority"]],
    defaults: ["Importante fazer", "Quero muito fazer", "Pode esperar"].map((name) => ({ id: name, name })),
  },
  productStatus: { label: "Status dos produtos de rotina", closedFlag: true, flagLabel: "precisa recomprar", usedBy: [["shopping", "status", (it) => ["rotina", "produto"].includes(inferShoppingKind(it))]],
    defaults: [{ id: "ainda tem", name: "Ainda tem" }, { id: "acabou", name: "Acabou", closed: true }, { id: "quero recomprar", name: "Quero recomprar", closed: true }, { id: "comprado", name: "Comprado" }, { id: "cancelado", name: "Cancelado", closed: true }] },
  workoutStatus: {
    label: "Status dos exercícios",
    defaults: [{ id: "planejado", name: "Planejado" }, { id: "feito", name: "Feito" }, { id: "parcial", name: "Parcial" }, { id: "pulado", name: "Pulado" }],
  },
  financeCategories: {
    label: "Categorias de finanças", kind: "strings", settingsKey: "financeCategories", usedBy: [["finance", "category"]],
    defaults: ["Alimentação", "Transporte", "Beleza", "Estudos", "Lazer", "Moradia", "Saúde", "Assinaturas", "Outros"].map((n) => ({ id: n, name: n })),
  },
  paymentMethods: {
    label: "Formas de pagamento", kind: "strings", settingsKey: "paymentMethods", usedBy: [["finance", "paymentMethod"]],
    defaults: ["Débito", "Crédito", "Pix", "Dinheiro", "Transferência", "Boleto", "Outro"].map((n) => ({ id: n, name: n })),
  },
};

const DEFAULT_PRICE_BANDS = [
  { id: "b1", name: "Até R$ 150", max: 150 },
  { id: "b2", name: "R$ 151 a 400", max: 400 },
  { id: "b3", name: "R$ 401 a 800", max: 800 },
  { id: "b4", name: "R$ 801 a 1.500", max: 1500 },
  { id: "b5", name: "Acima de R$ 1.500", max: null },
];

// "Estado ativo" das listas: atualizado pelo App a cada renderização
let ACTIVE_SETTINGS = {};
function setActiveSettings(s) { ACTIVE_SETTINGS = s || {}; }
function prettifyId(v) { const t = String(v || "").replace(/_/g, " "); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ""; }
function getList(key) {
  const reg = LIST_REGISTRY[key];
  if (!reg) return [];
  if (reg.kind === "strings") {
    const arr = ACTIVE_SETTINGS[reg.settingsKey];
    return Array.isArray(arr) ? arr.map((n) => ({ id: n, name: n })) : reg.defaults;
  }
  const l = ACTIVE_SETTINGS.lists && ACTIVE_SETTINGS.lists[key];
  return Array.isArray(l) ? l : reg.defaults;
}
function wishlistCategoryOptions(extra = []) {
  return Array.from(new Set([
    ...WISHLIST_CATEGORIES,
    ...getList("wishCategory").map((category) => category.name),
    ...extra.filter(Boolean),
  ]));
}
function WishlistCategorySelect({ value, onChange, emptyLabel = "Sem categoria", extra = [] }) {
  return (
    <select className="cr-select" value={value || ""} onChange={(event) => onChange(event.target.value)}>
      <option value="">{emptyLabel}</option>
      {wishlistCategoryOptions(extra).map((category) => <option key={category} value={category}>{category}</option>)}
    </select>
  );
}
function listName(key, id) {
  const it = getList(key).find((i) => i.id === id);
  if (it) return it.name;
  const reg = LIST_REGISTRY[key];
  return (reg && reg.legacy && reg.legacy[id]) || prettifyId(id);
}

function personalizedCardStyle(item) {
  const channels = item?.cardColor?.match(/^#([0-9a-f]{6})$/i)?.[1];
  const luminance = channels
    ? [0, 2, 4].reduce((sum, index) => {
      const channel = parseInt(channels.slice(index, index + 2), 16) / 255;
      return sum + (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index / 2];
    }, 0)
    : 1;
  return {
    ...(item?.cardColor ? { background: item.cardColor } : {}),
    ...(luminance < 0.25 ? { color: "#FBF8F2" } : {}),
  };
}

function personalizedCardClass(item) {
  return item?.cardSize === "wide" ? "cr-personal-card-wide" : "";
}

function cardImageValues(item) {
  const bounded = (value, fallback, min, max) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
  };
  const legacyPosition = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number + 50 : 50;
  };
  return {
    zoom: bounded(item?.cardImageZoom, 1, 1, 3),
    x: bounded(item?.cardImagePositionX, legacyPosition(item?.cardImageX), 0, 100),
    y: bounded(item?.cardImagePositionY, legacyPosition(item?.cardImageY), 0, 100),
  };
}

function CardImageFrame({ src, alt = "", image, frameStyle = {}, onClick, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, frameRef }) {
  return (
    <div ref={frameRef} onClick={onClick} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel} style={{
      ...frameStyle,
      position: "relative",
      display: "block",
      width: frameStyle.width || "100%",
      aspectRatio: "16 / 9",
      overflow: "hidden",
      borderRadius: frameStyle.borderRadius ?? 10,
    }}>
      <img src={src} alt={alt} draggable="false" style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: `${image.x}% ${image.y}%`,
        transform: `scale(${image.zoom})`,
        transformOrigin: "center",
        userSelect: "none",
        pointerEvents: "none",
      }} />
    </div>
  );
}

function CardImage({ item, src, alt = "", style = {}, onClick }) {
  const image = cardImageValues(item);
  const { borderRadius = 10, marginTop, marginBottom } = style;
  const frame = useRef(null);
  const [insets, setInsets] = useState({ left: 0, right: 0, top: 0 });
  useLayoutEffect(() => {
    const card = frame.current?.closest(".cr-card");
    if (!card) return undefined;
    const updateInsets = () => {
      const cardStyle = window.getComputedStyle(card);
      const left = parseFloat(cardStyle.paddingLeft) || 0;
      const right = parseFloat(cardStyle.paddingRight) || 0;
      const top = parseFloat(cardStyle.paddingTop) || 0;
      setInsets((current) => current.left === left && current.right === right && current.top === top
        ? current : { left, right, top });
    };
    updateInsets();
    const observer = new ResizeObserver(updateInsets);
    observer.observe(card);
    return () => observer.disconnect();
  }, []);
  if (!src) return null;
  return (
    <CardImageFrame frameRef={frame} src={src} alt={alt} image={image} onClick={onClick} frameStyle={{
      width: `calc(100% + ${insets.left + insets.right}px)`,
      marginLeft: -insets.left,
      marginRight: -insets.right,
      marginTop: marginTop ?? -insets.top,
      marginBottom,
      borderRadius: insets.top ? "15px 15px 10px 10px" : borderRadius,
    }} />
  );
}

function CardImagePlaceholder({ label = "Adicionar imagem", onClick }) {
    const content = <><ImageIcon size={18} /><span>{label}</span></>;
    return onClick ? (
      <button type="button" className="cr-card-image-placeholder" onClick={onClick}>{content}</button>
    ) : (
      <div className="cr-card-image-placeholder">{content}</div>
    );
}

function CardImagePreviewEditor({ src, form, setForm }) {
  const frame = useRef(null);
  const drag = useRef(null);
  const image = cardImageValues(form);
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [draftPosition, setDraftPosition] = useState({ x: image.x, y: image.y });
  const previewImage = { ...image, ...(editing ? draftPosition : {}) };
  const move = (event) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    setDraftPosition({
      x: Math.max(0, Math.min(100, start.xOffset - ((event.clientX - start.x) / start.width) * 100)),
      y: Math.max(0, Math.min(100, start.yOffset - ((event.clientY - start.y) / start.height) * 100)),
    });
  };
  const startMove = (event) => {
    const bounds = frame.current?.getBoundingClientRect();
    if (!bounds) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!editing) {
      setEditing(true);
      setDraftPosition({ x: image.x, y: image.y });
    }
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width: bounds.width || 1,
      height: bounds.height || 1,
      xOffset: editing ? draftPosition.x : image.x,
      yOffset: editing ? draftPosition.y : image.y,
    };
    setDragging(true);
  };
  const finishMove = (event) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  };
  const savePosition = () => {
    setForm((current) => ({
      ...current,
      cardImagePositionX: draftPosition.x,
      cardImagePositionY: draftPosition.y,
    }));
    setEditing(false);
  };
  const cancelPosition = () => {
    setDraftPosition({ x: image.x, y: image.y });
    setEditing(false);
  };
  return (
    <div className="cr-field">
      <label className="cr-label">Prévia do card</label>
      {src ? (
        <CardImageFrame frameRef={frame} src={src} alt="Prévia da imagem do card" image={previewImage}
          onPointerDown={startMove} onPointerMove={move} onPointerUp={finishMove} onPointerCancel={finishMove}
          frameStyle={{ margin: "0 auto 12px", background: "#eee7db", touchAction: "none", cursor: dragging ? "grabbing" : "grab" }} />
      ) : <p className="cr-sub">Adicione a imagem na edição do item para visualizar o ajuste.</p>}
      <div className="cr-field">
        <label className="cr-label">Zoom: {image.zoom.toFixed(1)}×</label>
        <input type="range" aria-label="Zoom da imagem" min="1" max="3" step="0.1" value={image.zoom}
          onChange={(event) => setForm({ ...form, cardImageZoom: Number(event.target.value) })} style={{ width: "100%" }} />
      </div>
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 10 }}>
        <button type="button" className="cr-btn" onClick={() => {
          setDraftPosition({ x: image.x, y: image.y });
          setEditing(true);
        }}>{editing ? `Posição: ${Math.round(draftPosition.x)}% / ${Math.round(draftPosition.y)}%` : "Reposicionar"}</button>
        {editing && <div className="cr-row">
          <button type="button" className="cr-btn" onClick={cancelPosition}>Cancelar</button>
          <button type="button" className="cr-btn primary" onClick={savePosition}>Salvar</button>
        </div>}
      </div>
    </div>
  );
}

function CardTopicChip({ item }) {
  return item?.topic ? <span className="cr-chip">{listName("cardTopic", item.topic)}</span> : null;
}

function CardExtraText({ item }) {
  return item?.cardNote ? <p style={{ fontSize: 13, margin: "8px 0", whiteSpace: "pre-wrap" }}>{item.cardNote}</p> : null;
}

// "Personalizar card" por aba: quais campos aparecem nos cards (salvo em settings.cardFields[aba]).
const TAB_CARD_FIELDS = {
  goals: { title: "Metas", fields: [
    { key: "image", label: "Imagem" }, { key: "area", label: "Área" }, { key: "status", label: "Status" }, { key: "topic", label: "Tópico" },
    { key: "deadline", label: "Prazo" }, { key: "note", label: "Texto extra" }, { key: "progress", label: "Barra de progresso" }, { key: "details", label: "Link \"Abrir detalhes\"" }] },
  hobbies: { title: "Hobbies", fields: [
    { key: "image", label: "Imagem" }, { key: "status", label: "Status" }, { key: "topic", label: "Tópico" }, { key: "frequency", label: "Frequência" },
    { key: "level", label: "Nível" }, { key: "note", label: "Texto extra" }, { key: "progress", label: "Barra de progresso" }, { key: "time", label: "Horas dedicadas" },
    { key: "link", label: "Botão \"Abrir link\"" }, { key: "details", label: "Botão \"Ver detalhes\"" }] },
  selfcare: { title: "Self-Care & Bem-estar", fields: [
    { key: "image", label: "Imagem" }, { key: "status", label: "Status" }, { key: "category", label: "Categoria" }, { key: "topic", label: "Tópico" },
    { key: "note", label: "Texto extra" }, { key: "details", label: "Botão \"Ver detalhes\"" }] },
  notes: { title: "Notas", fields: [
    { key: "image", label: "Imagem" }, { key: "content", label: "Texto da nota" }, { key: "note", label: "Texto extra" },
    { key: "area", label: "Área" }, { key: "topic", label: "Tópico" }, { key: "link", label: "Botão \"Abrir link\"" }] },
  apps: { title: "Meus Apps", fields: [{ key: "topic", label: "Tópico" }, { key: "note", label: "Texto extra" }] },
  vision: { title: "Vision Board", fields: [{ key: "topic", label: "Tópico" }, { key: "note", label: "Texto extra" }] },
};
function cardFieldShown(tab, key) {
  const value = ACTIVE_SETTINGS.cardFields?.[tab]?.[key];
  return value === undefined ? true : !!value;
}

// Ícone de paleta, sem texto, ao lado do botão de adicionar.
function CardFieldsButton({ onClick }) {
  return (
    <button type="button" className="cr-btn cr-card-fields-btn" title="Personalizar card" aria-label="Personalizar card" onClick={onClick}>
      <Palette size={14} />
    </button>
  );
}

function CardFieldsTabButton({ tab }) {
  const ctx = useContext(ListsContext);
  return <CardFieldsButton onClick={() => ctx.openCardFields && ctx.openCardFields(tab)} />;
}

function TabCardFieldsModal({ tab, settings, setSettings, onClose }) {
  const config = TAB_CARD_FIELDS[tab];
  const current = settings.cardFields?.[tab] || {};
  const shown = (key) => (current[key] === undefined ? true : !!current[key]);
  const setAll = (values) => setSettings({ ...settings, cardFields: { ...(settings.cardFields || {}), [tab]: values } });
  return (
    <Modal size="small" title={`Personalizar card · ${config.title}`} onClose={onClose}>
      <p className="cr-sub" style={{ marginTop: 0 }}>Marque o que aparece nos cards desta aba. O que ficar desmarcado continua salvo e aparece ao abrir o item.</p>
      {config.fields.map((field) => (
        <label key={field.key} className="cr-row" style={{ cursor: "pointer", marginBottom: 6, flexWrap: "nowrap" }}>
          <input type="checkbox" checked={shown(field.key)} onChange={() => setAll({ ...current, [field.key]: !shown(field.key) })} />
          <span style={{ fontSize: 14 }}>{field.label}</span>
        </label>
      ))}
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 14 }}>
        <button className="cr-btn" onClick={() => setAll({})}>Mostrar tudo</button>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
    </Modal>
  );
}

function CardPersonalizationButton({ item, onSave, hasImage = false, imageSrc = item.image }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="cr-btn ghost" title="Personalizar" aria-label="Personalizar"
        onClick={(event) => { event.stopPropagation(); setOpen(true); }}>
        <Palette size={14} />
      </button>
      {open && <CardPersonalizationModal item={item} imageSrc={imageSrc} onSave={onSave} hasImage={hasImage} onClose={() => setOpen(false)} />}
    </>
  );
}

function CardPersonalizationModal({ item, imageSrc, onSave, hasImage, onClose }) {
  const ctx = useContext(ListsContext);
  const imageValues = cardImageValues(item);
  const [form, setForm] = useState({
    topic: item.topic || "",
    cardColor: item.cardColor || "",
    cardSize: item.cardSize || "standard",
    cardNote: item.cardNote || "",
    cardImageZoom: imageValues.zoom,
    cardImagePositionX: imageValues.x,
    cardImagePositionY: imageValues.y,
  });
  const imageIsAvailable = hasImage || !!imageSrc || item.type === "image";
  const save = () => {
    const image = cardImageValues(form);
    onSave({ ...form, cardImageZoom: image.zoom, cardImagePositionX: image.x, cardImagePositionY: image.y });
    onClose();
  };
  return (
    <Modal size="small" title="Personalizar card" onClose={onClose}>
      <div className="cr-field">
        <label className="cr-label">Tópico</label>
        <div className="cr-row">
          <ManagedSelect listKey="cardTopic" value={form.topic} emptyLabel="Sem tópico" onChange={(value) => setForm({ ...form, topic: value })} />
          <button type="button" className="cr-btn" onClick={() => ctx.openManager("cardTopic")}><SettingsIcon size={13} /> Criar tópico</button>
        </div>
      </div>
      <div className="cr-field">
        <label className="cr-label">Cor do card</label>
        <div className="cr-row">
          <input type="color" aria-label="Cor do card" value={form.cardColor || "#FBF8F2"}
            onChange={(event) => setForm({ ...form, cardColor: event.target.value })}
            style={{ width: 48, height: 38, border: "1px solid var(--line)", borderRadius: 8, padding: 3 }} />
          <button type="button" className="cr-btn" onClick={() => setForm({ ...form, cardColor: "" })}>Cor padrão</button>
        </div>
      </div>
      <div className="cr-field">
        <label className="cr-label">Largura do card</label>
        <select className="cr-select" value={form.cardSize} onChange={(event) => setForm({ ...form, cardSize: event.target.value })}>
          <option value="standard">Padrão</option>
          <option value="wide">Largo (ocupa duas colunas)</option>
        </select>
      </div>
      {imageIsAvailable && (
        <CardImagePreviewEditor src={imageSrc} form={form} setForm={setForm} />
      )}
      <div className="cr-field">
        <label className="cr-label">Texto complementar exibido no card</label>
        <textarea className="cr-textarea" value={form.cardNote}
          onChange={(event) => setForm({ ...form, cardNote: event.target.value })} />
      </div>
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
        <button type="button" className="cr-btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="cr-btn primary" onClick={save}>Salvar</button>
      </div>
    </Modal>
  );
}

function isClosedItem(key, id) {
  const it = getList(key).find((i) => i.id === id);
  return !!(it && it.closed);
}
function defaultTaskStatus(done = false) {
  const statuses = getList("taskStatus");
  return statuses.find((status) => !!status.closed === done) || statuses[0] || { id: "" };
}
function taskStatusId(task) {
  const statuses = getList("taskStatus");
  if (task.status && statuses.some((status) => status.id === task.status)) return task.status;
  return defaultTaskStatus(!!task.done).id;
}
function getPriceBands() { return Array.isArray(ACTIVE_SETTINGS.priceBands) ? ACTIVE_SETTINGS.priceBands : DEFAULT_PRICE_BANDS; }

// Valores que já existem nos dados mas não estão na lista entram na lista (nada some da tela)
function reconcileLists(settings, collections) {
  const saved = { ...(settings.lists || {}) };
  let next = settings;
  let changed = false;
  Object.keys(LIST_REGISTRY).forEach((key) => {
    const reg = LIST_REGISTRY[key];
    if (!reg.usedBy) return;
    const isStrings = reg.kind === "strings";
    let current = isStrings ? (Array.isArray(settings[reg.settingsKey]) ? settings[reg.settingsKey].map((n) => ({ id: n, name: n })) : reg.defaults)
      : (Array.isArray(saved[key]) ? saved[key] : reg.defaults);
    const requiredDefaults = key === "wishStatus"
      ? reg.defaults.filter((option) => ["ganhei", "recomprar"].includes(option.id))
      : key === "coursePriority" ? reg.defaults
      : key === "financeStatus" ? reg.defaults.filter((option) => option.id === "previsto") : [];
    // nunca cria uma opção que já existe: compara pelo id e pelo nome (sem maiúsculas, acentos e espaços)
    const missingDefaults = requiredDefaults.filter((option) => !current.some((entry) => entry.id === option.id
      || normalizeOptionName(entry.name) === normalizeOptionName(option.name)));
    if (missingDefaults.length) {
      changed = true;
      current = [...current, ...missingDefaults];
      if (isStrings) next = { ...next, [reg.settingsKey]: current.map((entry) => entry.name) };
      else saved[key] = current;
    }
    const known = new Set(current.map((i) => i.id));
    const extra = [];
    reg.usedBy.forEach(([coll, field, pred]) => {
      (collections[coll] || []).forEach((it) => {
        if (pred && !pred(it)) return;
        const v = it[field];
        if (typeof v === "string" && v.trim() && !known.has(v)) {
          known.add(v);
          extra.push({ id: v, name: isStrings ? v : ((reg.legacy && reg.legacy[v]) || prettifyId(v)) });
        }
      });
    });
    if (extra.length) {
      changed = true;
      if (isStrings) next = { ...next, [reg.settingsKey]: [...current, ...extra].map((i) => i.name) };
      else saved[key] = [...current, ...extra];
    }
  });
  if (!changed) return settings;
  return { ...next, lists: saved };
}

const ListsContext = createContext({ openManager: () => {}, openAreas: () => {}, openPrices: () => {} });

function ManagedSelect({ listKey, value, onChange, emptyLabel, className }) {
  const ctx = useContext(ListsContext);
  const list = getList(listKey);
  const known = list.some((i) => i.id === value);
  return (
    <div className="cr-row" style={{ gap: 6, flexWrap: "nowrap" }}>
      <select className={className || "cr-select"} value={value || ""}
        onChange={(e) => { if (e.target.value === "__new__") { ctx.openManager(listKey); return; } onChange(e.target.value); }}>
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {!known && value ? <option value={value}>{listName(listKey, value)}</option> : null}
        {list.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        <option value="__new__">+ Adicionar ou editar opções…</option>
      </select>
      <button type="button" className="cr-btn" style={{ padding: "6px 10px", fontSize: 12, whiteSpace: "nowrap" }}
        title="Gerenciar opções (criar, renomear, excluir, reordenar)" onClick={() => ctx.openManager(listKey)}>
        <SettingsIcon size={13} /> Gerenciar
      </button>
    </div>
  );
}

// Filtros organizados em grupos (Status, Área, Tipo, Preço, Local…), que podem ser combinados
function FilterGroups({ groups, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen || "");
  const active = groups.filter((g) => g.value && g.value !== "todos");
  const current = groups.find((g) => g.key === open);
  return (
    <div style={{ margin: "14px 0" }}>
      <div className="cr-row" style={{ flexWrap: "wrap", gap: 6 }}>
        {groups.map((g) => {
          const isActive = g.value && g.value !== "todos";
          const sel = g.options.find((o) => o.value === g.value);
          return (
            <button key={g.key} className={`cr-tabbtn ${open === g.key ? "active" : ""}`}
              style={isActive && open !== g.key ? { borderColor: "var(--clay)", color: "var(--clay)", fontWeight: 600 } : undefined}
              onClick={() => setOpen(open === g.key ? "" : g.key)}>
              {g.label}{isActive && sel ? `: ${sel.label}` : ""} {open === g.key ? "▴" : "▾"}
            </button>
          );
        })}
        {active.length > 0 && (
          <button className="cr-btn ghost" onClick={() => groups.forEach((g) => g.onChange("todos"))}>Todos (limpar filtros)</button>
        )}
      </div>
      {current && (
        <div className="cr-card" style={{ marginTop: 8, padding: 12 }}>
          <div className="cr-row" style={{ flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            {[{ value: "todos", label: "Todos", count: null }, ...current.options].map((o) => (
              <button key={o.value} className={`cr-tabbtn ${(current.value || "todos") === o.value ? "active" : ""}`}
                onClick={() => current.onChange(o.value)}>
                {o.label}{o.count !== undefined && o.count !== null ? ` (${o.count})` : ""}
              </button>
            ))}
            {current.onManage && (
              <button className="cr-btn ghost" onClick={current.onManage} title="Criar, renomear, excluir e reordenar estas opções">
                <SettingsIcon size={13} /> Gerenciar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Títulos de categoria: preto + vinho (texto preto, linha vinho com um trecho preto)
const TITLE_WINE = "#6B1426";
const TITLE_INK = "#1B1717";
function SectionTitle({ title, count, right, compact = false, collapse }) {
  const empty = collapse && !collapse.count;
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap", borderBottom: `3px solid ${TITLE_WINE}`, paddingBottom: compact ? 4 : 9, margin: compact ? "22px 0 14px" : "34px 0 16px", opacity: empty ? 0.45 : 1 }}>
      {collapse ? (
        <h2 className="cr-serif" style={{ margin: 0, fontSize: 30, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: TITLE_INK }}>
          <button type="button" className="cr-collapse-btn" aria-expanded={!empty && collapse.open} disabled={empty} onClick={collapse.onToggle}
            title={empty ? "Nada aqui por enquanto" : collapse.open ? "Recolher" : "Expandir"}>
            {!empty && <ChevronDown size={22} className={`cr-collapse-arrow ${collapse.open ? "is-open" : ""}`} aria-hidden="true" />}
            <span>{title} ({collapse.count})</span>
          </button>
        </h2>
      ) : (
        <h2 className="cr-serif" style={{ margin: 0, fontSize: 30, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: TITLE_INK }}>{title}</h2>
      )}
      {!collapse && count !== undefined && count !== null && <span style={{ margin: 0, fontSize: 13, fontWeight: 600, color: TITLE_WINE }}>{count}</span>}
      {right && <div style={{ marginLeft: "auto" }}>{right}</div>}
      <span style={{ position: "absolute", left: 0, bottom: -3, width: 72, height: 3, background: TITLE_INK }} />
    </div>
  );
}

// Aberto/fechado de um tópico recolhível, guardado neste aparelho. O padrão é recolhido.
function useSavedOpen(key, defaultOpen = false) {
  const storageKey = `central:open:${key}`;
  const [open, setOpen] = useState(() => {
    try { const saved = window.localStorage.getItem(storageKey); return saved === null ? defaultOpen : saved === "1"; } catch { return defaultOpen; }
  });
  const toggle = () => setOpen((current) => {
    const next = !current;
    try { window.localStorage.setItem(storageKey, next ? "1" : "0"); } catch { /* sem armazenamento: só nesta visita */ }
    return next;
  });
  return [open, toggle];
}

// Tópico recolhível: título com seta e contagem; recolhido por padrão.
function CollapsibleSection({ id, title, count, right, compact = true, children }) {
  const [open, toggle] = useSavedOpen(id);
  return (
    <div style={{ marginBottom: 22 }}>
      <SectionTitle compact={compact} title={title} right={right} collapse={{ open, onToggle: toggle, count }} />
      {open && count > 0 && children}
    </div>
  );
}

// Tópicos pouco usados de Procedimentos (começam recolhidos): "Nunca mais vou fazer", "Talvez mais para frente", "Pausado".
function isRarelyUsedProcStatus(id, name) {
  if (["nunca", "talvez", "pausado"].includes(id)) return true;
  const text = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return /nunca mais|nao quero|talvez|pausad/.test(text);
}

function moveItem(arr, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const copy = [...arr];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

// Janela para gerenciar qualquer lista (renomear, criar, excluir, reordenar)
function ListManagerModal({ listKey, items, setItems, usageCount, onDeleteItem, onRename, onClose }) {
  const reg = LIST_REGISTRY[listKey];
  const [confirmDel, setConfirmDel] = useState(null);
  const isStrings = reg.kind === "strings";
  const [rows, setRows] = useState(() => items.map((i) => ({ ...i, orig: i.id })));
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const propsRef = useRef({});
  propsRef.current = { setItems, onRename, usageCount, onDeleteItem };

  // nome repetido (sem diferenciar maiúsculas, acentos e espaços): avisa e não salva
  const [dupWarn, setDupWarn] = useState(null);
  const [dupGone, setDupGone] = useState("");
  const dupMessage = /^status/i.test(reg.label) ? "Esse status já existe." : "Essa opção já existe.";
  const savedRef = useRef(rows);
  const commit = (next) => {
    setRows(next);
    rowsRef.current = next;
    savedRef.current = next;
    propsRef.current.setItems(next.map(({ orig, _new, ...rest }) => (isStrings ? { id: rest.name, name: rest.name } : rest)));
  };
  // listas cujo valor é o próprio nome (categorias de finanças): o rename vai para os lançamentos ao sair do campo
  const commitName = (idx) => {
    const r = rowsRef.current[idx];
    if (!r) return;
    if (findDuplicateName(rowsRef.current, r.name, idx)) {
      setDupWarn(idx);
      // linha recém-adicionada com nome que já existe: não cria nada
      if (r._new) { setDupWarn(null); setDupGone(r.name); commit(rowsRef.current.filter((_, i) => i !== idx)); return; }
      // volta ao último nome salvo dessa linha
      const saved = savedRef.current.find((x) => x.id === r.id) || savedRef.current[idx];
      const back = rowsRef.current.map((x, i) => (i === idx ? { ...x, name: isStrings ? (x.orig || saved?.name || "") : (saved?.name || "") } : x));
      setRows(back); rowsRef.current = back;
      setDupWarn(idx);
      return;
    }
    if (isStrings && r.orig !== r.name) {
      if (propsRef.current.onRename && r.orig) propsRef.current.onRename(r.orig, r.name);
      commit(rowsRef.current.map((x, i) => (i === idx ? { ...x, orig: x.name } : x)));
    }
  };
  useEffect(() => () => { rowsRef.current.forEach((_, i) => commitName(i)); }, []);

  const inputRefs = useRef([]);
  const newName = () => { let name = "Nova opção"; let n = 2; while (findDuplicateName(rows, name)) name = `Nova opção ${n++}`; return name; };
  const addRow = () => { const name = newName(); commit([...rows, { id: isStrings ? name : uid(), name, orig: isStrings ? null : undefined, _new: true, ...(reg.colorFlag ? { color: "#8C8177" } : {}) }]); };
  const del = (idx) => {
    const r = rows[idx];
    const used = propsRef.current.usageCount ? propsRef.current.usageCount(r.orig) : 0;
    if (used > 0) setConfirmDel({ idx, used, name: r.name });
    else doDelete(idx);
  };
  const doDelete = (idx) => {
    const r = rows[idx];
    if (propsRef.current.onDeleteItem) propsRef.current.onDeleteItem(r.orig);
    commit(rows.filter((_, i) => i !== idx));
    setConfirmDel(null);
  };

  return (
    <Modal size="small" title={reg.label} onClose={onClose}>
      <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
        <p className="cr-sub" style={{ margin: 0 }}>↑ ↓ mover · lápis renomear · lixeira excluir · salvo automaticamente</p>
        <button className="cr-btn primary" onClick={addRow}><Plus size={13} /> Adicionar nova opção</button>
      </div>
      {rows.length === 0 && <p className="cr-empty">Nenhuma opção. Clique em "Adicionar nova opção".</p>}
      {dupGone && <p role="alert" className="cr-sub" style={{ margin: "0 0 8px", color: "#A1493C", fontSize: 12.5 }}>{dupMessage} "{dupGone.trim()}" não foi adicionado de novo.</p>}
      {rows.map((r, i) => (
        <div className="cr-row" key={r.id + "-" + i} style={{ marginBottom: 6, flexWrap: "nowrap" }}>
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={i === 0} onClick={() => commit(moveItem(rows, i, -1))}>↑</button>
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={i === rows.length - 1} onClick={() => commit(moveItem(rows, i, 1))}>↓</button>
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} title="Renomear" onClick={() => inputRefs.current[i] && inputRefs.current[i].focus()}><Pencil size={13} /></button>
          {reg.colorFlag && (
            <input type="color" title="Cor" value={r.color || itemColor(listKey, r.id)} onChange={(e) => commit(rows.map((x, k) => (k === i ? { ...x, color: e.target.value } : x)))}
              style={{ width: 34, height: 34, border: "none", background: "none", padding: 0, flexShrink: 0 }} />
          )}
          <input className="cr-input" value={r.name} ref={(el) => { inputRefs.current[i] = el; }}
            aria-invalid={dupWarn === i} aria-describedby={dupWarn === i ? `dup-warn-${i}` : undefined}
            onChange={(e) => {
              const next = rows.map((x, k) => (k === i ? { ...x, name: e.target.value } : x));
              const dup = findDuplicateName(rows, e.target.value, i);
              setDupWarn(dup ? i : null);
              if (isStrings || dup) { setRows(next); rowsRef.current = next; } else commit(next);
            }}
            onBlur={() => commitName(i)} />
          {reg.closedFlag && (
            <label className="cr-chip" style={{ cursor: "pointer", whiteSpace: "nowrap" }} title="Marque se este status significa que o item terminou">
              <input type="checkbox" checked={!!r.closed} onChange={() => commit(rows.map((x, k) => (k === i ? { ...x, closed: !x.closed } : x)))} style={{ marginRight: 4 }} />
              {reg.flagLabel || "encerra"}
            </label>
          )}
          <button className="cr-btn ghost danger" onClick={() => del(i)}><Trash2 size={13} /></button>
        </div>
      )).flatMap((row, i) => (dupWarn === i ? [row, <p key={`dup-${i}`} id={`dup-warn-${i}`} role="alert" className="cr-sub" style={{ margin: "-2px 0 8px", color: "#A1493C", fontSize: 12.5 }}>{dupMessage} Escolha outro nome.</p>] : [row]))}
      <button className="cr-btn" onClick={addRow}><Plus size={13} /> Adicionar nova opção</button>
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
      {confirmDel && (
        <ConfirmModal title="Excluir opção" confirmLabel="Excluir"
          message={`"${confirmDel.name}" está sendo usada em ${confirmDel.used} item(ns). Eles continuam salvos, só ficam sem essa classificação.`}
          onConfirm={() => doDelete(confirmDel.idx)} onCancel={() => setConfirmDel(null)} />
      )}
    </Modal>
  );
}

function ProcedureSectionsManager({ items, beauty, setBeauty, setItems, initialTarget, onClose }) {
  const [rows, setRows] = useState(() => items.map((item) => ({ ...item })));
  const [editingId, setEditingId] = useState(initialTarget?.action === "edit" ? initialTarget.sectionId : null);
  const [confirmDel, setConfirmDel] = useState(null);
  const inputRefs = useRef([]);
  const usedBy = (id) => beauty.filter((item) => inferProcStatus(item) === id).length;
  const commit = (next) => {
    setRows(next);
    setItems(next);
  };

  useEffect(() => {
    if (initialTarget?.action !== "delete") return;
    const index = rows.findIndex((item) => item.id === initialTarget.sectionId);
    if (index >= 0) setConfirmDel(index);
  }, []);

  const add = () => {
    const item = { id: `proc-${uid()}`, name: "Novo título" };
    commit([...rows, item]);
    setEditingId(item.id);
    requestAnimationFrame(() => inputRefs.current[rows.length]?.focus());
  };
  const rename = (id, name) => commit(rows.map((item) => item.id === id ? { ...item, name } : item));
  const deleteSection = (mode, destination = "") => {
    const item = rows[confirmDel];
    if (!item) return;
    if (mode === "migrate") {
      setBeauty(beauty.map((procedure) => inferProcStatus(procedure) === item.id
        ? { ...procedure, procStatus: destination }
        : procedure));
    } else if (mode === "delete") {
      setBeauty(beauty.filter((procedure) => inferProcStatus(procedure) !== item.id));
    }
    commit(rows.filter((_, index) => index !== confirmDel));
    setConfirmDel(null);
  };

  const deleting = confirmDel === null ? null : rows[confirmDel];
  const itemCount = deleting ? usedBy(deleting.id) : 0;
  const [destination, setDestination] = useState("");
  useEffect(() => {
    const options = rows.filter((item) => item.id !== deleting?.id);
    if (!options.some((item) => item.id === destination)) setDestination(options[0]?.id || "");
  }, [deleting, rows, destination]);

  return (
    <Modal title="Gerenciar títulos" onClose={onClose}>
      <p className="cr-sub" style={{ marginTop: 0 }}>Os procedimentos são agrupados abaixo do título correspondente. Alterações salvas automaticamente.</p>
      {rows.map((item, index) => (
        <div className="cr-row section-manager-row" key={item.id} style={{ marginBottom: 8, flexWrap: "nowrap" }}>
          <button type="button" className="cr-btn ghost" aria-label={`Mover ${item.name} para cima`} disabled={index === 0}
            onClick={() => commit(moveItem(rows, index, -1))}>↑</button>
          <button type="button" className="cr-btn ghost" aria-label={`Mover ${item.name} para baixo`} disabled={index === rows.length - 1}
            onClick={() => commit(moveItem(rows, index, 1))}>↓</button>
          <button type="button" className="cr-btn ghost" title="Renomear título" aria-label={`Renomear ${item.name}`}
            onClick={() => { setEditingId(item.id); inputRefs.current[index]?.focus(); }}><Pencil size={13} /></button>
          <input ref={(element) => { inputRefs.current[index] = element; }} className="cr-input" value={item.name}
            readOnly={editingId !== item.id} aria-label={`Título ${item.name}`}
            onChange={(event) => rename(item.id, event.target.value)}
            onBlur={() => setEditingId(null)}
            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
          <button type="button" className="cr-btn ghost danger" title="Excluir título" aria-label={`Excluir ${item.name}`}
            onClick={() => setConfirmDel(index)}><Trash2 size={13} /></button>
        </div>
      ))}
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 14, flexWrap: "wrap" }}>
        <button className="cr-btn" onClick={add}><Plus size={13} /> Novo título</button>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
      {deleting && itemCount > 0 && (
        <Modal size="small" title={`Excluir "${deleting.name}"?`} onClose={() => setConfirmDel(null)}>
          <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>
            Este título contém {itemCount} procedimento(s). Você pode movê-los para outro título ou excluir os cards junto.
          </p>
          {rows.filter((item) => item.id !== deleting.id).length > 0 && (
            <div className="cr-field">
              <label className="cr-label">Mover os procedimentos para</label>
              <select className="cr-select" value={destination} onChange={(event) => setDestination(event.target.value)}>
                {rows.filter((item) => item.id !== deleting.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
          )}
          <div className="cr-row" style={{ justifyContent: "flex-end", flexWrap: "wrap" }}>
            <button className="cr-btn" onClick={() => setConfirmDel(null)}>Cancelar</button>
            {destination && <button className="cr-btn primary" onClick={() => deleteSection("migrate", destination)}>Mover cards e excluir título</button>}
            <button className="cr-btn danger" onClick={() => deleteSection("delete")}>Excluir cards e título</button>
          </div>
        </Modal>
      )}
      {deleting && itemCount === 0 && (
        <ConfirmModal title="Excluir título" message={`Excluir "${deleting.name}"?`}
          onConfirm={() => deleteSection()} onCancel={() => setConfirmDel(null)} />
      )}
    </Modal>
  );
}

function WishlistStatusManager({ items, setItems, shopping, setShopping, onClose }) {
  const [rows, setRows] = useState(() => items.map((item) => ({ ...item })));
  const [confirmDel, setConfirmDel] = useState(null);
  const [destination, setDestination] = useState("");
  const [editingId, setEditingId] = useState(null);
  const inputRefs = useRef([]);
  const usage = (id) => shopping.filter((item) => inferShoppingKind(item) === "desejo" && item.status === id).length;
  const commit = (next) => {
    setRows(next);
    setItems(next);
  };
  const add = () => {
    const item = { id: `wish-${uid()}`, name: "Novo status", closed: false };
    commit([...rows, item]);
    setEditingId(item.id);
    requestAnimationFrame(() => inputRefs.current[rows.length]?.focus());
  };
  const remove = (mode) => {
    const item = rows[confirmDel];
    if (!item) return;
    if (mode === "migrate") {
      setShopping(shopping.map((entry) => inferShoppingKind(entry) === "desejo" && entry.status === item.id
        ? { ...entry, status: destination }
        : entry));
    }
    commit(rows.filter((_, index) => index !== confirmDel));
    setConfirmDel(null);
  };
  const deleting = confirmDel === null ? null : rows[confirmDel];
  const used = deleting ? usage(deleting.id) : 0;
  useEffect(() => {
    const options = rows.filter((item) => item.id !== deleting?.id);
    if (!options.some((item) => item.id === destination)) setDestination(options[0]?.id || "");
  }, [deleting, rows, destination]);

  return (
    <Modal title="Gerenciar status da Wishlist" onClose={onClose}>
      <p className="cr-sub" style={{ marginTop: 0 }}>Reordene, renomeie ou atualize os status dos itens.</p>
      {rows.map((item, index) => (
        <div className="cr-row section-manager-row" key={item.id} style={{ marginBottom: 8, flexWrap: "nowrap" }}>
          <button type="button" className="cr-btn ghost" aria-label={`Mover ${item.name} para cima`} disabled={index === 0}
            onClick={() => commit(moveItem(rows, index, -1))}>↑</button>
          <button type="button" className="cr-btn ghost" aria-label={`Mover ${item.name} para baixo`} disabled={index === rows.length - 1}
            onClick={() => commit(moveItem(rows, index, 1))}>↓</button>
          <button type="button" className="cr-btn ghost" title="Renomear status" aria-label={`Renomear ${item.name}`}
            onClick={() => { setEditingId(item.id); inputRefs.current[index]?.focus(); }}><Pencil size={13} /></button>
          <input ref={(element) => { inputRefs.current[index] = element; }} className="cr-input" value={item.name}
            readOnly={editingId !== item.id} aria-label={`Status ${item.name}`}
            onChange={(event) => commit(rows.map((entry) => entry.id === item.id ? { ...entry, name: event.target.value } : entry))}
            onBlur={() => setEditingId(null)}
            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
          <label className="cr-chip" style={{ whiteSpace: "nowrap", cursor: "pointer" }}>
            <input type="checkbox" checked={!!item.closed} onChange={() => commit(rows.map((entry) => entry.id === item.id ? { ...entry, closed: !entry.closed } : entry))} />
            Finalizado
          </label>
          <button type="button" className="cr-btn ghost danger" title="Excluir status" aria-label={`Excluir ${item.name}`}
            onClick={() => setConfirmDel(index)}><Trash2 size={13} /></button>
        </div>
      ))}
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 14, flexWrap: "wrap" }}>
        <button className="cr-btn" onClick={add}><Plus size={13} /> Adicionar status</button>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
      {deleting && (
        <Modal size="small" title={`Excluir "${deleting.name}"?`} onClose={() => setConfirmDel(null)}>
          <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>
            {used > 0
              ? `Este status está em uso por ${used} item(ns). Escolha outro status para migrá-los.`
              : "Confirme a exclusão deste status."}
          </p>
          {used > 0 && (
            <div className="cr-field">
              <label className="cr-label">Migrar itens para</label>
              <select className="cr-select" value={destination} onChange={(event) => setDestination(event.target.value)}>
                {rows.filter((item) => item.id !== deleting.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
          )}
          <div className="cr-row" style={{ justifyContent: "flex-end", flexWrap: "wrap" }}>
            <button className="cr-btn" onClick={() => setConfirmDel(null)}>Cancelar</button>
            <button className="cr-btn primary" onClick={() => remove(used > 0 ? "migrate" : "delete")}
              disabled={used > 0 && !destination}>Excluir status{used > 0 ? " e migrar itens" : ""}</button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}

function PriceBandsManager({ bands, setBands, onClose }) {
  return (
    <Modal size="small" title="Faixas de preço" onClose={onClose}>
      <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
        <p className="cr-sub" style={{ margin: 0 }}>Cada faixa vai até o valor indicado (a última pode ficar em branco: "acima de"). Salvo automaticamente.</p>
        <button className="cr-btn primary" onClick={() => setBands([...bands, { id: uid(), name: "Nova faixa", max: 0 }])}><Plus size={13} /> Adicionar nova faixa</button>
      </div>
      {bands.map((b, i) => (
        <div className="cr-row" key={b.id} style={{ marginBottom: 6, flexWrap: "nowrap" }}>
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={i === 0} onClick={() => setBands(moveItem(bands, i, -1))}>↑</button>
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={i === bands.length - 1} onClick={() => setBands(moveItem(bands, i, 1))}>↓</button>
          <input className="cr-input" value={b.name} onChange={(e) => setBands(bands.map((x) => x.id === b.id ? { ...x, name: e.target.value } : x))} />
          <input type="number" className="cr-input" style={{ maxWidth: 110 }} placeholder="até R$" value={b.max === null || b.max === undefined ? "" : b.max}
            onChange={(e) => setBands(bands.map((x) => x.id === b.id ? { ...x, max: e.target.value === "" ? null : Number(e.target.value) } : x))} />
          <button className="cr-btn ghost danger" onClick={() => setBands(bands.filter((x) => x.id !== b.id))}><Trash2 size={13} /></button>
        </div>
      ))}
      <button className="cr-btn" onClick={() => setBands([...bands, { id: uid(), name: "Nova faixa", max: 0 }])}><Plus size={13} /> Adicionar nova faixa</button>
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
    </Modal>
  );
}

function AreaManagerModal({ areas, setAreas, usageCount, onClose }) {
  const [confirmDel, setConfirmDel] = useState(null);
  return (
    <Modal size="small" title="Áreas da vida" onClose={onClose}>
      <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
        <p className="cr-sub" style={{ margin: 0 }}>↑ ↓ mover · nome editável · cor · lixeira excluir · salvo automaticamente</p>
        <button className="cr-btn primary" onClick={() => setAreas([...areas, { id: uid(), name: "Nova área", color: "#C9A57E" }])}><Plus size={13} /> Adicionar nova área</button>
      </div>
      {areas.map((a, i) => (
        <div className="cr-row" key={a.id} style={{ marginBottom: 6, flexWrap: "nowrap" }}>
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={i === 0} onClick={() => setAreas(moveItem(areas, i, -1))}>↑</button>
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={i === areas.length - 1} onClick={() => setAreas(moveItem(areas, i, 1))}>↓</button>
          <input type="color" value={a.color || "#C9A57E"} onChange={(e) => setAreas(areas.map((x) => x.id === a.id ? { ...x, color: e.target.value } : x))} style={{ width: 34, height: 34, border: "none", background: "none", padding: 0 }} />
          <input className="cr-input" value={a.name} onChange={(e) => setAreas(areas.map((x) => x.id === a.id ? { ...x, name: e.target.value } : x))} />
          <button className="cr-btn ghost danger" onClick={() => { const n = usageCount(a.id); n > 0 ? setConfirmDel({ a, n }) : setAreas(areas.filter((x) => x.id !== a.id)); }}><Trash2 size={13} /></button>
        </div>
      ))}
      <button className="cr-btn" onClick={() => setAreas([...areas, { id: uid(), name: "Nova área", color: "#C9A57E" }])}><Plus size={13} /> Adicionar nova área</button>
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
      {confirmDel && (
        <ConfirmModal title="Excluir área" message={`"${confirmDel.a.name}" está em ${confirmDel.n} item(ns). Eles continuam salvos, só ficam sem essa área.`}
          onConfirm={() => { setAreas(areas.filter((x) => x.id !== confirmDel.a.id)); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
      )}
    </Modal>
  );
}


// Abre um link externo com um plano B: se o navegador/ambiente bloquear a
// abertura em nova aba (comum em previews restritos), copia o link e avisa,
// em vez de o clique simplesmente não fazer nada.
function openExternalLink(url) {
  if (!url) { notify("Esse item ainda não tem um link cadastrado."); return; }
  let win = null;
  try {
    win = window.open(url, "_blank", "noopener,noreferrer");
  } catch (e) {
    win = null;
  }
  if (!win || win.closed || typeof win.closed === "undefined") {
    const done = () => notify("Não consegui abrir automaticamente. O link foi copiado; cole-o em uma nova aba.");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => {
        notify("Não consegui abrir nem copiar automaticamente. Copie o link manualmente.");
      });
    } else {
      notify("Não consegui abrir automaticamente. Copie o link manualmente.");
    }
  }
}

/* ---------------------------------------------------------------------- */
/* DEFAULTS (dados de demonstração — claramente marcados e removíveis)    */
/* ---------------------------------------------------------------------- */

const DEFAULT_AREAS = [];
const DEFAULT_TASKS = [];
const DEFAULT_GOALS = [];
const DEFAULT_HABITS = [];
const DEFAULT_FINANCE = [];
const DEFAULT_NOTES = [];
const DEFAULT_APPS = [];
const DEFAULT_STUDY = [];
const DEFAULT_CAREER = [];
const DEFAULT_ROUTINES = [];
const DEFAULT_BEAUTY = [];
const DEFAULT_VISION = [];
const DEFAULT_JOURNAL = [];
const DEFAULT_SHOPPING = [];
const DEFAULT_HOUSE = [];

const DEFAULT_HOBBIES = [];
const DEFAULT_PERSONALDEV = [];

const DEFAULT_SELFCARE = [];

const DEFAULT_ACCOUNTS = [];
const DEFAULT_CARDS = [];

const DEFAULT_WIDGETS = [
  { id: "panorama", label: "Panorama geral (panda)", visible: true },
  { id: "stats", label: "Indicadores rápidos", visible: true },
  { id: "focus", label: "Foco de hoje", visible: true },
  { id: "overdue", label: "Atrasadas", visible: true },
  { id: "weekCalendar", label: "Google Agenda", visible: true },
  { id: "musicPlayer", label: "Player de música", visible: true },
  { id: "upcoming", label: "Próximos prazos", visible: true },
  { id: "goals", label: "Metas ativas", visible: true },
  { id: "financeCategory", label: "Gastos por categoria", visible: true },
  { id: "wheelOfLife", label: "Roda da Vida", visible: true },
  { id: "financeChart", label: "Gráfico de Finanças", visible: true },
  { id: "training", label: "Treino da semana", visible: true },
  { id: "habits", label: "Hábitos de hoje", visible: false },
  { id: "distribution", label: "Distribuição por área", visible: false },
];

// Garante que widgets novos criados em atualizações futuras apareçam também
// para quem já tinha uma lista de widgets salva antes deles existirem.
// Ordem pedida (7ª rodada): os blocos citados ocupam, nesta sequência, os lugares que já eram deles,
// e "Metas ativas" vai para o fim. Os demais blocos ficam exatamente onde estavam.
const DASHBOARD_ORDER_V7 = ["weekCalendar", "focus", "upcoming", "training", "wheelOfLife", "financeCategory", "financeChart", "goals"];
function applyDashboardOrderV7(list) {
  const byId = new Map(list.map((w) => [w.id, w]));
  const wanted = DASHBOARD_ORDER_V7.filter((id) => byId.has(id));
  const rest = list.filter((w) => !wanted.includes(w.id));
  // lugares dos citados (menos o de Metas, que vai para o fim)
  const slots = list.map((w, i) => (wanted.includes(w.id) ? i : -1)).filter((i) => i >= 0);
  const result = [];
  let r = 0; let k = 0;
  for (let i = 0; i < list.length; i += 1) {
    if (slots.includes(i) && k < wanted.length - (byId.has("goals") ? 1 : 0)) { result.push(byId.get(wanted[k])); k += 1; }
    else if (!slots.includes(i) && r < rest.length) { result.push(rest[r]); r += 1; }
  }
  while (r < rest.length) { result.push(rest[r]); r += 1; }
  while (k < wanted.length - (byId.has("goals") ? 1 : 0)) { result.push(byId.get(wanted[k])); k += 1; }
  if (byId.has("goals")) result.push(byId.get("goals"));
  return result;
}

function reconcileWidgets(saved) {
  const list = (saved && saved.length ? saved.filter((widget) => widget.id !== "agenda") : DEFAULT_WIDGETS)
    .map((widget) => widget.id === "musicPlayer"
      ? { ...widget, label: "Player de música" }
      : widget.id === "weekCalendar" ? { ...widget, label: "Google Agenda" } : widget);
  const savedIds = new Set(list.map((w) => w.id));
  const missing = DEFAULT_WIDGETS.filter((w) => !savedIds.has(w.id));
  return missing.length ? [...list, ...missing] : list;
}

const DEFAULT_INVESTMENT_CATEGORIES = [
  { id: "geral", name: "Investimentos gerais" },
  { id: "casa", name: "Investimento para minha casa" },
  { id: "apartamento", name: "Investimento para meu apartamento" },
  { id: "reserva", name: "Reserva para o futuro" },
  { id: "pessoais", name: "Investimentos pessoais" },
];

// Número da versão que aparece no rodapé do menu (para saber se o arquivo aberto é o mais recente)
const APP_BUILD = "versão 11";

const DEFAULT_SETTINGS = {
  name: "",
  greeting: "Bem-vinda de volta",
  theme: { clay: "#7A1712", rose: "#591208", sage: "#6E534A" },
  dashboardWidgets: DEFAULT_WIDGETS,
  paymentMethods: ["Débito", "Crédito", "Pix", "Dinheiro", "Transferência", "Boleto", "Outro"],
  financeCategories: ["Alimentação", "Transporte", "Beleza", "Estudos", "Lazer", "Moradia", "Saúde", "Assinaturas", "Outros"],
  financePlan: { grossSalary: "", extraIncome: "", deductions: "", netSalary: "", payday: "5", allocations: [] },
  wheelChartType: "radar",
  investmentCategories: DEFAULT_INVESTMENT_CATEGORIES,
  pageNames: {},
};

const STRUCTURE_MIGRATION_FLAG_KEY = "central:structure-migration-v1";
const PROC_WISHLIST_MIGRATION_FLAG_KEY = "central:proc-wishlist-migration-v1";
const PERSONALDEV_MIGRATION_FLAG_KEY = "central:personaldev-migration-v1";
const AGENDA_IMPORT_FLAG_KEY = "central:agenda-completa-v3";
const SHOPPING_LIST_FLAG_KEY = "central:lista-compras-1226";
const GIFTS_SEED_FLAG_KEY = "central:presentes-ele-wishlist-v2";
const FITNESS_GOALS_FLAG_KEY = "central:objetivos-treino-1226";
const DASHBOARD_LAYOUT_V2_FLAG_KEY = "central:dashboard-layout-v2";

const BEAUTY_OBJECTIVES_MIGRATION_FLAG_KEY = "central:beauty-objectives-migration-v1";
const BEAUTY_PRODUCTS_MIGRATION_FLAG_KEY = "central:beauty-products-migration-v1";
const BEAUTY_HISTORY_FORMAT_FLAG_KEY = "central:beauty-history-format-v1";
const NOTES_PAGE_REMOVED_FLAG_KEY = "central:notes-page-removed-v1";

// Move as metas da "Roda da Vida" (autoavaliação) de Metas para a nova aba Desenvolvimento Pessoal
function migrateWheelOfLifeToPersonalDev(goals, personaldev) {
  const remaining = [];
  const moved = [];
  const existingCriterios = new Set(personaldev.map((p) => p.criterio));
  const re = /Autoavaliação \(Roda da Vida\) — (.+) \/ (.+): nota (\d+)\/10/;
  goals.forEach((g) => {
    const match = (g.note || "").match(re);
    if (match) {
      // não duplica se esse critério já está em Desenvolvimento Pessoal
      // (evita sobrescrever notas/edições que a usuária já fez lá)
      if (!existingCriterios.has(g.name)) {
        moved.push({
          id: uid(), criterio: g.name, pilar: match[1].trim(), setor: match[2].trim(),
          score: Number(match[3]), notes: "", link: g.link || "",
        });
      }
    } else {
      remaining.push(g);
    }
  });
  return { goals: remaining, personaldev: [...moved, ...personaldev] };
}

// Move Hobbies / Análise facial-corporal / Atividades relaxantes out of Notas
// into their own modules (Hobbies e Self-Care), sem duplicar e sem perder dados.
function runStructureMigration(notes, hobbies, selfcare) {
  const selfcareTitles = [
    "Análise facial — plano organizado",
    "Análise corporal — plano organizado",
    "Atividades relaxantes (self care)",
  ];
  const remainingNotes = [];
  const newHobbies = [];
  const newSelfcare = [];

  notes.forEach((n) => {
    if (n.title && n.title.startsWith("Ideias de hobbies —")) {
      const category = n.title.replace("Ideias de hobbies —", "").trim();
      const legendMatch = n.content.match(/\(\*[^)]*\)\s*$/);
      const legend = legendMatch ? legendMatch[0] : "";
      const listText = legend ? n.content.slice(0, n.content.length - legend.length) : n.content;
      listText.split(",").map((s) => s.trim()).filter(Boolean).forEach((entry) => {
        const doing = entry.endsWith("*");
        const name = entry.replace(/\*$/, "").trim();
        if (!name) return;
        newHobbies.push({
          id: uid(), name, category, description: "", goal: "", frequency: "", level: "",
          status: doing ? "praticando" : "quero experimentar", progress: doing ? 20 : 0,
          timeSpent: 0, materials: "", cost: 0, link: "", notes: "",
        });
      });
    } else if (selfcareTitles.includes(n.title)) {
      newSelfcare.push({ id: uid(), title: n.title, content: n.content, category: n.area === "saude" ? "corpo" : "bem-estar" });
    } else {
      remainingNotes.push(n);
    }
  });

  return {
    notes: remainingNotes,
    hobbies: [...newHobbies, ...hobbies],
    selfcare: [...newSelfcare, ...selfcare],
  };
}

/* ---------------------------------------------------------------------- */
/* STYLE                                                                   */
/* ---------------------------------------------------------------------- */

const GlobalStyle = () => (
  <style>{`
    .central-root {
      --bg: #F0ECE1;
      --card: #FBF8F2;
      --ink: #211D1A;
      --ink-soft: #8C8177;
      --line: #E2D8C9;
      --rose: #591208;
      --sage: #6E534A;
      --clay: #7A1712;
      font-family: 'Manrope Variable', sans-serif;
      color: var(--ink);
      background: var(--bg);
      height: 100dvh;
      overflow: hidden;
      display: flex;
      width: 100%;
    }
    .central-root * { box-sizing: border-box; }
    .cr-serif { font-family: 'Fraunces Variable', serif; }
    .cr-sidebar {
      width: 220px; flex-shrink: 0; background: var(--card);
      border-right: 1px solid var(--line); padding: 24px 14px;
      display: flex; flex-direction: column; gap: 4px;
      height: 100dvh; overflow-y: auto;
    }
    .cr-navrow { display: flex; align-items: center; gap: 2px; }
    .cr-navrow .cr-navitem { flex: 1; min-width: 0; }
    .cr-navtools { display: flex; gap: 4px; margin: 0 0 8px; }
    .cr-brand { font-size: 20px; padding: 0 10px 20px; letter-spacing: 0.2px; }
    .cr-navitem {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px;
      border-radius: 10px; cursor: pointer; color: var(--ink-soft); font-size: 14.5px;
      border: none; background: transparent; text-align: left; width: 100%;
      transition: background 0.15s, color 0.15s;
    }
    .cr-navitem:hover { background: #F3EDE4; color: var(--ink); }
    .cr-navitem.active { background: #F0DAD3; color: var(--ink); font-weight: 600; }
    .cr-main { flex: 1; min-width: 0; padding: 28px 36px 60px; max-width: 1180px; height: 100dvh; overflow-y: auto; }
    .cr-h1 { font-size: 26px; margin: 0 0 4px; }
    .cr-sub { color: var(--ink-soft); font-size: 14px; margin: 0 0 24px; }
    .cr-card {
      background: var(--card); border: 1px solid var(--line); border-radius: 16px;
      padding: 18px 20px; min-width: 0;
    }
    .cr-personal-card-wide { grid-column: span 2; }
    .cr-grid { display: grid; gap: 16px; }
    .cr-grid > * { min-width: 0; }
    .cr-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .cr-grid-3, .cr-grid-4 { grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr)); }
    .cr-row { display: flex; align-items: center; gap: 10px; }
    .cr-card .cr-row { min-width: 0; max-width: 100%; }
    .cr-card-heading { display: flex; flex-direction: column; align-items: stretch; gap: 8px; min-width: 0; max-width: 100%; }
    .cr-card-heading h3 { width: 100%; min-width: 0; overflow-wrap: break-word; word-break: normal; }
    .cr-card-heading-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 2px; min-width: 0; max-width: 100%; }
    .cr-card-heading-actions .cr-btn { flex: 0 0 auto; }
    .beauty-contact { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 100%; margin-top: 6px; }
    .beauty-contact-names { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; font-size: 13px; color: var(--ink-soft); }
    .beauty-contact .cr-btn { flex-shrink: 0; }
    /* Player e frase formam um conjunto alinhado à esquerda; em telas estreitas a frase desce para baixo do player */
    .dashboard-music { display: flex; align-items: center; justify-content: flex-start; gap: 12px 14px; flex-wrap: wrap; margin-top: 16px; min-width: 0; }
    .dashboard-music-player {
      width: 112px; height: 112px; flex: 0 0 auto; border-radius: 10px;
      background: linear-gradient(145deg, #F0D9CF, #C77B6C); color: #68100D; display: grid; place-items: center;
    }
    .dashboard-music-copy { flex: 1 1 200px; min-width: 0; max-width: 520px; display: flex; justify-content: flex-start; }
    .dashboard-music-copy p { margin: 0; line-height: 1.7; font-weight: 700; text-align: left; overflow-wrap: break-word; }
    @media (max-width: 420px) {
      .dashboard-music-copy { flex-basis: 100%; max-width: 100%; }
    }
    .cr-card-image-placeholder {
      width: calc(100% + 40px); aspect-ratio: 16 / 9; margin: -18px -20px 8px;
      border: 1.5px dashed var(--line); border-radius: 15px 15px 10px 10px;
      background: #FBF8F4; color: var(--ink-soft); display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 4px; cursor: pointer; font: inherit;
    }
    .cr-btn {
      display: inline-flex; align-items: center; gap: 6px; border-radius: 10px;
      padding: 8px 14px; font-size: 13.5px; font-weight: 600; cursor: pointer;
      border: 1px solid var(--line); background: var(--card); color: var(--ink);
    }
    .cr-btn.primary { background: var(--ink); color: #fff; border-color: var(--ink); }
    .cr-btn.ghost { border-color: transparent; background: transparent; padding: 6px 8px; }
    .cr-card .cr-btn.ghost { color: inherit; }
    .cr-btn.danger { color: #a1493c; }
    .cr-btn:hover { opacity: 0.85; }
    .cr-input, .cr-select, .cr-textarea {
      border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px;
      font-size: 13.5px; font-family: inherit; background: #fff; color: var(--ink); width: 100%;
    }
    .cr-textarea { min-height: 70px; resize: vertical; }
    .cr-label { font-size: 12px; color: var(--ink-soft); margin-bottom: 4px; display: block; }
    .cr-chip {
      display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px;
      padding: 3px 9px; border-radius: 100px; background: #F1E4DE; color: var(--ink-soft);
    }
    .cr-progress-track { height: 8px; border-radius: 8px; background: #E6DCCF; overflow: hidden; }
    .cr-progress-fill { height: 100%; border-radius: 8px; background: var(--clay); }
    .cr-list-row {
      display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; padding: 10px 4px;
      min-width: 0; border-bottom: 1px solid var(--line);
    }
    /* quebra só entre palavras: o título nunca encolhe abaixo de ~140px; se não couber, os chips descem */
    .cr-list-title { min-width: min(140px, 100%); flex: 1 1 140px; overflow-wrap: break-word; word-break: normal; }
    .cr-list-row > span { overflow-wrap: break-word; word-break: normal; max-width: 100%; }
    .cr-chip { max-width: 100%; }
    .cr-account-row { display: grid; gap: 8px; padding: 12px 4px; border-bottom: 1px solid var(--line); min-width: 0; }
    .cr-account-row:last-child { border-bottom: none; }
    .cr-account-row-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
    .cr-account-row-head .cr-list-title { font-weight: 600; }
    .cr-account-row-actions { display: flex; gap: 2px; flex-shrink: 0; }
    .cr-account-row-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
    .cr-catchart { display: grid; gap: 12px; min-width: 0; }
    .cr-catchart-types { display: flex; flex-wrap: wrap; gap: 6px; }
    .cr-catchart-types .cr-tabbtn { padding: 5px 12px; font-size: 12.5px; }
    .cr-catchart-body { display: flex; flex-direction: column; align-items: center; gap: 14px; min-width: 0; }
    .cr-catchart-chart { position: relative; min-width: 0; max-width: 100%; display: flex; justify-content: center; }
    .cr-catchart-body.is-bars .cr-catchart-chart { width: 100%; display: block; }
    /* Legenda sempre abaixo do gráfico, centralizada e quebrando linha quando faltar espaço */
    .cr-catchart-legend { list-style: none; margin: 0; padding: 0; width: 100%; min-width: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; }
    .cr-catchart-legend li { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; cursor: default; min-width: 0; max-width: 100%; }
    .cr-catchart-dot { width: 10px; height: 10px; border-radius: 50%; flex: 0 0 auto; }
    .cr-catchart-name { overflow-wrap: anywhere; min-width: 0; }
    .cr-catchart-tip {
      position: absolute; z-index: 5; transform: translate(-50%, calc(-100% - 10px)); pointer-events: none;
      display: grid; gap: 2px; padding: 6px 10px; border-radius: 8px; white-space: nowrap; font-size: 12px; text-align: center;
      background: var(--ink); color: #FFFDF8; box-shadow: 0 6px 18px rgb(33 29 26 / 18%);
    }
    .cr-installment-preview { margin-top: 10px; padding: 12px; border: 1px solid var(--line); border-radius: 10px; background: #FBF8F4; }
    .cr-installment-preview ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 4px; }
    .cr-installment-preview li { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; padding: 4px 6px; border-radius: 8px; }
    .cr-installment-preview li.is-current { background: #F7E9E4; }
    .cr-detail-row.is-active { background: #F7E9E4; }
    .cr-detail-row-wrap { display: flex; align-items: center; gap: 6px; }
    .cr-overdue-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 6px 4px; border-top: 1px solid #F1E2C8; }
    .cr-invoice-preview { margin-top: 6px; padding: 4px 10px 8px; border: 1px dashed #CFC4E0; border-radius: 10px; background: #FAF8FD; }
    .cr-detail-row-wrap > .cr-detail-row { flex: 1; min-width: 0; }
    .is-planned { opacity: 0.78; }
    .is-planned .cr-detail-amount, .cr-list-row.is-planned { font-style: italic; }
    .central-root .cr-effect-btn, .cr-effect-btn { padding: 4px 10px; font-size: 12.5px; min-height: 32px; border-color: #A99BC0; color: #5E4F86; }
    .cr-analysis-bar { width: 100%; border: 0; background: transparent; font: inherit; color: inherit; text-align: left; padding: 2px 0; border-radius: 6px; }
    .cr-analysis-bar:hover, .cr-analysis-bar:focus-visible { background: #F6F1EA; outline: none; }
    .cr-summary-block:disabled { cursor: default; }
    .cr-missing-finance { margin: 8px 0 0; padding: 6px 10px; border: 1px dashed #E8C9A0; border-radius: 12px; background: #FFFBF3; }
    .cr-missing-finance > .cr-btn { color: #96631C; padding: 4px 6px; }
    .cr-proc-finance-summary { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line); display: grid; gap: 4px; }
    .cr-add-row { gap: 8px; flex-wrap: nowrap; }
    .cr-sections-edit { padding: 6px 9px; }
    .cr-sections-editor { margin-top: 14px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); }
    .cr-sections-editor-row { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; }
    .cr-sections-editor-row .cr-input { flex: 1; min-width: 0; }
    .cr-noreturn-toggle { font-size: 12.5px; color: var(--ink-soft); padding: 2px 6px; }
    .cr-noreturn-box { display: grid; gap: 2px; margin: 6px 0; padding: 8px 10px; border-radius: 10px; background: #F6F1EA; font-size: 12.5px; color: var(--ink-soft); }
    .cr-noreturn-box strong { color: #A1493C; font-size: 12px; }
    .cr-noreturn-field { margin: 10px 0 4px; font-size: 12.5px; color: var(--ink-soft); opacity: 0.85; }
    .cr-proc-pick { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; padding: 3px 4px; border-radius: 8px; }
    .cr-proc-pick.is-elsewhere { background: #FBF6EE; }
    .cr-proc-pick-note { border: 0; background: transparent; padding: 0 2px; font: inherit; font-size: 11.5px; color: #96631C; cursor: pointer; text-decoration: underline dotted; }
    .cr-proc-pick-list { flex-basis: 100%; font-size: 11.5px; color: var(--ink-soft); padding-left: 24px; }
    .cr-card-fields-btn { padding: 8px 11px; justify-content: center; }
    .cr-finance-register { margin: 4px 0 14px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; background: #FBF8F4; }
    .cr-place-picker { display: grid; gap: 4px; max-height: 240px; overflow-y: auto; padding: 6px; border: 1px solid var(--line); border-radius: 10px; background: #fff; }
    .cr-place-option { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 2px 4px; border-radius: 8px; }
    .cr-place-option.is-selected { background: #F7E9E4; }
    .cr-place-option label { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; cursor: pointer; font-size: 14px; overflow-wrap: anywhere; }
    .cr-place-option input[type=radio] { min-height: 0; }
    .cr-gcal-badge { display: inline-flex; vertical-align: 0; margin-left: 6px; color: #3F6C9E; }
    .cr-gcal-sessions { margin: 0 0 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; background: #F4F7FB; }
    .cr-gcal-session { display: grid; gap: 1px; padding: 4px 0; font-size: 13px; }
    .cr-gcal-session span { color: var(--ink-soft); font-size: 12px; overflow-wrap: anywhere; }
    .cr-collapse-btn { display: inline-flex; align-items: center; gap: 6px; border: none; background: none; padding: 0; margin: 0; font: inherit; letter-spacing: inherit; text-transform: inherit; color: inherit; cursor: pointer; text-align: left; }
    .cr-collapse-btn:disabled { cursor: default; }
    .cr-collapse-arrow { flex: 0 0 auto; transform: rotate(-90deg); transition: transform .2s ease; }
    .cr-collapse-arrow.is-open { transform: rotate(0deg); }
    @media (prefers-reduced-motion: reduce) { .cr-collapse-arrow { transition: none; } }
    .cr-ward-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(min(170px, 100%), 1fr)); margin-bottom: 16px; }
    .cr-ward-grid.is-picker { grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; max-height: 52vh; overflow-y: auto; padding: 2px; margin: 0; }
    .cr-ward-grid.is-categories { grid-template-columns: repeat(auto-fill, minmax(min(140px, 100%), 1fr)); }
    .cr-ward-head-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; margin-left: auto; }
    .cr-ward-import { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; padding: 2px 0; font: inherit; font-size: 12px; color: var(--ink-soft); cursor: pointer; }
    .cr-ward-import:hover { color: var(--ink); }
    .cr-ward-import:disabled { cursor: default; opacity: 0.7; }
    .cr-career-plans { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .cr-career-plan { margin: 0; border-left: 4px solid var(--line); min-width: 0; }
    .cr-career-plan.is-principal { border-left-color: var(--clay); }
    .cr-career-plan.is-segundo { border-left-color: var(--sage); }
    .cr-career-level { font-size: 10.5px; letter-spacing: 1px; text-transform: uppercase; color: var(--ink-soft); }
    .cr-career-plan-title { font-family: inherit; font-size: 16px; font-weight: 600; margin: 2px 0 0; overflow-wrap: anywhere; display: block; }
    .cr-comms-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 14px; align-items: start; }
    /* Régua de comunicação */
    .cr-rg-seg { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 4px; border-radius: 999px; background: #EFE8DE; }
    .cr-rg-seg button { border: 0; background: transparent; border-radius: 999px; padding: 7px 14px; min-height: 36px; font: inherit; font-size: 13px; color: var(--ink-soft); cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
    .cr-rg-seg button.is-on { background: var(--card); color: var(--ink); font-weight: 600; box-shadow: 0 1px 4px rgb(33 29 26 / 10%); }
    .cr-rg-seg:not(.is-tabs) { flex-wrap: nowrap; }
    .cr-rg-seg.is-tabs { margin-bottom: 16px; border-radius: 14px; }
    @media (max-width: 560px) {
      .cr-rg-options.is-compact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .cr-rg-options.is-compact .cr-rg-option:not(.is-on) .cr-rg-option-hint { display: none; }
      .cr-rg-options.is-compact .cr-rg-option.is-on { grid-column: 1 / -1; }
    }
    .cr-rg-seg.is-tabs button { border-radius: 10px; }
    .cr-rg-hero { text-align: center; display: grid; justify-items: center; gap: 4px; padding: 28px 20px; }
    .cr-rg-hero > svg { color: var(--clay); }
    .cr-rg-hero h2 { margin: 6px 0 0; font-size: 22px; }
    .cr-rg-hero-steps { list-style: none; padding: 0; margin: 14px 0 18px; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 10px; width: 100%; text-align: left; }
    .cr-rg-hero-steps li { display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: #FFFDF9; font-size: 12.5px; color: var(--ink-soft); line-height: 1.45; }
    .cr-rg-hero-steps li .cr-rg-step-num { grid-row: span 2; }
    .cr-rg-hero-steps li strong { color: var(--ink); font-size: 13.5px; }
    .cr-rg-step-num { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: #F7E9E4; color: var(--clay); font-size: 12px; font-weight: 700; flex-shrink: 0; }
    .cr-rg-progress { height: 6px; border-radius: 999px; background: #EFE8DE; overflow: hidden; margin: 14px 0 10px; }
    .cr-rg-progress > div { height: 100%; border-radius: 999px; background: var(--clay); transition: width 0.3s; }
    .cr-rg-event { display: flex; flex-wrap: wrap; gap: 0 12px; align-items: flex-end; }
    .cr-rg-steps { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 12px; scrollbar-width: thin; }
    .cr-rg-step { flex-shrink: 0; display: inline-flex; align-items: center; gap: 7px; border: 1px solid var(--line); background: var(--card); border-radius: 999px; padding: 6px 12px 6px 6px; min-height: 36px; font: inherit; font-size: 13px; color: var(--ink-soft); cursor: pointer; }
    .cr-rg-step.is-active { border-color: var(--clay); color: var(--ink); font-weight: 600; }
    .cr-rg-step.is-done .cr-rg-step-num { background: #E3EBDF; color: #4F6B49; }
    .cr-rg-body { padding: 18px; }
    .cr-rg-tip { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 14px; }
    .cr-rg-tip > svg { color: #B4781F; flex-shrink: 0; margin-top: 2px; }
    .cr-rg-options { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); gap: 8px; margin-bottom: 14px; }
    .cr-rg-option { display: grid; gap: 3px; text-align: left; border: 1px solid var(--line); background: #FFFDF9; border-radius: 12px; padding: 10px 12px; font: inherit; color: inherit; cursor: pointer; min-width: 0; }
    .cr-rg-option.is-on { border-color: var(--clay); background: #F7E9E4; }
    .cr-rg-option-title { font-weight: 600; font-size: 13.5px; display: inline-flex; align-items: center; gap: 5px; }
    .cr-rg-option-hint { font-size: 12px; color: var(--ink-soft); line-height: 1.4; overflow-wrap: anywhere; }
    .cr-rg-two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 0 12px; }
    .cr-rg-details { margin-bottom: 14px; font-size: 13px; }
    .cr-rg-details summary { cursor: pointer; font-weight: 600; padding: 4px 0; }
    .cr-rg-details ul, .cr-rg-tips { margin: 6px 0 0; padding-left: 20px; line-height: 1.55; font-size: 13.5px; }
    .cr-rg-channels { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 10px; }
    .cr-rg-channel { border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; background: #FFFDF9; min-width: 0; }
    .cr-rg-channels.is-guide .cr-rg-channel { background: var(--card); }
    .cr-rg-channel.is-on { border-color: var(--clay); box-shadow: inset 0 0 0 1px var(--clay); }
    .cr-rg-channel-head { display: flex; gap: 10px; align-items: flex-start; }
    .cr-rg-channel-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: #F7E9E4; color: var(--clay); flex-shrink: 0; }
    .cr-rg-channel-name { margin: 0; font-weight: 700; font-size: 14.5px; }
    .cr-rg-channel-what { margin: 2px 0 0; font-size: 12.5px; color: var(--ink-soft); line-height: 1.45; overflow-wrap: anywhere; }
    .cr-rg-channel-match { margin: 8px 0 0; font-size: 12px; font-weight: 600; color: #4F6B49; }
    .cr-rg-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
    .cr-rg-chips .cr-chip { font-size: 11.5px; }
    .cr-rg-more { border: 0; background: none; padding: 6px 0 0; font: inherit; font-size: 12px; color: var(--ink-soft); text-decoration: underline; cursor: pointer; min-height: 28px; }
    .cr-rg-channel-facts { margin: 8px 0 0; display: grid; gap: 4px; font-size: 12.5px; line-height: 1.45; }
    .cr-rg-channel-facts div { display: grid; grid-template-columns: 70px 1fr; gap: 6px; }
    .cr-rg-channel-facts dt { font-weight: 700; color: var(--ink-soft); }
    .cr-rg-channel-facts dd { margin: 0; overflow-wrap: anywhere; }
    .cr-rg-phase { margin-bottom: 12px; }
    .cr-rg-phase-title { margin: 6px 0 6px; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: var(--clay); }
    .cr-rg-touch { display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-top: 1px solid var(--line); }
    .cr-rg-when { flex-shrink: 0; min-width: 52px; text-align: center; padding: 6px 8px; border-radius: 8px; background: #EFE8DE; font-size: 12.5px; font-weight: 700; }
    .cr-rg-touch-main { flex: 1; min-width: 0; display: grid; gap: 6px; }
    .cr-rg-add { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 12px; border-top: 1px dashed var(--line); }
    .cr-rg-add .cr-input { width: auto; min-width: 0; }
    .cr-rg-plan { display: flex; flex-direction: column; }
    .cr-rg-plan > .cr-btn:last-child { align-self: flex-start; margin-top: auto; }
    .cr-rg-guide-top { margin-bottom: 12px; }
    .cr-playbook-head { display: flex; gap: 10px; align-items: center; padding: 14px 16px; border-radius: 16px; background: var(--card); border: 1px solid var(--line); }
    .cr-comms-topic { min-width: 0; }
    .cr-comms-notes { list-style: none; margin: 6px 0 0; padding: 0; }
    .cr-comms-notes li { display: flex; align-items: flex-start; gap: 4px; padding: 6px 0; border-top: 1px solid var(--line); font-size: 13.5px; line-height: 1.45; }
    .cr-comms-notes li > span { flex: 1; min-width: 0; overflow-wrap: anywhere; padding-top: 4px; }
    .cr-comms-notes li .cr-btn { flex-shrink: 0; min-height: 32px; padding: 2px 6px; opacity: 0.55; }
    .cr-career-text { font-size: 13.5px; line-height: 1.5; white-space: pre-wrap; margin: 8px 0 0; overflow-wrap: anywhere; }
    .cr-career-steps { margin: 0; padding-left: 18px; font-size: 13.5px; line-height: 1.5; }
    .cr-career-opp { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-start; padding: 14px 16px; border-bottom: 1px solid var(--line); }
    .cr-career-opp:last-child { border-bottom: none; }
    .cr-career-opp.is-closed { opacity: 0.6; }
    .cr-career-opp-title { font-weight: 600; font-size: 14.5px; overflow-wrap: anywhere; }
    .cr-career-opp-actions { gap: 4px; flex-wrap: wrap; align-items: center; }
    .cr-career-opp-actions .cr-select { width: auto; min-width: 0; max-width: 190px; padding-top: 6px; padding-bottom: 6px; }
    .cr-career-deadline { display: inline-block; margin-top: 6px; font-size: 12px; padding: 3px 9px; border-radius: 100px; background: #EFE8DE; color: var(--ink); }
    .cr-career-deadline.is-urgent { background: #F0DAD3; color: #8A3A2E; font-weight: 600; }
    .cr-career-deadline.is-past { background: transparent; color: var(--ink-soft); border: 1px dashed var(--line); }
    .cr-checklist-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .cr-checklist-card { display: flex; flex-direction: column; align-items: stretch; text-align: left; margin: 0; cursor: pointer; font: inherit; color: inherit; }
    .cr-checklist-section { margin-bottom: 12px; }
    .cr-checklist-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; background: none; border: none; padding: 0 0 6px; font: inherit; font-weight: 600; font-size: 14.5px; color: var(--ink); cursor: pointer; text-align: left; }
    .cr-care-symbol { flex: 0 0 auto; }
    .cr-ward-pic-wrap { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 0 0 auto; }
    .cr-ward-adjust-btn { background: none; border: none; font: inherit; font-size: 12px; color: var(--ink-soft); text-decoration: underline; cursor: pointer; padding: 2px 4px; }
    .cr-ward-adjust { max-width: 280px; margin: 0 auto 12px; }
    .cr-ward-chip .cr-care-symbol { margin: -2px 0; }
    .cr-ward-care { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 10px; }
    .cr-ward-care-item { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; font-size: 11.5px; color: var(--ink-soft); line-height: 1.25; }
    .cr-ward-care-item .cr-care-symbol { color: var(--ink); }
    .cr-ward-shoplink { width: 100%; justify-content: center; margin-top: 10px; }
    .cr-ward-card { position: relative; min-width: 0; }
    .cr-ward-card-foot { display: flex; align-items: flex-start; justify-content: space-between; gap: 4px; margin-top: 6px; min-width: 0; }
    .cr-ward-card-info { display: flex; flex-direction: column; align-items: flex-start; gap: 0; min-width: 0; flex: 1; padding-top: 6px; }
    .cr-ward-card-store { font-size: 13px; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
    .cr-ward-card-link { display: inline-flex; align-items: center; gap: 4px; border: 0; background: none; padding: 2px 0; min-height: 28px; font: inherit; font-size: 12px; color: var(--ink-soft); text-decoration: underline; cursor: pointer; }
    .cr-ward-card-actions { display: flex; gap: 0; flex-shrink: 0; }
    .cr-ward-card-actions .cr-btn { justify-content: center; min-height: 36px; min-width: 36px; padding: 4px; }
    .cr-ward-card-open, .cr-ward-cat, .cr-ward-album, .cr-ward-look-card {
      display: flex; flex-direction: column; align-items: stretch; gap: 3px; width: 100%; min-width: 0; padding: 0; border: none;
      background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; position: relative;
    }
    .cr-ward-photo { width: 100%; aspect-ratio: 4 / 5; object-fit: contain; border-radius: 14px; background: #FFFFFF; border: 1px solid var(--line); padding: 8%; box-sizing: border-box; display: block; }
    .cr-ward-photo.is-empty { padding: 0; display: grid; place-items: center; color: var(--ink-soft); border: 1px dashed var(--line); }
    .cr-ward-photo.is-contain { object-fit: contain; aspect-ratio: auto; background: transparent; border: none; padding: 0; border-radius: 6px; }
    .cr-ward-photo.is-contain.is-empty { aspect-ratio: 4 / 5; background: #EFE8DE; }
    .cr-ward-card.is-selected .cr-ward-photo, .cr-ward-look-card.is-selected .cr-look-canvas { outline: 3px solid var(--clay); outline-offset: -3px; }
    .cr-ward-card.is-elsewhere .cr-ward-photo { opacity: 0.45; }
    .cr-fold-head { display: flex; align-items: center; gap: 10px; width: 100%; padding: 14px 18px; cursor: pointer; font: inherit; color: inherit; text-align: left; }
    .cr-tx-day + .cr-tx-day { margin-top: 14px; }
    .cr-tx-dayhead { display: flex; justify-content: space-between; font-size: 12.5px; font-weight: 600; color: var(--ink-soft); text-transform: capitalize; padding: 0 2px 6px; border-bottom: 1px solid var(--line); }
    .cr-tx-line { display: flex; align-items: center; gap: 10px; padding: 9px 2px; border-bottom: 1px solid var(--line); }
    .cr-tx-line:last-child { border-bottom: 0; }
    .cr-tx-line.is-planned { opacity: 0.75; }
    .cr-tx-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .cr-tx-desc { font-weight: 600; font-size: 14px; overflow-wrap: anywhere; }
    .cr-tx-meta { font-size: 12px; color: var(--ink-soft); display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .cr-tx-status { font-size: 11px; padding: 1px 8px; }
    .cr-tx-amount { font-weight: 700; font-size: 14px; white-space: nowrap; }
    .cr-tx-actions { display: flex; align-items: center; gap: 0; flex-shrink: 0; }
    .cr-tx-actions .cr-btn { min-height: 32px; padding: 4px 6px; }
    .cr-money { position: relative; display: block; min-width: 0; }
    .cr-money > input { width: 100%; padding-left: 38px !important; box-sizing: border-box; }
    .cr-money-prefix { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 14px; color: var(--ink-soft); pointer-events: none; }
    .cr-invest-cheer { font-size: 14.5px; color: #4E7A5A; }
    .cr-invest-bank { font-size: 11px; background: #F2EBE1; color: var(--ink-soft); white-space: nowrap; }
    .cr-task-search { position: relative; flex: 1; max-width: 420px; }
    .cr-task-search > svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--ink-soft); pointer-events: none; }
    .cr-task-search > input { padding-left: 36px !important; width: 100%; box-sizing: border-box; }
    .cr-task-group { margin-bottom: 14px; }
    .cr-task-group-title { display: flex; align-items: center; gap: 8px; margin: 0 0 6px 4px; font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--ink-soft); }
    .cr-task-group-title span { font-weight: 500; background: #EFE8DE; border-radius: 999px; padding: 1px 8px; font-size: 11px; }
    .cr-task-group-title.is-late { color: #A1493C; }
    .cr-task-group-title.is-late span { background: #F6DEDA; }
    .cr-task-card { padding: 4px 14px; }
    .cr-task-item { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
    .cr-task-item:last-child { border-bottom: 0; }
    .cr-task-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; text-align: left; border: 0; background: transparent; padding: 0; font: inherit; color: inherit; cursor: pointer; }
    .cr-task-title { font-size: 14.5px; line-height: 1.3; }
    .cr-task-item.is-done .cr-task-title { text-decoration: line-through; color: var(--ink-soft); }
    .cr-task-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12px; color: var(--ink-soft); }
    .cr-task-area { display: inline-flex; align-items: center; gap: 5px; }
    .cr-task-area i { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
    .cr-task-actions { display: flex; gap: 2px; flex-shrink: 0; }
    .cr-task-actions .cr-btn { padding: 4px 6px; }
    .cr-notice { display: flex; gap: 12px; padding: 14px 16px; margin-bottom: 12px; border-radius: 16px; border: 1px solid var(--line); background: #FBF8F3; }
    .cr-notice.is-alert { background: #FCF3F0; border-color: #EDCFC6; }
    .cr-notice-icon { flex-shrink: 0; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: #EFE6DA; color: #7A6A58; }
    .cr-notice.is-alert .cr-notice-icon { background: #F5DCD4; color: #A1493C; }
    .cr-notice-body { flex: 1; min-width: 0; }
    .cr-notice-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 32px; }
    .cr-notice-head h3 { margin: 0; font-size: 15px; }
    .cr-notice.is-alert .cr-notice-head h3 { color: #A1493C; }
    .cr-notice-close { border: 0; background: transparent; color: var(--ink-soft); cursor: pointer; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; }
    .cr-notice-close:hover { background: #EFE6DA; }
    .cr-notice-sub { margin: 0 0 4px; font-size: 12.5px; color: var(--ink-soft); }
    .cr-notice-group { margin-top: 8px; }
    .cr-notice-label { margin: 0 0 2px; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; color: var(--ink-soft); }
    .cr-notice-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 6px 0; border-top: 1px solid var(--line); font-size: 13.5px; }
    .cr-notice-row > span:first-child { display: flex; flex-direction: column; min-width: 0; }
    .cr-notice-row small { font-size: 12px; color: var(--ink-soft); }
    .cr-notice-value { white-space: nowrap; font-weight: 600; }
    .cr-notice-alert { display: flex; gap: 8px; align-items: baseline; padding: 4px 0; font-size: 14px; }
    .cr-notice-dot { flex-shrink: 0; width: 7px; height: 7px; border-radius: 50%; background: #C9A27A; transform: translateY(-1px); }
    .cr-notice-alert.is-high { color: #A1493C; }
    .cr-notice-alert.is-high .cr-notice-dot { background: #A1493C; }
    .cr-panda-info { position: absolute; top: 10px; right: 10px; width: 28px; height: 28px; border-radius: 50%; border: 0; background: transparent; color: var(--ink-soft); cursor: pointer; display: grid; place-items: center; }
    .cr-panda-info:hover { background: #F2EBE1; color: var(--ink); }
    .cr-month-top { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 12px; }
    .cr-month-top .cr-summary-value { font-size: 24px; }
    @media (max-width: 640px) { .cr-month-top { grid-template-columns: 1fr; } .cr-tx-line { flex-wrap: wrap; } .cr-tx-actions { margin-left: auto; } }
    .cr-ward-elsewhere { display: block; margin-top: 4px; font-size: 11.5px; line-height: 1.3; color: var(--ink-soft); overflow-wrap: anywhere; }
    .cr-ward-card-title { font-size: 13.5px; font-weight: 600; margin-top: 4px; overflow-wrap: anywhere; }
    .cr-ward-card-sub { font-size: 12px; color: var(--ink-soft); overflow-wrap: anywhere; }
    .cr-ward-fav, .cr-ward-check {
      position: absolute; top: 8px; right: 8px; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center;
      border: none; background: rgba(251, 248, 242, 0.92); color: var(--ink); cursor: pointer; box-shadow: 0 1px 4px rgba(0,0,0,0.12);
    }
    .cr-ward-fav.is-on { color: var(--clay); }
    .cr-ward-check { background: var(--clay); color: #fff; cursor: default; pointer-events: none; }
    .cr-ward-label { display: block; font-size: 11px; letter-spacing: 1.2px; text-transform: uppercase; color: var(--ink-soft); margin-bottom: 6px; font-weight: 600; }
    .cr-ward-label span { text-transform: none; letter-spacing: 0; font-weight: 400; }
    .cr-ward-chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .cr-ward-chip {
      display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: #fff; color: var(--ink);
      border-radius: 100px; padding: 6px 12px; font-size: 13px; cursor: pointer; font-family: inherit; min-height: 34px;
    }
    .cr-ward-chip.is-on { background: var(--ink); color: #fff; border-color: var(--ink); }
    .cr-ward-swatch { width: 14px; height: 14px; border-radius: 50%; border: 1px solid rgba(0,0,0,0.15); flex: 0 0 auto; }
    .cr-ward-pics { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
    .cr-ward-pic { position: relative; width: 84px; height: 105px; border-radius: 10px; overflow: hidden; background: #FFFFFF; padding: 0; border: 2px solid transparent; flex: 0 0 auto; }
    .cr-ward-pic.is-on { border-color: var(--clay); }
    .cr-ward-pic img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .cr-ward-pic > button { position: absolute; top: 4px; right: 4px; width: 24px; height: 24px; border-radius: 50%; border: none; background: rgba(33,29,26,0.75); color: #fff; display: grid; place-items: center; cursor: pointer; padding: 0; }
    .cr-ward-pic.is-look { width: 110px; height: auto; background: none; display: flex; flex-direction: column; gap: 2px; font-size: 12px; }
    .cr-ward-pics.is-day .cr-ward-pic { width: 110px; height: 138px; }
    .cr-ward-pics.is-day .cr-ward-pic.is-look { height: auto; }
    .cr-ward-search { position: relative; flex: 1 1 220px; min-width: 0; }
    .cr-ward-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--ink-soft); }
    .cr-ward-search .cr-input { padding-left: 34px; border-radius: 100px; min-height: 40px; }
    .cr-ward-wide { width: 100%; justify-content: center; min-height: 44px; border-radius: 100px; margin-top: 6px; }
    .cr-ward-cat { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 10px; }
    .cr-ward-cat.is-empty { opacity: 0.6; }
    .cr-ward-cat-cover { display: grid; place-items: center; aspect-ratio: 1; border-radius: 10px; overflow: hidden; background: #EFE8DE; color: var(--ink-soft); }
    .cr-ward-cat-cover .cr-ward-photo { aspect-ratio: 1; border-radius: 0; border: none; }
    .cr-ward-album-cover { display: grid; gap: 2px; aspect-ratio: 1; border-radius: 14px; overflow: hidden; background: #EFE8DE; place-items: center; }
    .cr-ward-album-cover.n2, .cr-ward-album-cover.n3, .cr-ward-album-cover.n4 { grid-template-columns: 1fr 1fr; place-items: stretch; }
    .cr-ward-album-cover .cr-ward-photo { aspect-ratio: auto; height: 100%; border-radius: 0; border: none; padding: 6%; }
    .cr-ward-album-cover.n3 > :first-child { grid-row: span 2; }
    .cr-ward-detail { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
    .cr-ward-detail-photo { width: 100%; aspect-ratio: 4 / 5; object-fit: contain; background: #FFFFFF; border: 1px solid var(--line); padding: 6%; box-sizing: border-box; border-radius: 16px; display: grid; place-items: center; }
    .cr-ward-facts { margin: 0; display: grid; gap: 0; }
    .cr-ward-facts > div { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
    .cr-ward-facts dt { color: var(--ink-soft); }
    .cr-ward-facts dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
    .cr-ward-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
    .cr-ward-actions .cr-btn { flex: 1 1 120px; justify-content: center; }
    .cr-look-canvas { position: relative; width: 100%; aspect-ratio: 4 / 5; background: #fff; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; touch-action: none; margin-bottom: 12px; }
    .cr-look-canvas.is-readonly { margin: 0; touch-action: auto; pointer-events: none; }
    .cr-look-item { position: absolute; cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none; }
    .cr-look-item:active { cursor: grabbing; }
    .cr-look-item.is-selected { outline: 2px solid var(--clay); outline-offset: 3px; border-radius: 6px; }
    .cr-look-item .cr-ward-photo { pointer-events: none; }
    .cr-look-canvas { max-width: 520px; margin-left: auto; margin-right: auto; }
    .cr-look-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; max-width: 520px; margin: 0 auto; }
    .cr-look-tools[aria-disabled="true"] { opacity: 0.55; }
    .cr-look-tools input[type=range] { flex: 1; accent-color: var(--clay); }
    .cr-ward-look-card .cr-look-canvas { max-width: none; }
    .cr-ward-cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; margin: 0 auto 14px; max-width: 760px; }
    .cr-ward-cal-head { font-size: 11px; letter-spacing: 1px; color: var(--ink-soft); text-align: center; padding: 4px 0; }
    .cr-ward-day {
      position: relative; aspect-ratio: 3 / 4; min-width: 0; border: 1px solid var(--line); background: var(--card); border-radius: 10px;
      padding: 0; overflow: hidden; cursor: pointer; font: inherit; color: inherit;
    }
    .cr-ward-day.is-out { opacity: 0.4; }
    .cr-ward-day.is-today { border-color: var(--clay); box-shadow: inset 0 0 0 1px var(--clay); }
    .cr-ward-day-num { position: absolute; top: 4px; left: 6px; font-size: 11.5px; font-weight: 600; z-index: 2; }
    .cr-ward-day.is-today .cr-ward-day-num { background: var(--clay); color: #fff; border-radius: 50%; width: 20px; height: 20px; display: grid; place-items: center; left: 4px; top: 3px; }
    .cr-ward-day > img, .cr-ward-day > .cr-look-canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border: none; border-radius: 0; aspect-ratio: auto; max-width: none; }
    .cr-ward-day-more { position: absolute; right: 4px; bottom: 4px; font-size: 10.5px; background: rgba(33,29,26,0.75); color: #fff; border-radius: 100px; padding: 1px 6px; z-index: 2; }
    @media (max-width: 640px) {
      .cr-ward-detail { grid-template-columns: 1fr; gap: 14px; }
      .cr-ward-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .cr-ward-grid.is-picker { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .cr-ward-cal { gap: 3px; }
      .cr-ward-day { border-radius: 7px; }
      .cr-ward-cal-head { font-size: 9.5px; letter-spacing: 0; }
    }
    .cr-star-clear { padding: 2px 8px; min-height: 0; font-size: 12px; color: var(--ink-soft); gap: 3px; margin-left: 4px; }
    .cr-finance-link-badge { display: inline-flex; vertical-align: 1px; margin-left: 6px; color: var(--ink-soft); }
    .cr-proc-alerts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; margin: 14px 0 4px; }
    .cr-proc-alerts.is-empty { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding: 10px 14px; border: 1px dashed var(--line); border-radius: 12px; }
    .cr-proc-alerts-col { min-width: 0; display: grid; gap: 8px; align-content: start; padding: 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); }
    .cr-proc-alerts-col.is-attention { border-color: #E3B5AB; background: #FDF5F1; }
    .cr-proc-alerts-col h3 { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 15px; }
    .cr-proc-alerts-col.is-attention h3 { color: #A1493C; }
    .cr-proc-alert-item {
      display: grid; gap: 3px; width: 100%; min-width: 0; padding: 9px 11px; text-align: left; cursor: pointer; font: inherit; color: var(--ink);
      border: 1px solid var(--line); border-radius: 10px; background: #FBF8F4;
    }
    .cr-proc-alert-item:hover, .cr-proc-alert-item:focus-visible { border-color: var(--ink); outline: none; }
    .cr-proc-alert-item.is-soon { background: #F7E9E4; border-color: #D9A698; }
    .cr-proc-alert-item.is-book { background: #FFFDF8; border-color: #E8C9A0; border-left: 4px solid #D99A2B; }
    .cr-proc-alert-item.is-late { border-left-color: #A1493C; }
    .cr-proc-alert-name { font-weight: 700; font-size: 14px; overflow-wrap: anywhere; }
    .cr-proc-alert-meta { font-size: 12.5px; color: var(--ink-soft); overflow-wrap: anywhere; }
    .cr-proc-alert-badge { display: inline-block; margin-right: 6px; padding: 0 7px; border-radius: 999px; background: #8F1111; color: #FFFDF8; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
    .central-root .cr-proc-alert-action { padding: 4px 10px; font-size: 12.5px; min-height: 34px; }
    .cr-proc-alerts-warn { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--ink-soft); }
    .central-root .cr-proc-alerts-warn input { width: 64px; padding: 4px 8px; min-height: 32px; font-size: 14px; }
    .cr-summary-block {
      position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 0; width: 100%; min-width: 0;
      text-align: left; font: inherit; color: inherit; cursor: pointer; transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
    }
    .cr-summary-block .cr-label { padding-right: 18px; }
    .cr-summary-value { font-size: 20px; margin: 4px 0 0; overflow-wrap: anywhere; }
    .cr-summary-value.is-money { white-space: nowrap; overflow-wrap: normal; word-break: keep-all; max-width: 100%; }
    @supports (container-type: inline-size) { .cr-summary-block { container-type: inline-size; } .cr-summary-value.is-money { font-size: clamp(12px, 12cqi, 20px); } .cr-summary-value.is-money.is-compact { font-size: clamp(12px, 11cqi, 15px); } }
    .cr-money { white-space: nowrap; }
    .cr-summary-value.is-compact { font-size: 15px; font-weight: 700; }
    .cr-summary-block.is-compact { padding: 10px 12px; }
    .cr-summary-arrow { position: absolute; top: 12px; right: 10px; color: var(--ink-soft); opacity: 0.6; transition: opacity 0.15s, transform 0.15s; }
    .cr-summary-block:hover, .cr-summary-block:focus-visible { border-color: var(--ink-soft); box-shadow: 0 4px 14px rgb(33 29 26 / 8%); outline: none; }
    .cr-summary-block:hover .cr-summary-arrow, .cr-summary-block:focus-visible .cr-summary-arrow { opacity: 1; transform: translateX(2px); }
    .cr-summary-inline { width: 100%; font: inherit; color: inherit; cursor: pointer; border: 0; background: transparent; text-align: left; border-radius: 10px; }
    .cr-summary-inline:hover, .cr-summary-inline:focus-visible { background: #F6F1EA; outline: none; }
    .cr-summary-arrow-inline { vertical-align: -1px; color: var(--ink-soft); }
    .cr-detail { display: grid; gap: 4px; }
    .cr-detail-group { display: grid; gap: 2px; padding: 8px 0; border-top: 1px solid var(--line); }
    .cr-detail-group:first-of-type { border-top: 0; }
    .cr-detail-group-head { display: flex; justify-content: space-between; gap: 10px; font-size: 13.5px; padding: 2px 0 4px; }
    .cr-detail-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-width: 0; padding: 8px 10px;
      border: 0; border-radius: 8px; background: transparent; font: inherit; color: inherit; text-align: left; cursor: pointer;
    }
    .cr-detail-row:hover, .cr-detail-row:focus-visible { background: #F6F1EA; outline: none; }
    .cr-detail-row.is-info { cursor: default; }
    .cr-detail-row.is-info:hover { background: transparent; }
    .cr-detail-desc { display: grid; gap: 2px; min-width: 0; }
    .cr-detail-desc strong { font-size: 13.5px; overflow-wrap: anywhere; }
    .cr-detail-desc span { font-size: 12px; color: var(--ink-soft); overflow-wrap: anywhere; }
    .cr-detail-amount { font-weight: 700; font-size: 13.5px; white-space: nowrap; }
    .cr-detail-total { display: flex; justify-content: space-between; gap: 10px; padding: 10px; margin-top: 4px; border-radius: 10px; background: #F7E9E4; font-size: 14px; }
    .cr-catchart-legend-btn { display: inline-flex; align-items: center; gap: 6px; padding: 2px 4px; border: 0; border-radius: 6px; background: transparent; font: inherit; color: inherit; cursor: pointer; min-width: 0; }
    .central-root .cr-catchart-legend-btn { min-height: 32px; }
    .cr-catchart-legend-btn:hover, .cr-catchart-legend-btn:focus-visible { background: #F6F1EA; outline: none; }
    .cr-howto { padding: 2px 6px; margin-top: 6px; font-size: 12.5px; color: var(--ink-soft); }
    .central-root .cr-howto { min-height: 32px; }
    .cr-chip-btn { border: 0; cursor: pointer; font: inherit; font-size: 12px; }
    .cr-proc-link-chip { background: #F7E9E4; color: #8F1111; }
    .cr-rule-box { margin-bottom: 8px; padding: 10px 12px; border-radius: 10px; background: #FBF8F4; border: 1px solid var(--line); font-size: 13px; line-height: 1.5; }
    .cr-rule-box p { margin: 0 0 6px; }
    .cr-rule-box ul { margin: 0 0 6px; padding-left: 18px; }
    .cr-quickbox { padding: 16px 18px; border-width: 1.5px; border-color: var(--ink-soft); }
    .cr-quickbox-values { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    @media (max-width: 560px) { .cr-quickbox-values { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .cr-quickbox-sub { font-size: 12px; color: var(--ink-soft); }
    .cr-quickbox-five { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .cr-quickbox-total { grid-column: 1 / -1; border-top: 1px solid var(--line); border-radius: 0 0 10px 10px; padding-top: 10px; }
    @media (max-width: 760px) { .cr-quickbox-five { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .cr-quickbox-five.cr-quickbox-six { grid-template-columns: repeat(6, minmax(0, 1fr)); }
    @media (max-width: 1100px) { .cr-quickbox-five.cr-quickbox-six { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 560px) { .cr-quickbox-five.cr-quickbox-six { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .cr-quickbox-thin { height: 4px; border-radius: 4px; background: var(--line); overflow: hidden; margin: 3px 0 1px; }
    .cr-quickbox-thin > div { height: 100%; border-radius: 4px; }
    .cr-group-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; vertical-align: 1px; }
    .cr-quickbox-segments { display: flex; }
    .cr-quickbox-segments > div { border-radius: 0; }
    .cr-quickbox-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 6px; font-size: 11.5px; color: var(--ink-soft); }
    .cr-quickbox-item { display: grid; align-content: start; gap: 2px; padding: 4px 6px; border: 0; border-radius: 10px; background: transparent; text-align: left; font: inherit; color: inherit; cursor: pointer; min-width: 0; }
    .cr-quickbox-item:hover, .cr-quickbox-item:focus-visible { background: #F6F1EA; outline: none; }
    .cr-quickbox-item .cr-label { margin: 0; }
    .cr-quickbox-number { font-family: 'Fraunces Variable', serif; font-size: clamp(18px, 4.6vw, 30px); line-height: 1.15; white-space: nowrap; overflow-wrap: normal; word-break: keep-all; }
    /* o valor nunca quebra no meio: a fonte acompanha a largura do card */
    @supports (container-type: inline-size) { .cr-quickbox-item { container-type: inline-size; } .cr-quickbox-number { font-size: clamp(13px, 12.5cqi, 30px); } .cr-quickbox-total .cr-quickbox-number { font-size: clamp(18px, 7cqi, 32px); } }
    .cr-quickbox-track { height: 6px; margin-top: 12px; border-radius: 999px; background: #EFE8DE; overflow: hidden; }
    .cr-quickbox-track > div { height: 100%; border-radius: 999px; transition: width 0.3s; }
    /* Treino semanal */
    .cr-training-widget { cursor: pointer; }
    .cr-training-widget .cr-card { cursor: default; }
    .cr-training-day { display: flex; gap: 10px; align-items: flex-start; padding: 6px 0; border-top: 1px solid var(--line); }
    .cr-training-day:first-of-type { border-top: 0; }
    .cr-training-day-label { flex: 0 0 56px; font-size: 12px; font-weight: 700; color: var(--ink-soft); padding-top: 3px; }
    .cr-training-day-label.is-today { color: #8F1111; }
    .cr-training { display: grid; gap: 16px; margin-top: 14px; min-width: 0; }
    .cr-training-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 16px; align-items: start; min-width: 0; }
    .cr-streak-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap; }
    .cr-streak-count { margin: 2px 0 0; font-size: 34px; line-height: 1.1; }
    .cr-streak-count span { font-size: 16px; color: var(--ink-soft); }
    .cr-streak-badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: #F7E9E4; color: #8F1111; font-size: 13px; }
    .cr-streak-badge strong { font-size: 16px; }
    .cr-streak-card.is-met { border-color: #3E9A5A; }
    .cr-streak-message { margin: 10px 0 0; font-size: 14px; font-weight: 600; line-height: 1.5; }
    .cr-streak-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; margin-top: 12px; }
    .cr-streak-day {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 0; min-height: 52px;
      border: 1px solid var(--line); border-radius: 10px; background: var(--card); color: var(--ink); font: inherit; font-size: 12px; cursor: pointer;
    }
    .cr-streak-day.today { border-color: var(--ink); border-width: 2px; }
    .cr-streak-day.done { background: #8F1111; border-color: #8F1111; color: #FFFDF8; }
    .cr-streak-day:disabled { opacity: 0.45; cursor: default; }
    .cr-streak-day-num { color: var(--ink-soft); font-size: 11px; }
    .cr-media-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 10px; }
    .cr-media-item { position: relative; display: grid; gap: 4px; min-width: 0; }
    .cr-media-thumb {
      position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
      width: 100%; aspect-ratio: 1; padding: 0; overflow: hidden; border: 1px solid var(--line); border-radius: 10px;
      background: #EFE8DE; color: var(--ink); cursor: pointer; font: inherit; font-size: 11px; text-decoration: none;
    }
    .cr-media-thumb img, .cr-media-thumb video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cr-media-link img { position: absolute; inset: 0; opacity: 0.85; }
    .cr-media-link span { position: relative; padding: 2px 6px; border-radius: 6px; background: rgb(255 253 248 / 92%); max-width: 92%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cr-media-play { position: absolute; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: rgb(33 29 26 / 65%); color: #FFFDF8; }
    .cr-media-caption { font-size: 12px; padding: 6px 8px; }
    .cr-media-item .cr-media-remove { position: absolute; top: 4px; right: 4px; padding: 5px; background: rgb(255 253 248 / 92%); }
    .cr-lightbox { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgb(20 16 14 / 92%); }
    .cr-lightbox-body { display: grid; gap: 10px; justify-items: center; max-width: 100%; max-height: 100%; }
    .cr-lightbox-body img, .cr-lightbox-body video { max-width: min(92vw, 1100px); max-height: 78dvh; border-radius: 10px; background: #000; }
    .cr-lightbox-caption { margin: 0; color: #FFFDF8; font-size: 14px; text-align: center; max-width: 92vw; white-space: pre-wrap; }
    .cr-lightbox .cr-lightbox-close { position: absolute; top: calc(10px + env(safe-area-inset-top)); right: 10px; background: rgb(255 253 248 / 92%); }
    .cr-measure-fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
    .cr-measure-row { display: flex; align-items: flex-start; gap: 10px; padding: 10px 0; border-top: 1px solid var(--line); min-width: 0; }
    .cr-measure-photo { width: 56px; flex: 0 0 56px; }
    .cr-catchart-hbars { display: grid; gap: 8px; width: 100%; }
    .cr-catchart-hbar { display: grid; grid-template-columns: minmax(64px, 26%) minmax(40px, 1fr) auto; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; }
    .cr-catchart-hbar-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cr-catchart-hbar-track { height: 14px; background: #EFE8DE; border-radius: 7px; overflow: hidden; }
    .cr-catchart-hbar-fill { height: 100%; border-radius: 7px; }
    .cr-catchart-hbar-value { font-size: 11.5px; font-weight: 600; white-space: nowrap; }
    @media (max-width: 420px) {
      .cr-catchart-hbar { grid-template-columns: minmax(0, 1fr) auto; }
      .cr-catchart-hbar-track { grid-column: 1 / -1; grid-row: 2; }
    }
    .cr-catchart-vbars { display: flex; align-items: flex-end; gap: 8px; width: 100%; padding-top: 4px; border-bottom: 1px solid var(--line); }
    .cr-catchart-vbars { justify-content: center; }
    .cr-catchart-vbar { flex: 1 1 0; min-width: 0; max-width: 64px; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 4px; cursor: pointer; }
    .cr-catchart-vbar > div { width: 100%; border-radius: 6px 6px 0 0; }
    .cr-catchart-vbar-value { display: flex; flex-direction: column; align-items: center; font-size: 10.5px; line-height: 1.25; color: var(--ink-soft); white-space: nowrap; }
    .cr-catchart-vbar-value strong { color: var(--ink); font-weight: 700; }
    .cr-section-tabs { align-items: center; }
    .cr-section-tab {
      display: inline-flex; align-items: stretch; max-width: 100%; border: 1px solid var(--line); border-radius: 100px;
      background: #fff; color: var(--ink-soft); overflow: hidden;
    }
    .cr-section-tab.active { background: var(--ink); border-color: var(--ink); color: #fff; }
    .cr-section-tab button { border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
    .cr-section-tab .cr-section-tab-main { padding: 6px 4px 6px 14px; font-size: 13px; min-width: 0; overflow-wrap: break-word; text-align: left; }
    .cr-section-tab .cr-section-tab-edit { padding: 6px 10px 6px 6px; display: inline-flex; align-items: center; opacity: 0.7; }
    .cr-section-tab-edit:hover { opacity: 1; }
    .cr-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .cr-routine-block {
      position: absolute; box-sizing: border-box; overflow: hidden; border-radius: 6px; font-size: 11px; line-height: 1.25;
      cursor: pointer; box-shadow: 0 0 0 1px rgb(255 255 255 / 70%);
    }
    .cr-routine-block:hover, .cr-routine-block:focus-visible { box-shadow: 0 0 0 2px var(--ink); z-index: 2; outline: none; }
    .cr-routine-detail p { margin: 0 0 8px; font-size: 14px; overflow-wrap: break-word; }
    /* Calendário: dias passados apagados, hoje com destaque, próximos dias normais */
    .cr-cal-day { padding: 6px; min-height: 96px; cursor: pointer; transition: opacity 0.2s; }
    .cr-cal-day.is-past { opacity: 0.4; }
    .cr-cal-day.is-future.is-outside { opacity: 0.7; }
    .cr-cal-day.is-today { background: #E8F0F9; border: 2px solid #3F6C9E; }
    .cr-cal-daynum { font-size: 12px; font-weight: 500; margin-bottom: 3px; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; }
    .cr-cal-day.is-today .cr-cal-daynum { background: #3F6C9E; color: #fff; font-weight: 700; }
    .cr-invoice-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(240px, 320px); gap: 16px; align-items: start; }
    .cr-invoice-side { display: grid; gap: 16px; min-width: 0; }
    .cr-invoice-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
    .cr-invoice-total { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; padding: 12px 0; margin-bottom: 12px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .cr-invoice-history {
      display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 6px; margin: 0;
      border: 0; border-bottom: 1px solid var(--line); border-radius: 8px; background: transparent;
      font: inherit; font-size: 13.5px; color: inherit; text-align: left; cursor: pointer;
    }
    .cr-invoice-history > span:first-child { flex: 1; min-width: 0; }
    .cr-invoice-history.active { background: #F0DAD3; }
    @media (max-width: 1100px) { .cr-invoice-layout { grid-template-columns: minmax(0, 1fr); } }
    .cr-list-row:last-child { border-bottom: none; }
    .cr-checkbox {
      width: 19px; height: 19px; border-radius: 6px; border: 1.5px solid #C9BEAE;
      display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0;
      background: #fff;
    }
    .cr-checkbox.checked { background: var(--sage); border-color: var(--sage); color: #fff; }
    .cr-modal-backdrop {
      position: fixed; inset: 0; background: rgba(58,52,44,0.35); display: flex;
      align-items: center; justify-content: center; z-index: 50; padding: 20px;
    }
    .cr-fullpage { position: fixed; top: 0; right: 0; bottom: 0; left: 220px; background: var(--bg); z-index: 60; overflow-y: auto; }
    .cr-fullpage-head { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: 16px; padding: 16px 36px; background: var(--bg); border-bottom: 1px solid var(--line); }
    .cr-fullpage-body { max-width: 980px; margin: 0 auto; padding: 24px 36px 80px; }
    .cr-fullpage-body .cr-input, .cr-fullpage-body .cr-select, .cr-fullpage-body .cr-textarea { font-size: 14.5px; }
    .cr-fullpage-body .cr-textarea { min-height: 120px; }
    .cr-modal {
      background: #fff; border-radius: 18px; padding: 22px; width: 100%; max-width: 440px;
      max-height: 85dvh; overflow-y: auto;
    }
    .cr-field { margin-bottom: 12px; }
    .cr-empty { color: var(--ink-soft); font-size: 13.5px; padding: 20px 4px; text-align: center; }
    .cr-tabbar { display: flex; gap: 6px; margin-bottom: 18px; flex-wrap: wrap; }
    .cr-tabbtn {
      border: 1px solid var(--line); background: #fff; border-radius: 100px; padding: 6px 14px;
      font-size: 13px; cursor: pointer; color: var(--ink-soft);
    }
    .cr-tabbtn.active { background: var(--ink); color: #fff; border-color: var(--ink); }
    .cr-heat { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
    .cr-heat-cell { aspect-ratio: 1; border-radius: 4px; background: #EFE8DE; }
    .cr-mobile-nav, .cr-mobile-drawer-backdrop { display: none; }
    @media (min-width: 861px) and (max-width: 1100px) {
      .cr-main { padding-right: 24px; padding-left: 24px; }
    }
    @media (max-width: 860px) {
      .central-root { flex-direction: column; height: 100dvh; min-height: 100dvh; overflow: hidden; }
      .cr-sidebar { display: none; }
      .cr-fullpage { left: 0; }
      .cr-fullpage { padding-bottom: env(safe-area-inset-bottom); }
      .cr-fullpage-head { flex-wrap: wrap; padding: calc(12px + env(safe-area-inset-top)) 16px 12px; }
      .cr-fullpage-body { padding: 16px 16px calc(80px + env(safe-area-inset-bottom)); }
      .cr-main { width: 100%; max-width: none; min-height: 0; height: auto; overflow-y: auto; padding: calc(18px + env(safe-area-inset-top)) 16px calc(92px + env(safe-area-inset-bottom)); }
      .cr-grid-2 { grid-template-columns: minmax(0, 1fr); }
      .cr-personal-card-wide { grid-column: span 1; }
      .cr-row { flex-wrap: wrap; }
      .cr-row > .cr-field { flex: 1 1 220px !important; min-width: 0; }
      .section-manager-row { flex-wrap: wrap !important; }
      .section-manager-row .cr-input { flex: 1 1 100%; }
      .cr-list-row { flex-wrap: wrap; gap: 8px; }
      .cr-list-row > * { min-width: 0; }
      .cr-list-title { flex: 1 1 calc(100% - 32px) !important; }
      .beauty-contact { align-items: flex-start; flex-wrap: wrap; }
      .cr-calendar-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
      .cr-calendar-grid { min-width: 600px; }
      .cr-modal-backdrop { padding: 8px; }
      .cr-modal { max-height: calc(100dvh - 16px); padding: 18px; }
      .cr-mobile-nav {
        position: fixed; z-index: 40; right: 0; bottom: 0; left: 0;
        display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px;
        padding: 5px 8px calc(5px + env(safe-area-inset-bottom));
        border-top: 1px solid var(--line); background: var(--card);
      }
      .cr-mobile-tab {
        display: flex; min-width: 0; min-height: 48px; flex-direction: column;
        align-items: center; justify-content: center; gap: 2px; padding: 3px 2px;
        border: 0; border-radius: 9px; background: transparent; color: var(--ink-soft);
        font: inherit; font-size: 10px; cursor: pointer;
      }
      .cr-mobile-tab.active { background: #F0DAD3; color: var(--ink); font-weight: 700; }
      .cr-mobile-drawer-backdrop {
        position: fixed; z-index: 45; inset: 0; display: flex; align-items: flex-end;
        background: rgb(33 29 26 / 38%);
      }
      .cr-mobile-drawer {
        width: 100%; max-height: 85dvh; overflow-y: auto; padding: 12px 16px calc(16px + env(safe-area-inset-bottom));
        border-radius: 18px 18px 0 0; background: var(--card); box-shadow: 0 -8px 32px rgb(33 29 26 / 12%);
      }
      .cr-mobile-drawer .cr-navrow { display: flex; }
      .cr-mobile-drawer .cr-navitem { width: auto; flex: 1; min-height: 44px; }
      .cr-mobile-drawer-actions { display: flex; gap: 8px; margin-bottom: 10px; }
      .cr-mobile-drawer-actions .cr-btn { flex: 1; justify-content: center; min-height: 44px; }
      .central-root button { min-height: 44px; }
      .central-root .cr-input, .central-root .cr-select, .central-root .cr-textarea,
      .central-root input, .central-root select, .central-root textarea { min-height: 44px; font-size: 16px; }
      .central-root .cr-textarea { min-height: 90px; }
    }
    @media (max-width: 520px) {
      .cr-card-image-placeholder { width: calc(100% + 40px); }
    }
  `}</style>
);

/* ---------------------------------------------------------------------- */
/* SMALL SHARED UI                                                         */
/* ---------------------------------------------------------------------- */

function Modal({ title, onClose, children, size }) {
  if (size === "small") {
    return (
      <div className="cr-modal-backdrop" style={{ zIndex: 70 }} onClick={onClose}>
        <div className="cr-modal" onClick={(e) => e.stopPropagation()}>
          <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
            <h3 className="cr-serif" style={{ margin: 0, fontSize: 18 }}>{title}</h3>
            <button className="cr-btn ghost" onClick={onClose}><X size={16} /></button>
          </div>
          {children}
        </div>
      </div>
    );
  }
  // edição, criação e detalhes abrem em página inteira
  return (
    <div className="cr-fullpage">
      <div className="cr-fullpage-head">
        <button className="cr-btn" onClick={onClose}><ChevronLeft size={15} /> Voltar</button>
        <h1 className="cr-h1 cr-serif" style={{ margin: 0, fontSize: 24 }}>{title}</h1>
      </div>
      <div className="cr-fullpage-body">{children}</div>
    </div>
  );
}

// Campo de valor em reais: mostra 1.345,50 (com pontuação) e entrega "1345.5" no onChange (event.target.value).
function MoneyInput({ value, onChange, onFocus, onBlur, style, ...rest }) {
  const [text, setText] = useState(null); // enquanto digita
  const shown = text !== null ? text : formatMoneyText(value);
  return (
    <span className="cr-money" style={style}>
      <span className="cr-money-prefix" aria-hidden="true">R$</span>
      <input {...rest} type="text" inputMode="decimal" autoComplete="off" value={shown}
        onFocus={(e) => { setText(formatMoneyText(value)); onFocus?.(e); }}
        onChange={(e) => { setText(e.target.value); onChange?.({ target: { value: parseMoneyText(e.target.value) } }); }}
        onBlur={(e) => { setText(null); onBlur?.(e); }} />
    </span>
  );
}

function ImagePickerField({ label, value, onChange, maxMB = 1.5 }) {
  const [error, setError] = useState("");
  const handleFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) { setError("Escolha um arquivo de imagem."); return; }
    if (file.size > maxMB * 1024 * 1024) { setError(`Imagem grande demais (máx. ${maxMB}MB).`); return; }
    setError("");
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.onerror = () => setError("Não consegui ler esse arquivo. Tente outra imagem.");
    reader.readAsDataURL(file);
  };
  return (
    <div className="cr-field">
      <label className="cr-label">{label || "Imagem"}</label>
      {value && (
        <div style={{ position: "relative", marginBottom: 8 }}>
          <img src={value} alt="" style={{ width: "100%", maxHeight: 150, objectFit: "cover", borderRadius: 10 }} />
          <button type="button" className="cr-btn ghost danger" style={{ position: "absolute", top: 6, right: 6, background: "#fff" }}
            onClick={() => onChange("")}><Trash2 size={13} /> Remover</button>
        </div>
      )}
      <div className="cr-row">
        <input type="file" accept="image/*" className="cr-input" onChange={handleFile} />
      </div>
      <label className="cr-label" style={{ marginTop: 6 }}>Link da imagem (opcional)</label>
      <input className="cr-input"
        value={value && value.startsWith("data:") ? "" : (value || "")}
        onChange={(e) => onChange(e.target.value)} />
      {error && <p className="cr-sub" style={{ color: "#A1493C", margin: "4px 0 0" }}>{error}</p>}
    </div>
  );
}

function AreaBadge({ area, areas }) {
  const a = areas.find((x) => x.id === area);
  if (!a) return null;
  return (
    <span className="cr-chip">
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: a.color || "#B0A594", display: "inline-block", marginRight: 5 }} />
      {a.name}
    </span>
  );
}

function AreaSelect({ value, onChange, areas }) {
  const ctx = useContext(ListsContext);
  return (
    <div className="cr-row" style={{ gap: 6, flexWrap: "nowrap" }}>
      <select className="cr-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <button type="button" className="cr-btn" style={{ padding: "6px 10px", fontSize: 12, whiteSpace: "nowrap" }} title="Gerenciar áreas (criar, renomear, excluir, reordenar)" onClick={() => ctx.openAreas()}><SettingsIcon size={13} /> Gerenciar</button>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* DASHBOARD                                                               */
/* ---------------------------------------------------------------------- */

const GREETING_MESSAGES = {
  morning: [
    { g: "Bom dia, diva", emoji: "✨", sub: "Hoje é um novo dia para chegar mais perto da sua melhor versão. Vamos com tudo! 🤍" },
    { g: "Bom dia, diva", emoji: "🌷", sub: "Que seu dia seja leve, produtivo e cheio de coisas boas." },
    { g: "Bom dia", emoji: "☀️", sub: "Um pequeno passo hoje ainda é um passo em direção à vida que você quer construir." },
    { g: "Bom dia, linda", emoji: "✨", sub: "Hoje também conta. Faça o seu melhor e aproveite o caminho. 🤍" },
    { g: "Bom dia, diva", emoji: "🤍", sub: "Você é capaz de coisas incríveis — comece o dia lembrando disso." },
  ],
  afternoon: [
    { g: "Boa tarde, diva", emoji: "🌸", sub: "Continue firme — metade do dia já foi, e você está indo bem. 🤍" },
    { g: "Boa tarde", emoji: "☀️", sub: "Respire, ajuste o que precisar e siga com leveza até o fim do dia." },
    { g: "Boa tarde, linda", emoji: "✨", sub: "Um lembrete gentil: você já fez mais hoje do que imagina." },
  ],
  evening: [
    { g: "Boa noite, diva", emoji: "🌙", sub: "Hora de desacelerar. Você fez o seu melhor hoje. 🤍" },
    { g: "Boa noite", emoji: "✨", sub: "Feche o dia com gratidão pelo que foi conquistado, por menor que pareça." },
    { g: "Boa noite, linda", emoji: "🌷", sub: "Descanse — amanhã é um novo capítulo." },
  ],
};

function dayOfYear(d) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 86400000);
}

function pickGreeting(now) {
  const hour = now.getHours();
  const bucket = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const list = GREETING_MESSAGES[bucket];
  const idx = dayOfYear(now) % list.length;
  return list[idx];
}

function DonutChart({ data, size = 200, thickness = 32, format = (n) => Number(n || 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) }) {
  const [hover, setHover] = useState(null);
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const radius = size / 2;
  const innerRadius = radius - thickness;
  const toXY = (angle, r) => [radius + r * Math.cos(angle), radius + r * Math.sin(angle)];
  let cumulative = 0;
  const slices = data.map((d) => {
    const startAngle = (cumulative / total) * 2 * Math.PI - Math.PI / 2;
    cumulative += d.value;
    const endAngle = (cumulative / total) * 2 * Math.PI - Math.PI / 2;
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const [x1, y1] = toXY(startAngle, radius);
    const [x2, y2] = toXY(endAngle, radius);
    const [x3, y3] = toXY(endAngle, innerRadius);
    const [x4, y4] = toXY(startAngle, innerRadius);
    const path = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4} Z`;
    return { path, color: d.color, label: d.label, value: d.value, pct: Math.round((d.value / total) * 100) };
  });
  return (
    <div className="cr-row" style={{ alignItems: "center", gap: 24, flexWrap: "wrap" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {slices.map((s, i) => (
          <path key={i} d={s.path} fill={s.color} stroke="#fff" strokeWidth={2}
            opacity={hover === null || hover === i ? 1 : 0.35} style={{ cursor: "pointer", transition: "opacity 0.15s" }}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)} />
        ))}
        <text x={radius} y={radius - 4} textAnchor="middle" className="cr-serif" style={{ fontSize: 22, fill: "var(--ink)" }}>
          {hover !== null ? `${slices[hover].pct}%` : format(total)}
        </text>
        <text x={radius} y={radius + 16} textAnchor="middle" style={{ fontSize: 11, fill: "var(--ink-soft)" }}>
          {hover !== null ? slices[hover].label : "total"}
        </text>
      </svg>
      <div>
        {slices.map((s, i) => (
          <div key={i} className="cr-row" style={{ gap: 8, marginBottom: 6, cursor: "pointer", opacity: hover === null || hover === i ? 1 : 0.5 }}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color, display: "inline-block" }} />
            <span style={{ fontSize: 13 }}>{s.label}</span>
            <span className="cr-sub" style={{ margin: 0 }}>{format(s.value)} ({s.pct}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const CATEGORY_CHART_TYPES = [
  { id: "pizza", label: "Pizza" },
  { id: "rosca", label: "Rosca" },
  { id: "barras-h", label: "Barras horizontais" },
  { id: "barras-v", label: "Barras verticais" },
];

function piePath(cx, cy, r, inner, start, end) {
  const pt = (angle, radius) => [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  // fatia de 100%: dois arcos de 180° (um arco com início = fim não é desenhado)
  if (end - start >= 2 * Math.PI - 1e-6) {
    const outer = `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`;
    return inner > 0
      ? `${outer} M ${cx - inner} ${cy} A ${inner} ${inner} 0 1 0 ${cx + inner} ${cy} A ${inner} ${inner} 0 1 0 ${cx - inner} ${cy} Z`
      : outer;
  }
  const large = end - start > Math.PI ? 1 : 0;
  const [x1, y1] = pt(start, r);
  const [x2, y2] = pt(end, r);
  if (inner <= 0) return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
  const [x3, y3] = pt(end, inner);
  const [x4, y4] = pt(start, inner);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`;
}

// Gráfico "Gastos por categoria": o mesmo componente no Dashboard e em Finanças.
// A visualização escolhida fica salva em settings.categoryChartType (vale para os dois lugares).
function CategoryExpenseChart({ data, settings, setSettings, size = 220, onCategoryClick }) {
  const [hover, setHover] = useState(null);
  const [tip, setTip] = useState(null); // { i, x, y } em px relativos à área do gráfico
  const areaRef = useRef(null);
  const type = CATEGORY_CHART_TYPES.some((option) => option.id === settings?.categoryChartType) ? settings.categoryChartType : "pizza";
  const total = data.reduce((sum, entry) => sum + entry.value, 0) || 1;
  const max = Math.max(1, ...data.map((entry) => entry.value));
  const items = data.map((entry) => ({ ...entry, pct: (entry.value / total) * 100 }));
  const pctLabel = (pct) => `${pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  const compactBRL = (n) => n >= 1000
    ? `R$ ${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`
    : `R$ ${Math.round(n).toLocaleString("pt-BR")}`;
  const dim = (i) => (hover === null || hover === i ? 1 : 0.4);
  // Tooltip: aparece ao passar o mouse ou tocar; mostra o valor das fatias/barras pequenas demais para o texto.
  const showTip = (i, event) => {
    setHover(i);
    const box = areaRef.current?.getBoundingClientRect();
    if (!box) return;
    const point = event && "clientX" in event && event.clientX ? event : null;
    const target = event?.currentTarget?.getBoundingClientRect?.();
    const x = point ? point.clientX - box.left : target ? target.left + target.width / 2 - box.left : box.width / 2;
    const y = point ? point.clientY - box.top : target ? target.top - box.top : box.height / 2;
    setTip({ i, x, y });
  };
  const hideTip = () => { setHover(null); setTip(null); };
  const handlers = (i) => ({
    onMouseEnter: (event) => showTip(i, event),
    onMouseMove: (event) => showTip(i, event),
    onMouseLeave: hideTip,
    // no celular o toque mostra o tooltip; tocar fora dele (na área do gráfico) fecha
    onClick: (event) => { event.stopPropagation(); showTip(i, event); },
  });
  const r = size / 2;
  let cumulative = 0;
  const slices = items.map((entry) => {
    const start = (cumulative / total) * 2 * Math.PI - Math.PI / 2;
    cumulative += entry.value;
    const end = (cumulative / total) * 2 * Math.PI - Math.PI / 2;
    return { ...entry, start, end };
  });

  let chart;
  if (type === "pizza" || type === "rosca") {
    const inner = type === "rosca" ? r - 38 : 0;
    const labelRadius = type === "rosca" ? (r - 1 + inner) / 2 : r * 0.62;
    chart = (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Gastos por categoria" style={{ maxWidth: "100%", height: "auto", flexShrink: 0, overflow: "visible" }}>
        {slices.map((slice, i) => (
          <path key={slice.label} d={piePath(r, r, r - 1, inner, slice.start, slice.end)} fill={slice.color} stroke="#fff" strokeWidth={2}
            fillRule="evenodd" opacity={dim(i)} style={{ cursor: "pointer", transition: "opacity 0.15s" }} {...handlers(i)}>
            <title>{`${slice.label}: ${fmtBRL(slice.value)} (${pctLabel(slice.pct)})`}</title>
          </path>
        ))}
        {slices.map((slice, i) => {
          const angle = slice.end - slice.start;
          // só escreve dentro da fatia quando o texto cabe; senão o valor fica no tooltip
          const arcRoom = angle * labelRadius;
          const fitsPct = items.length === 1 || arcRoom >= 34;
          // na rosca o anel é estreito: só a porcentagem; o valor aparece no centro ao passar/tocar
          const fitsValue = type === "pizza" && (items.length === 1 || arcRoom >= 70);
          if (!fitsPct) return null;
          const mid = items.length === 1 ? -Math.PI / 2 : (slice.start + slice.end) / 2;
          const cx = items.length === 1 && type === "pizza" ? r : r + labelRadius * Math.cos(mid);
          const cy = items.length === 1 && type === "pizza" ? r : r + labelRadius * Math.sin(mid);
          const fill = readableText(slice.color);
          return (
            <text key={`t-${slice.label}`} x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" opacity={dim(i)}
              style={{ fontSize: 11.5, fontWeight: 700, fill, pointerEvents: "none" }}>
              {fitsValue ? (
                <>
                  <tspan x={cx} dy="-0.55em">{pctLabel(slice.pct)}</tspan>
                  <tspan x={cx} dy="1.2em" style={{ fontSize: 10.5, fontWeight: 600 }}>{compactBRL(slice.value)}</tspan>
                </>
              ) : pctLabel(slice.pct)}
            </text>
          );
        })}
        {type === "rosca" && (
          <>
            <text x={r} y={r - 2} textAnchor="middle" className="cr-serif" style={{ fontSize: 16, fill: "var(--ink)" }}>
              {hover !== null ? fmtBRL(items[hover].value) : fmtBRL(total)}
            </text>
            <text x={r} y={r + 16} textAnchor="middle" style={{ fontSize: 11, fill: "var(--ink-soft)" }}>
              {hover !== null ? `${items[hover].label} · ${pctLabel(items[hover].pct)}` : "total"}
            </text>
          </>
        )}
      </svg>
    );
  } else if (type === "barras-h") {
    chart = (
      <div className="cr-catchart-hbars">
        {items.map((entry, i) => (
          <div key={entry.label} className="cr-catchart-hbar" style={{ opacity: dim(i) }} {...handlers(i)}>
            <span className="cr-catchart-hbar-label">{entry.label}</span>
            <div className="cr-catchart-hbar-track">
              <div className="cr-catchart-hbar-fill" style={{ width: `${Math.max(2, (entry.value / max) * 100)}%`, background: entry.color }} />
            </div>
            <span className="cr-catchart-hbar-value">{fmtBRL(entry.value)} · {pctLabel(entry.pct)}</span>
          </div>
        ))}
      </div>
    );
  } else {
    const showValues = items.length <= 6;
    chart = (
      <div className="cr-catchart-vbars" style={{ height: size }}>
        {items.map((entry, i) => (
          <div key={entry.label} className="cr-catchart-vbar" style={{ opacity: dim(i) }} {...handlers(i)}>
            <span className="cr-catchart-vbar-value">
              {showValues && <strong>{compactBRL(entry.value)}</strong>}
              <span>{pctLabel(entry.pct)}</span>
            </span>
            <div style={{ height: `${Math.max(2, (entry.value / max) * 72)}%`, background: entry.color }} />
          </div>
        ))}
      </div>
    );
  }

  const tipItem = tip ? items[tip.i] : null;
  return (
    <div className="cr-catchart">
      <div className="cr-catchart-types" role="group" aria-label="Tipo de gráfico">
        {CATEGORY_CHART_TYPES.map((option) => (
          <button key={option.id} type="button" className={`cr-tabbtn ${type === option.id ? "active" : ""}`} aria-pressed={type === option.id}
            onClick={() => setSettings && setSettings({ ...settings, categoryChartType: option.id })}>{option.label}</button>
        ))}
      </div>
      <div className={`cr-catchart-body ${type.startsWith("barras") ? "is-bars" : ""}`}>
        <div className="cr-catchart-chart" ref={areaRef} onMouseLeave={hideTip} onClick={hideTip}>
          {chart}
          {tipItem && (
            <div className="cr-catchart-tip" role="status"
              style={{ left: Math.min(Math.max(tip.x, 70), Math.max(70, (areaRef.current?.clientWidth || 0) - 70)), top: tip.y }}>
              <strong>{tipItem.label}</strong>
              <span>{fmtBRL(tipItem.value)} · {pctLabel(tipItem.pct)}</span>
            </div>
          )}
        </div>
        <ul className="cr-catchart-legend">
          {items.map((entry, i) => (
            <li key={entry.label} style={{ opacity: hover === null || hover === i ? 1 : 0.5 }}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {onCategoryClick ? (
                <button type="button" className="cr-catchart-legend-btn" title={`Ver os lançamentos de ${entry.label}`} onClick={() => onCategoryClick(entry.label)}>
                  <span className="cr-catchart-dot" style={{ background: entry.color }} />
                  <span className="cr-catchart-name">{entry.label}</span>
                  <ChevronRight size={12} aria-hidden="true" />
                </button>
              ) : (
                <>
                  <span className="cr-catchart-dot" style={{ background: entry.color }} />
                  <span className="cr-catchart-name">{entry.label}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// Data de hoje que se atualiza sozinha (virada do dia, volta do app ao primeiro plano).
function useToday() {
  const [today, setToday] = useState(todayStr);
  useEffect(() => {
    const refresh = () => setToday((current) => (current === todayStr() ? current : todayStr()));
    const timer = setInterval(refresh, 60 * 1000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return today;
}

function Dashboard({ tasks, goals, habits, finance, investments = [], areas, settings, personaldev, gcal, setGcal, setTasks, setHabits, setSettings, goTo, onOrigin, accounts, cards, routines = [], setRoutines, fitness, setFitness, onOpenTraining }) {
  const [financeDetail, setFinanceDetail] = useState(null);
  const today = todayStr();
  const now = new Date();
  const hour = now.getHours();
  const greeting = pickGreeting(now);
  const dataFmt = now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  const tasksToday = tasks.filter((tk) => tk.dueDate === today);
  const doneToday = tasksToday.filter((tk) => tk.done).length;

  const habitsDoneToday = habits.filter((h) => h.log[today]).length;

  const activeGoals = goals.filter((g) => !isClosedItem("goalStatus", g.status));
  const avgProgress = activeGoals.length
    ? Math.round(activeGoals.reduce((s, g) => s + Number(g.progress || 0), 0) / activeGoals.length)
    : 0;

  const upcoming = tasks
    .filter((tk) => !tk.done && tk.dueDate >= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const overdue = tasks
    .filter((tk) => !tk.done && tk.dueDate && tk.dueDate < today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const [quickTitle, setQuickTitle] = useState("");
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicProgress, setMusicProgress] = useState(0);
  const addQuick = () => {
    if (!quickTitle.trim()) return;
    setTasks([{ id: uid(), title: quickTitle.trim(), area: areas[0]?.id, priority: "media", dueDate: today, done: false }, ...tasks]);
    setQuickTitle("");
  };

  const toggleHabit = (h) => {
    const log = { ...h.log };
    if (log[today]) delete log[today]; else log[today] = true;
    setHabits(habits.map((x) => (x.id === h.id ? { ...x, log } : x)));
  };

  const widgets = (settings.dashboardWidgets && settings.dashboardWidgets.length ? settings.dashboardWidgets : DEFAULT_WIDGETS)
    .filter((w) => w.visible && w.id !== "agenda");

  const renderWidget = (id) => {
    switch (id) {
      case "panorama": {
        const spending = spendingStatusFor(finance, settings, cards, todayStr().slice(0, 7), investments);
        const om = overallMood(tasks, goals, habits, spending);
        return (
          <div className="cr-card" key="panorama" style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <PandaMood mood={om.mood} />
            <div style={{ flex: 1, minWidth: 180 }}>
              <p className="cr-label" style={{ marginBottom: 4 }}>Panorama geral</p>
              <p className="cr-serif" style={{ fontSize: 16, margin: "0 0 8px" }}>{om.message}</p>
              <div className="cr-row" style={{ flexWrap: "wrap", gap: 6 }}>
                {om.breakdown.map((b) => (b.label === "Finanças" ? (
                  <button key={b.label} type="button" className="cr-chip cr-chip-btn" title={`${spending.message} Toque para ver como é calculado.`}
                    onClick={() => setFinanceDetail(spendingRuleDetail(spending, todayStr().slice(0, 7)))}>
                    {b.label}: {b.status} <Info size={11} style={{ verticalAlign: "-1px" }} />
                  </button>
                ) : (
                  <span key={b.label} className="cr-chip">{b.label}: {b.status}</span>
                )))}
              </div>
            </div>
          </div>
        );
      }
      case "stats":
        return (
          <div className="cr-grid cr-grid-3" key="stats" style={{ margin: "20px 0" }}>
            <div className="cr-card">
              <p className="cr-label">Tarefas hoje</p>
              <p className="cr-serif" style={{ fontSize: 26, margin: "2px 0" }}>{doneToday}/{tasksToday.length}</p>
              <p className="cr-sub" style={{ margin: 0 }}>concluídas</p>
            </div>
            <div className="cr-card">
              <p className="cr-label">Hábitos hoje</p>
              <p className="cr-serif" style={{ fontSize: 26, margin: "2px 0" }}>{habitsDoneToday}/{habits.length}</p>
              <p className="cr-sub" style={{ margin: 0 }}>em dia</p>
            </div>
            <div className="cr-card">
              <p className="cr-label">Progresso médio das metas</p>
              <p className="cr-serif" style={{ fontSize: 26, margin: "2px 0" }}>{avgProgress}%</p>
              <div className="cr-progress-track" style={{ marginTop: 6 }}>
                <div className="cr-progress-fill" style={{ width: `${avgProgress}%`, background: progressColor(avgProgress) }} />
              </div>
            </div>
          </div>
        );
      case "focus":
        return (
          <div className="cr-card" key="focus" style={{ marginBottom: 16 }}>
            <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
              <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>Foco de hoje</h3>
              <button className="cr-btn ghost" onClick={() => goTo("tasks")}>ver tudo</button>
            </div>
            <div className="cr-row" style={{ marginBottom: 12 }}>
              <input className="cr-input" placeholder="Adicionar tarefa rápida…" value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addQuick()} />
              <button className="cr-btn primary" onClick={addQuick}><Plus size={14} /></button>
            </div>
            {tasksToday.length === 0 && <p className="cr-empty">Nenhuma tarefa para hoje ainda.</p>}
            {tasksToday.slice(0, 6).map((tk) => (
              <div className="cr-list-row cr-task-row" key={tk.id}>
                <div className={`cr-checkbox ${tk.done ? "checked" : ""}`}
                  onClick={() => setTasks(toggleTaskDone(tasks, tk.id))}>
                  {tk.done && <Check size={13} />}
                </div>
                <span className="cr-list-title" style={{ flex: 1, textDecoration: tk.done ? "line-through" : "none", color: tk.done ? "var(--ink-soft)" : "var(--ink)" }}>{tk.title}</span>
                <AreaBadge area={tk.area} areas={areas} />
              </div>
            ))}
          </div>
        );
      case "habits":
        return (
          <div className="cr-card" key="habits" style={{ marginBottom: 16 }}>
            <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
              <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>Hábitos de hoje</h3>
              <button className="cr-btn ghost" onClick={() => goTo("habits")}>ver tudo</button>
            </div>
            {habits.length === 0 && <p className="cr-empty">Nenhum hábito cadastrado ainda.</p>}
            {habits.map((h) => (
              <div className="cr-list-row" key={h.id}>
                <div className={`cr-checkbox ${h.log[today] ? "checked" : ""}`} onClick={() => toggleHabit(h)}>
                  {h.log[today] && <Check size={13} />}
                </div>
                <span className="cr-list-title" style={{ flex: 1 }}>{h.name}</span>
                <AreaBadge area={h.area} areas={areas} />
              </div>
            ))}
          </div>
        );
      case "upcoming":
        return (
          <div className="cr-card" key="upcoming" style={{ marginBottom: 16 }}>
            <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 16 }}>Próximos prazos</h3>
            {upcoming.length === 0 && <p className="cr-empty">Nada agendado por perto.</p>}
            {upcoming.map((tk) => (
              <div className="cr-list-row" key={tk.id}>
                <span className="cr-chip">{fmtDateShort(tk.dueDate)}</span>
                <span className="cr-list-title" style={{ flex: 1 }}>{tk.title}</span>
                <AreaBadge area={tk.area} areas={areas} />
              </div>
            ))}
          </div>
        );
      case "overdue":
        if (overdue.length === 0) return null;
        return (
          <div className="cr-card" key="overdue" style={{ marginBottom: 16, borderColor: "#E3B5AB" }}>
            <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 16, color: "#A1493C" }}>Atrasadas</h3>
            {overdue.map((tk) => (
              <div className="cr-list-row" key={tk.id}>
                <span className="cr-chip" style={{ background: "#F6DEDA", color: "#A1493C" }}>{fmtDateShort(tk.dueDate)}</span>
                <span className="cr-list-title" style={{ flex: 1 }}>{tk.title}</span>
                <AreaBadge area={tk.area} areas={areas} />
              </div>
            ))}
          </div>
        );
      
      case "distribution": {
        const distData = areas
          .map((a) => ({ label: a.name, color: a.color || "#B0A594", value: tasks.filter((tk) => tk.area === a.id && !tk.done).length }))
          .filter((d) => d.value > 0);
        return (
          <div className="cr-card" key="distribution" style={{ marginBottom: 16 }}>
            <h3 className="cr-serif" style={{ margin: "0 0 12px", fontSize: 16 }}>Tarefas pendentes por área</h3>
            {distData.length === 0
              ? <p className="cr-empty">Nenhuma tarefa pendente para distribuir ainda.</p>
              : <DonutChart data={distData} />}
          </div>
        );
      }
      case "weekCalendar": {
        return <GoogleAgendaView gcal={gcal} setGcal={setGcal} dashboardMode />;
      }
      case "financeCategory": {
        const chartGroup = categoryChartGroupOf(settings);
        const catData = expenseCategoryData(finance, todayStr().slice(0, 7), { group: chartGroup, cards });
        return (
          <div className="cr-card" key="financeCategory" style={{ marginBottom: 16 }}>
            <div className="cr-row" style={{ justifyContent: "space-between" }}>
              <h3 className="cr-serif" style={{ margin: "0 0 12px", fontSize: 16 }}>Gastos por categoria — este mês</h3>
              <button className="cr-btn ghost" onClick={() => goTo("finance")}>ver detalhes</button>
            </div>
            <CategoryGroupSelector value={chartGroup} onChange={(value) => setSettings({ ...settings, categoryChartGroup: value })} />
            {catData.length === 0
              ? <p className="cr-empty">Nada neste grupo este mês.</p>
              : <CategoryExpenseChart data={catData} settings={settings} setSettings={setSettings}
                onCategoryClick={(label) => setFinanceDetail(categoryDetail(finance, todayStr().slice(0, 7), label, { group: chartGroup, cards }))} />}
          </div>
        );
      }
      case "wheelOfLife": {
        const wheelData = wheelDataBySetor(personaldev || []);
        const chartType = settings.wheelChartType || "radar";
        return (
          <div className="cr-card" key="wheelOfLife" style={{ marginBottom: 16 }}>
            <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <h3 className="cr-serif" style={{ margin: "0 0 12px", fontSize: 16 }}>Roda da Vida</h3>
              <div className="cr-row" style={{ gap: 8 }}>
                <ChartTypeToggle value={chartType} onChange={(t) => setSettings({ ...settings, wheelChartType: t })} />
                <button className="cr-btn ghost" onClick={() => goTo("personaldev")}>ver detalhes</button>
              </div>
            </div>
            {wheelData.length === 0
              ? <p className="cr-empty">Nenhum critério cadastrado ainda em Desenvolvimento Pessoal.</p>
              : <WheelOfLifeChart data={wheelData} type={chartType} size={300} />}
          </div>
        );
      }
      case "financeChart": {
        return (
          <div className="cr-card" key="financeChart" style={{ marginBottom: 16 }}>
            <div className="cr-row" style={{ justifyContent: "space-between" }}>
              <h3 className="cr-serif" style={{ margin: "0 0 12px", fontSize: 16 }}>Finanças — últimos meses</h3>
              <button className="cr-btn" onClick={() => goTo("finance")}>Ir para finanças</button>
            </div>
            <FinanceChartContent finance={finance} cards={cards} chartMonth={settings.financeChartMonth || "todos"}
              onChartMonthChange={(value) => setSettings({ ...settings, financeChartMonth: value })} />
          </div>
        );
      }
      case "musicPlayer":
        const songDuration = 210;
        const formatPlayerTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
        return (
          <section className="cr-card" key="musicPlayer" style={{ marginBottom: 16, background: "#8F1111", color: "#FFFDF8", borderColor: "#8F1111" }}>
            <div className="dashboard-music">
              <div className="dashboard-music-player" aria-hidden="true">
                <Music2 size={42} strokeWidth={1.8} />
              </div>
              <div className="dashboard-music-copy">
                <p>“Hoje estou feliz, acordei com o pé direito<br />
                  E eu vou fazer de novo, eu vou fazer muito bem feito”</p>
              </div>
            </div>
          </section>
        );
      case "training":
        return fitness && setFitness ? (
          <TrainingWeekWidget key="training" routines={routines} setRoutines={setRoutines} fitness={fitness} setFitness={setFitness} onOpen={onOpenTraining} />
        ) : null;
      case "goals":
        return (
          <div className="cr-card" key="goals" style={{ marginBottom: 16 }}>
            <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 16 }}>Metas ativas</h3>
            {activeGoals.length === 0 && <p className="cr-empty">Nenhuma meta ativa.</p>}
            {activeGoals.slice(0, 4).map((g) => (
              <div key={g.id} style={{ marginBottom: 10 }}>
                <div className="cr-row" style={{ justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13.5 }}>{g.name}</span>
                  <span className="cr-sub" style={{ margin: 0 }}>{g.progress}%</span>
                </div>
                <div className="cr-progress-track"><div className="cr-progress-fill" style={{ width: `${g.progress}%`, background: progressColor(g.progress) }} /></div>
              </div>
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  // pair non-stats widgets two-by-two for a tidier layout
  const nonStats = widgets.filter((w) => w.id !== "stats" && w.id !== "panorama" && w.id !== "musicPlayer");
  return (
    <div>
      <p className="cr-sub" style={{ marginBottom: 2, textTransform: "capitalize" }}>{dataFmt}</p>
      <h1 className="cr-h1 cr-serif">{greeting.g}{settings.name ? `, ${settings.name}` : ""}! {greeting.emoji}</h1>
      <p className="cr-sub" style={{ fontStyle: "italic" }}>{greeting.sub}</p>
      {widgets.some((w) => w.id === "musicPlayer") && renderWidget("musicPlayer")}
      {settings.quote && !widgets.some((w) => w.id === "musicPlayer")
        && <p className="cr-sub" style={{ fontStyle: "italic", opacity: 0.8 }}>{settings.quote}</p>}

      {widgets.some((w) => w.id === "panorama") && renderWidget("panorama")}

      {widgets.some((w) => w.id === "stats") && renderWidget("stats")}

      {nonStats.map((w) => (
        <div key={w.id} style={{ marginBottom: 26 }}>{renderWidget(w.id)}</div>
      ))}
      {financeDetail && <FinanceDetailModal detail={financeDetail} accounts={accounts} cards={cards} onClose={() => setFinanceDetail(null)}
        onOpenEntry={(tx) => { setFinanceDetail(null); if (onOrigin) onOrigin(tx.sourceRef || { type: "financeEdit", sourceId: tx.id }); }} />}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* TASKS / PLANEJAMENTO                                                    */
/* ---------------------------------------------------------------------- */

function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return localDateStr(d);
}

function startOfWeek(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const day = (d.getDay() + 6) % 7; // segunda = 0
  d.setDate(d.getDate() - day);
  return localDateStr(d);
}

function fmtWeekday(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
}

function TasksView({ tasks, setTasks, areas, embedded }) {
  const [filterArea, setFilterArea] = useState("todas");
  const [filterStatus, setFilterStatus] = useState("todas");
  const ctx = useContext(ListsContext);
  const [editing, setEditing] = useState(null); // task object or "new"
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState("lista");
  const [anchorDate, setAnchorDate] = useState(todayStr());
  const [showDone, setShowDone] = useState(false);
  const [tasksFiltersOpen, setTasksFiltersOpen] = useState(false);
  const doneCount = tasks.filter((t) => t.done).length;
  const selectedStatus = getList("taskStatus").find((status) => status.id === filterStatus);
  const showDoneNow = showDone || !!selectedStatus?.closed;
  const visibleTasks = tasks.filter((t) => showDoneNow || !t.done);

  const filtered = tasks.filter((tk) => {
    if (!showDoneNow && tk.done) return false;
    if (filterArea !== "todas" && tk.area !== filterArea) return false;
    if (filterStatus === "atrasadas" && (tk.done || !tk.dueDate || tk.dueDate >= todayStr())) return false;
    if (filterStatus !== "todas" && filterStatus !== "atrasadas" && taskStatusId(tk) !== filterStatus) return false;
    if (query && !tk.title.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  }).sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

  const save = (data) => { setTasks(upsertById(tasks, data)); };
  const remove = (id) => setTasks(tasks.filter((x) => x.id !== id));
  const toggleDone = (tk) => setTasks(toggleTaskDone(tasks, tk.id));

  const tasksFor = (date) => visibleTasks.filter((tk) => tk.dueDate === date);

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: embedded ? "flex-end" : "space-between", marginBottom: 6, marginTop: embedded ? 12 : 0 }}>
        {!embedded && <div>
          <h1 className="cr-h1 cr-serif">Planejamento</h1>
          <p className="cr-sub">Tarefas, prazos e prioridades, tudo em um só lugar.</p>
        </div>}
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Nova tarefa</button>
      </div>

      <div className="cr-tabbar" style={{ marginTop: 10 }}>
        <button className={`cr-tabbtn ${viewMode === "lista" ? "active" : ""}`} onClick={() => setViewMode("lista")}>Lista</button>
        <button className={`cr-tabbtn ${viewMode === "dia" ? "active" : ""}`} onClick={() => setViewMode("dia")}>Dia</button>
        <button className={`cr-tabbtn ${viewMode === "semana" ? "active" : ""}`} onClick={() => setViewMode("semana")}>Semana</button>
        <button className={`cr-tabbtn ${viewMode === "mes" ? "active" : ""}`} onClick={() => setViewMode("mes")}>Mês</button>
        {doneCount > 0 && (
          <button className="cr-btn ghost" style={{ marginLeft: "auto" }} onClick={() => setShowDone(!showDone)}>
            {showDone ? "Ocultar concluídas" : `Ver concluídas (${doneCount})`}
          </button>
        )}
      </div>

      {viewMode === "lista" && (() => {
        const today = todayStr();
        const weekEnd = addDays(today, 7);
        const groups = [
          ["atrasadas", "Atrasadas", (tk) => !tk.done && tk.dueDate && tk.dueDate < today],
          ["hoje", "Hoje", (tk) => tk.dueDate === today],
          ["semana", "Próximos 7 dias", (tk) => tk.dueDate > today && tk.dueDate <= weekEnd],
          ["depois", "Mais para frente", (tk) => tk.dueDate > weekEnd],
          ["passadas", "Concluídas de dias anteriores", (tk) => tk.done && tk.dueDate && tk.dueDate < today],
          ["semdata", "Sem data", (tk) => !tk.dueDate],
        ];
        const filterCount = (filterArea !== "todas" ? 1 : 0) + (filterStatus !== "todas" ? 1 : 0);
        return (
        <div>
          <div className="cr-row" style={{ margin: "14px 0 10px", flexWrap: "nowrap", gap: 8 }}>
            <div className="cr-task-search">
              <Search size={15} />
              <input className="cr-input" placeholder="Buscar tarefa…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <button type="button" className={`cr-btn ${tasksFiltersOpen || filterCount ? "primary" : ""}`} onClick={() => setTasksFiltersOpen(!tasksFiltersOpen)}>
              <Filter size={14} /> Filtros{filterCount ? ` (${filterCount})` : ""}
            </button>
          </div>
          {tasksFiltersOpen && (
            <div className="cr-card cr-row" style={{ marginBottom: 12, flexWrap: "wrap", gap: 8, padding: 12 }}>
              <select className="cr-select" style={{ maxWidth: 200 }} value={filterArea} onChange={(e) => setFilterArea(e.target.value)}>
                <option value="todas">Todas as áreas</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <select className="cr-select" style={{ maxWidth: 180 }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="todas">Todos os status</option>
                {getList("taskStatus").map((status) => <option key={status.id} value={status.id}>{status.name}</option>)}
                <option value="atrasadas">Atrasadas</option>
              </select>
              <button className="cr-btn ghost" onClick={() => ctx.openAreas()}><SettingsIcon size={13} /> Áreas</button>
              <button className="cr-btn ghost" onClick={() => ctx.openManager("taskStatus")}><SettingsIcon size={13} /> Status</button>
              {filterCount > 0 && <button className="cr-btn ghost" onClick={() => { setFilterArea("todas"); setFilterStatus("todas"); }}>Limpar</button>}
            </div>
          )}
          {filtered.length === 0 && <div className="cr-card"><p className="cr-empty">Nenhuma tarefa encontrada.</p></div>}
          {groups.map(([id, label, test]) => {
            const items = filtered.filter((tk) => test(tk));
            if (!items.length) return null;
            return (
              <div key={id} className="cr-task-group">
                <p className={`cr-task-group-title ${id === "atrasadas" ? "is-late" : ""}`}>{label}<span>{items.length}</span></p>
                <div className="cr-card cr-task-card">
                  {items.map((tk) => {
                    const isOverdue = !tk.done && tk.dueDate && tk.dueDate < today;
                    const area = areas.find((x) => x.id === tk.area);
                    const meta = [
                      tk.dueDate && id !== "hoje" ? `${fmtWeekday(tk.dueDate)}, ${fmtDateShort(tk.dueDate)}` : "",
                      tk.time || "",
                      tk.repeat && tk.repeat !== "nenhuma" ? `↻ ${tk.repeat}` : "",
                      listName("taskStatus", taskStatusId(tk)),
                    ].filter(Boolean);
                    return (
                      <div className={`cr-task-item ${tk.done ? "is-done" : ""}`} key={tk.id}>
                        <div className={`cr-checkbox ${tk.done ? "checked" : ""}`} onClick={() => toggleDone(tk)} role="checkbox" aria-checked={!!tk.done} aria-label="Concluir tarefa">
                          {tk.done && <Check size={13} />}
                        </div>
                        <button type="button" className="cr-task-main" onClick={() => setEditing(tk)}>
                          <span className="cr-task-title">{tk.title}</span>
                          <span className="cr-task-meta">
                            {area && <span className="cr-task-area"><i style={{ background: area.color || "#B0A594" }} />{area.name}</span>}
                            <span style={isOverdue ? { color: "#A1493C" } : undefined}>{meta.join(" · ")}</span>
                          </span>
                        </button>
                        <PriorityChip id={tk.priority} />
                        <span className="cr-task-actions">
                          {tk.link && <button className="cr-btn ghost" title="Abrir link" onClick={() => openExternalLink(tk.link)}><Link2 size={13} /></button>}
                          <button className="cr-btn ghost danger" title="Excluir" onClick={() => remove(tk.id)}><Trash2 size={14} /></button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        );
      })()}

      {viewMode === "dia" && (() => {
        const dayTasks = tasksFor(anchorDate);
        return (
          <div>
            <div className="cr-row" style={{ margin: "14px 0", alignItems: "center" }}>
              <button className="cr-btn ghost" onClick={() => setAnchorDate(addDays(anchorDate, -1))}>←</button>
              <span className="cr-serif" style={{ fontSize: 16, textTransform: "capitalize" }}>
                {new Date(anchorDate + "T00:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
              </span>
              <button className="cr-btn ghost" onClick={() => setAnchorDate(addDays(anchorDate, 1))}>→</button>
              {anchorDate !== todayStr() && <button className="cr-btn ghost" onClick={() => setAnchorDate(todayStr())}>hoje</button>}
            </div>
            <div className="cr-card">
              {dayTasks.length === 0 && <p className="cr-empty">Nada planejado para esse dia.</p>}
              {dayTasks.map((tk) => (
                <div className="cr-list-row cr-task-row" key={tk.id}>
                  <div className={`cr-checkbox ${tk.done ? "checked" : ""}`} onClick={() => toggleDone(tk)}>{tk.done && <Check size={13} />}</div>
                  {tk.time && <span className="cr-chip">{tk.time}</span>}
                  <span className="cr-list-title" style={{ flex: 1, textDecoration: tk.done ? "line-through" : "none" }}>{tk.title}</span>
                  <PriorityChip id={tk.priority} />
                  <AreaBadge area={tk.area} areas={areas} />
                  {tk.link && <button className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={() => openExternalLink(tk.link)}><Link2 size={12} /></button>}
                  <button className="cr-btn ghost" onClick={() => setEditing(tk)}><Pencil size={14} /></button>
                  <button className="cr-btn ghost danger" onClick={() => remove(tk.id)}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {viewMode === "semana" && (() => {
        const weekStart = startOfWeek(anchorDate);
        const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
        return (
          <div>
            <div className="cr-row" style={{ margin: "14px 0", alignItems: "center" }}>
              <button className="cr-btn ghost" onClick={() => setAnchorDate(addDays(anchorDate, -7))}>←</button>
              <span className="cr-serif" style={{ fontSize: 15 }}>{fmtDateShort(weekStart)} – {fmtDateShort(addDays(weekStart, 6))}</span>
              <button className="cr-btn ghost" onClick={() => setAnchorDate(addDays(anchorDate, 7))}>→</button>
              <button className="cr-btn ghost" onClick={() => setAnchorDate(todayStr())}>hoje</button>
            </div>
            <div className="cr-calendar-scroll">
            <div className="cr-grid cr-calendar-grid" style={{ gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
              {days.map((d) => {
                const dayTasks = tasksFor(d);
                const isToday = d === todayStr();
                return (
                  <div key={d} className="cr-card" style={{ padding: 10, minHeight: 140, background: isToday ? "#FBF0E4" : undefined }}>
                    <p className="cr-sub" style={{ margin: 0, textTransform: "capitalize" }}>{fmtWeekday(d)}</p>
                    <p className="cr-serif" style={{ margin: "2px 0 8px", fontSize: 14 }}>{d.slice(8, 10)}</p>
                    {dayTasks.map((tk) => (
                      <div key={tk.id} onClick={() => setEditing(tk)} style={{
                        fontSize: 11.5, padding: "3px 6px", borderRadius: 6, marginBottom: 3, cursor: "pointer",
                        background: tk.done ? "#EFE8DE" : "#F3EDE4", textDecoration: tk.done ? "line-through" : "none",
                      }}>{tk.time ? `${tk.time} ` : ""}{tk.title}</div>
                    ))}
                  </div>
                );
              })}
            </div>
            </div>
          </div>
        );
      })()}

      {viewMode === "mes" && (() => {
        const [y, m] = anchorDate.slice(0, 7).split("-").map(Number);
        const firstOfMonth = `${y}-${String(m).padStart(2, "0")}-01`;
        const gridStart = startOfWeek(firstOfMonth);
        const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
        const monthName = new Date(firstOfMonth + "T00:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
        return (
          <div>
            <div className="cr-row" style={{ margin: "14px 0", alignItems: "center" }}>
              <button className="cr-btn ghost" onClick={() => setAnchorDate(addDays(firstOfMonth, -1))}>←</button>
              <span className="cr-serif" style={{ fontSize: 15, textTransform: "capitalize" }}>{monthName}</span>
              <button className="cr-btn ghost" onClick={() => setAnchorDate(addDays(firstOfMonth, 32))}>→</button>
            </div>
            <div className="cr-calendar-scroll">
            <div className="cr-grid cr-calendar-grid" style={{ gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
              {["seg", "ter", "qua", "qui", "sex", "sáb", "dom"].map((d) => (
                <p key={d} className="cr-sub" style={{ margin: 0, textAlign: "center", textTransform: "capitalize" }}>{d}</p>
              ))}
              {cells.map((d) => {
                const inMonth = d.slice(0, 7) === anchorDate.slice(0, 7);
                const count = tasksFor(d).length;
                const isToday = d === todayStr();
                return (
                  <div key={d}
                    onClick={() => { setAnchorDate(d); setViewMode("dia"); }}
                    style={{
                      cursor: "pointer", borderRadius: 8, padding: "6px 4px", minHeight: 46, textAlign: "center",
                      opacity: inMonth ? 1 : 0.35, background: isToday ? "#FBF0E4" : "#fff", border: "1px solid var(--line)",
                    }}>
                    <div style={{ fontSize: 12.5 }}>{Number(d.slice(8, 10))}</div>
                    {count > 0 && <div style={{ fontSize: 10, color: "var(--clay)", marginTop: 2 }}>{count} tarefa{count > 1 ? "s" : ""}</div>}
                  </div>
                );
              })}
            </div>
            </div>
          </div>
        );
      })()}

      {editing && (
        <TaskModal task={editing === "new" ? null : editing} areas={areas} onSave={save} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

function TaskModal({ task, areas, onSave, onClose }) {
  const [form, setForm] = useState(task
    ? { ...task, status: taskStatusId(task) }
    : { title: "", area: areas[0]?.id, priority: "media", dueDate: todayStr(), time: "", link: "", done: false, status: defaultTaskStatus(false).id });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={task ? "Editar tarefa" : "Nova tarefa"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Título</label>
        <input className="cr-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Área</label>
        <AreaSelect value={form.area} onChange={(v) => setForm({ ...form, area: v })} areas={areas} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Data</label>
          <input type="date" className="cr-input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Horário (opcional)</label>
          <input type="time" className="cr-input" value={form.time || ""} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Prioridade</label>
          <ManagedSelect listKey="priority" value={form.priority} onChange={(v) => setForm({ ...form, priority: v })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Status</label>
        <ManagedSelect listKey="taskStatus" value={form.status} onChange={(v) => {
          const done = isClosedItem("taskStatus", v);
          setForm({ ...form, status: v, done, doneAt: done ? (form.doneAt || todayStr()) : "" });
        }} /></div>
      <div className="cr-field"><label className="cr-label">Repetir</label>
        <select className="cr-select" value={form.repeat || "nenhuma"} onChange={(e) => setForm({ ...form, repeat: e.target.value })}>
          <option value="nenhuma">Não repete</option><option value="diaria">Todo dia</option><option value="semanal">Toda semana</option>
          <option value="quinzenal">A cada 15 dias</option><option value="mensal">Todo mês</option>
        </select>
        {form.repeat && form.repeat !== "nenhuma" && <p className="cr-sub" style={{ marginTop: 4 }}>Ao concluir, a próxima já é criada sozinha.</p>}
      </div>
      <div className="cr-field"><label className="cr-label">Link (reunião, evento…)</label>
        <input className="cr-input" value={form.link || ""} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* GOALS / METAS                                                          */
/* ---------------------------------------------------------------------- */

function GoalsView({ goals, setGoals, areas }) {
  const ctx = useContext(ListsContext);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [filterStatus, setFilterStatus] = useState("todos");
  const [filterArea, setFilterArea] = useState("todas");
  const [viewAll, setViewAll] = useState(false);
  const save = (data) => { setGoals(upsertById(goals, data)); };
  const remove = (id) => setGoals(goals.filter((x) => x.id !== id));
  const updateGoal = (data) => {
    setGoals(upsertById(goals, data));
    setViewing(data);
  };

  const filtered = goals.filter((g) => {
    if (filterStatus !== "todos" && g.status !== filterStatus) return false;
    if (filterArea !== "todas" && g.area !== filterArea) return false;
    return true;
  });

  const active = filtered.filter((g) => !isClosedItem("goalStatus", g.status));
  const finished = filtered.filter((g) => isClosedItem("goalStatus", g.status));

  const byArea = (list) => {
    const map = {};
    list.forEach((g) => {
      const key = g.area || "outros";
      map[key] = map[key] || [];
      map[key].push(g);
    });
    return areas
      .map((a) => ({ area: a, items: map[a.id] || [] }))
      .filter((grp) => grp.items.length > 0);
  };

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="cr-h1 cr-serif">Metas</h1>
          <p className="cr-sub">Objetivos de curto, médio e longo prazo.</p>
        </div>
        <div className="cr-row cr-add-row">
          <CardFieldsTabButton tab="goals" />
          <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Nova meta</button>
        </div>
      </div>
      {(() => {
        const gm = goalsMood(goals);
        return (
          <div className="cr-card" style={{ margin: "14px 0", display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <PandaMood mood={gm.mood} />
            <div>
              <p className="cr-label" style={{ marginBottom: 4 }}>Como estão suas metas</p>
              <p className="cr-serif" style={{ fontSize: 15, margin: 0 }}>{gm.message}</p>
            </div>
          </div>
        );
      })()}
      <div className="cr-row" style={{ margin: "14px 0", flexWrap: "wrap" }}>
        <select className="cr-select" style={{ maxWidth: 190 }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="todos">Todos os status</option>
          {getList("goalStatus").map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
        </select>
        <button className="cr-btn" title="Gerenciar opções (criar, renomear, excluir, reordenar)" onClick={() => ctx.openManager("goalStatus")}><SettingsIcon size={13} /> Gerenciar status</button>
        <select className="cr-select" style={{ maxWidth: 190 }} value={filterArea} onChange={(e) => setFilterArea(e.target.value)}>
          <option value="todas">Todas as categorias</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <button className="cr-btn" title="Gerenciar opções (criar, renomear, excluir, reordenar)" onClick={() => ctx.openAreas()}><SettingsIcon size={13} /> Gerenciar categorias</button>
        <button className="cr-btn ghost" onClick={() => setViewAll(!viewAll)}>{viewAll ? "Ver por categoria" : "Visualizar todos"}</button>
      </div>

      {filtered.length === 0 && <p className="cr-empty">Nenhuma meta encontrada com esse filtro.</p>}

      {viewAll ? (
        <div className="cr-grid cr-grid-2">
          {filtered.map((g) => <GoalCard key={g.id} g={g} areas={areas} onView={() => setViewing(g)} onEdit={() => setEditing(g)} onRemove={() => remove(g.id)} onCustomize={(patch) => save({ ...g, ...patch })} />)}
        </div>
      ) : (
        <div>
          {byArea(active).map(({ area, items }) => (
            <div key={area.id} style={{ marginBottom: 22 }}>
              <SectionTitle title={area.name} count={`${items.length} ${items.length === 1 ? "meta" : "metas"}`} />
              <div className="cr-grid cr-grid-2">
                {items.map((g) => <GoalCard key={g.id} g={g} areas={areas} onView={() => setViewing(g)} onEdit={() => setEditing(g)} onRemove={() => remove(g.id)} onCustomize={(patch) => save({ ...g, ...patch })} />)}
              </div>
            </div>
          ))}
          {finished.length > 0 && (
            <div style={{ marginTop: 28, paddingTop: 18, borderTop: "1px solid var(--line)" }}>
              <SectionTitle title="Concluídas" count={`${finished.length}`} />
              <div className="cr-grid cr-grid-2">
                {finished.map((g) => <GoalCard key={g.id} g={g} areas={areas} onView={() => setViewing(g)} onEdit={() => setEditing(g)} onRemove={() => remove(g.id)} onCustomize={(patch) => save({ ...g, ...patch })} dimmed />)}
              </div>
            </div>
          )}
        </div>
      )}

      {editing && <GoalModal goal={editing === "new" ? null : editing} areas={areas} onSave={save} onClose={() => setEditing(null)} />}
      {viewing && <GoalDetailsModal goal={viewing} areas={areas} onChange={updateGoal}
        onEdit={() => { setEditing(viewing); setViewing(null); }} onClose={() => setViewing(null)} />}
    </div>
  );
}

function GoalCard({ g, areas, onView, onEdit, onRemove, onCustomize, dimmed }) {
  return (
    <div className={`cr-card ${personalizedCardClass(g)}`} role="button" tabIndex={0} onClick={onView}
      onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onView(); } }}
      style={{ cursor: "pointer", ...(dimmed ? { opacity: 0.75 } : {}), ...personalizedCardStyle(g) }}>
      {cardFieldShown("goals", "image") && (g.image ? (
        <CardImage item={g} src={g.image} style={{ borderRadius: 10, marginBottom: 8 }} />
      ) : (
        <CardImagePlaceholder label="Sem imagem" />
      ))}
      <div className="cr-row cr-card-heading">
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>{g.name}</h3>
        <div className="cr-card-heading-actions">
          <button className="cr-btn ghost" aria-label="Editar meta" title="Editar" onClick={(event) => { event.stopPropagation(); onEdit(); }}><Pencil size={14} /></button>
          <button className="cr-btn ghost danger" aria-label="Excluir meta" title="Excluir" onClick={(event) => { event.stopPropagation(); onRemove(); }}><Trash2 size={14} /></button>
        </div>
      </div>
      <div className="cr-row" style={{ margin: "8px 0" }}>
        {cardFieldShown("goals", "area") && <AreaBadge area={g.area} areas={areas} />}
        {cardFieldShown("goals", "status") && <span className="cr-chip">{listName("goalStatus", g.status)}</span>}
        {cardFieldShown("goals", "topic") && <CardTopicChip item={g} />}
        {cardFieldShown("goals", "deadline") && g.deadline && <span className="cr-chip">até {fmtDateShort(g.deadline)}</span>}
      </div>
      {cardFieldShown("goals", "note") && <CardExtraText item={g} />}
      {cardFieldShown("goals", "progress") && <>
        <div className="cr-progress-track"><div className="cr-progress-fill" style={{ width: `${g.progress}%`, background: progressColor(g.progress) }} /></div>
        <p className="cr-sub" style={{ marginTop: 6 }}>{g.progress}% concluído</p>
      </>}
      {cardFieldShown("goals", "details") && <p className="cr-sub" style={{ marginTop: 6 }}>Abrir detalhes da meta</p>}
    </div>
  );
}

function GoalDetailsModal({ goal, areas, onChange, onEdit, onClose }) {
  const [tab, setTab] = useState("detalhes");
  const [actionText, setActionText] = useState("");
  const actionPlan = Array.isArray(goal.actionPlan) ? goal.actionPlan : [];
  const addAction = () => {
    const text = actionText.trim();
    if (!text) return;
    onChange({ ...goal, actionPlan: [...actionPlan, { id: uid(), text, done: false }] });
    setActionText("");
  };
  const toggleAction = (id) => onChange({
    ...goal,
    actionPlan: actionPlan.map((action) => action.id === id ? { ...action, done: !action.done } : action),
  });
  const removeAction = (id) => onChange({ ...goal, actionPlan: actionPlan.filter((action) => action.id !== id) });
  return (
    <Modal title={goal.name} onClose={onClose}>
      <div className="cr-tabbar">
        <button className={`cr-tabbtn ${tab === "detalhes" ? "active" : ""}`} onClick={() => setTab("detalhes")}>Detalhes</button>
        <button className={`cr-tabbtn ${tab === "plano" ? "active" : ""}`} onClick={() => setTab("plano")}>Plano de Ação</button>
      </div>
      {tab === "detalhes" ? (
        <div style={{ marginTop: 12 }}>
          {goal.image && <CardImage item={goal} src={goal.image} style={{ borderRadius: 10 }} />}
          <div className="cr-row" style={{ margin: "10px 0", flexWrap: "wrap" }}>
            <AreaBadge area={goal.area} areas={areas} />
            <span className="cr-chip">{listName("goalStatus", goal.status)}</span>
            <CardTopicChip item={goal} />
            {goal.deadline && <span className="cr-chip">até {fmtDateShort(goal.deadline)}</span>}
          </div>
          <div className="cr-progress-track"><div className="cr-progress-fill" style={{ width: `${goal.progress}%`, background: progressColor(goal.progress) }} /></div>
          <p className="cr-sub">{goal.progress}% concluído</p>
          {goal.note && <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{goal.note}</p>}
          {goal.link && <button className="cr-btn ghost" onClick={() => openExternalLink(goal.link)}><Link2 size={13} /> Abrir link</button>}
          <button className="cr-btn" style={{ marginTop: 14 }} onClick={onEdit}><Pencil size={13} /> Editar informações</button>
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          <div className="cr-row">
            <input className="cr-input" aria-label="Nova etapa" placeholder="Adicionar tarefa ou etapa…" value={actionText}
              onChange={(event) => setActionText(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addAction()} />
            <button className="cr-btn primary" onClick={addAction} disabled={!actionText.trim()}><Plus size={14} /> Adicionar</button>
          </div>
          {!actionPlan.length && <p className="cr-empty">Adicione as tarefas e etapas necessárias para alcançar esta meta.</p>}
          {actionPlan.map((action) => (
            <div className="cr-list-row" key={action.id}>
              <button type="button" className={`cr-checkbox ${action.done ? "checked" : ""}`} aria-label={action.done ? "Reabrir etapa" : "Concluir etapa"} onClick={() => toggleAction(action.id)}>
                {action.done && <Check size={13} />}
              </button>
              <span className="cr-list-title" style={{ flex: 1, textDecoration: action.done ? "line-through" : "none" }}>{action.text}</span>
              <button className="cr-btn ghost danger" aria-label="Excluir etapa" onClick={() => removeAction(action.id)}><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

function GoalModal({ goal, areas, onSave, onClose }) {
  const [form, setForm] = useState(goal || { name: "", area: areas[0]?.id, deadline: "", progress: 0, status: "em andamento", note: "", link: "", image: "" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={goal ? "Editar meta" : "Nova meta"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <ImagePickerField label="Imagem de capa" value={form.image} onChange={(v) => setForm({ ...form, image: v })} />
      <div className="cr-field"><label className="cr-label">Área</label>
        <AreaSelect value={form.area} onChange={(v) => setForm({ ...form, area: v })} areas={areas} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Prazo</label>
          <input type="date" className="cr-input" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Status</label>
          <ManagedSelect listKey="goalStatus" value={form.status} onChange={(v) => setForm({ ...form, status: v })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Progresso: {form.progress}%</label>
        <input type="range" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} style={{ width: "100%" }} /></div>
      <div className="cr-field"><label className="cr-label">Link (opcional)</label>
        <input className="cr-input" value={form.link || ""} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Notas / motivo</label>
        <textarea className="cr-textarea" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}
function last7Days() {
  const arr = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    arr.push(localDateStr(d));
  }
  return arr;
}

function streakFor(habit) {
  return habitStreak(habit.log, todayStr());
}

function HabitsView({ habits, setHabits, areas }) {
  const [editing, setEditing] = useState(null);
  const days = last7Days();
  const save = (data) => { setHabits(upsertById(habits, data, { log: {} })); };
  const remove = (id) => setHabits(habits.filter((x) => x.id !== id));
  const toggle = (h, day) => {
    const log = { ...h.log };
    if (log[day]) delete log[day]; else log[day] = true;
    setHabits(habits.map((x) => x.id === h.id ? { ...x, log } : x));
  };

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="cr-h1 cr-serif">Hábitos</h1>
          <p className="cr-sub">Consistência dos últimos 7 dias.</p>
        </div>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo hábito</button>
      </div>

      <div className="cr-card" style={{ marginTop: 16 }}>
        <div className="cr-row" dir="ltr" style={{ paddingLeft: 172, marginBottom: 8, flexDirection: "row" }}>
          {days.map((d) => <span key={d} className="cr-sub" style={{ width: 30, textAlign: "center", margin: 0 }}>{d.slice(8, 10)}</span>)}
        </div>
        {habits.length === 0 && <p className="cr-empty">Nenhum hábito cadastrado ainda.</p>}
        {habits.map((h) => (
          <div className="cr-list-row" key={h.id} dir="ltr" style={{ flexDirection: "row" }}>
            <div style={{ width: 150, flexShrink: 0 }}>
              <div style={{ fontSize: 13.5 }}>{h.name}</div>
              <div className="cr-row" style={{ gap: 4 }}><AreaBadge area={h.area} areas={areas} /></div>
            </div>
            <div className="cr-row" dir="ltr" style={{ gap: 0, flexDirection: "row" }}>
              {days.map((d) => (
                <div key={d} onClick={() => toggle(h, d)}
                  className={`cr-checkbox ${h.log[d] ? "checked" : ""}`}
                  style={{ width: 26, height: 26, margin: "0 2px" }}>
                  {h.log[d] && <Check size={12} />}
                </div>
              ))}
            </div>
            <span className="cr-chip" style={{ marginLeft: 8 }}><Flame size={12} style={{ marginRight: 3 }} />{streakFor(h)}</span>
            <button className="cr-btn ghost" onClick={() => setEditing(h)}><Pencil size={14} /></button>
            <button className="cr-btn ghost danger" onClick={() => remove(h.id)}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      {editing && <HabitModal habit={editing === "new" ? null : editing} areas={areas} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}

function HabitModal({ habit, areas, onSave, onClose }) {
  const [form, setForm] = useState(habit || { name: "", area: areas[0]?.id, frequency: "diario" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={habit ? "Editar hábito" : "Novo hábito"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Área</label>
        <AreaSelect value={form.area} onChange={(v) => setForm({ ...form, area: v })} areas={areas} /></div>
      <div className="cr-field"><label className="cr-label">Frequência</label>
        <ManagedSelect listKey="habitFrequency" value={form.frequency} onChange={(v) => setForm({ ...form, frequency: v })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* FINANCE — sistema financeiro inteligente                                */
/* ---------------------------------------------------------------------- */

function addMonths(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const base = new Date(y, m - 1 + n, 1);
  const lastDay = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  base.setDate(Math.min(d, lastDay));
  return localDateStr(base);
}

function effectiveStatus(tx) {
  const today = todayStr();
  if ((tx.status === "agendado" || tx.status === "pendente") && tx.date < today) return "atrasado";
  return tx.status || "pago";
}

function monthLabel(m) {
  const [y, mo] = m.split("-");
  const names = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${names[Number(mo) - 1]}/${y.slice(2)}`;
}

// Gráfico dos últimos meses: entradas = renda recebida; saídas = Gasto do mês (fora do cartão + faturas pagas).
function financeChartMonths(finance, cards = []) {
  const map = {};
  // todos os meses com movimento, inclusive o de uma fatura paga sem lançamento datado nele
  monthsWithActivity(finance, cards).forEach((month) => {
    map[month] = { month: monthLabel(month), _m: month, entrada: 0, saida: 0 };
  });
  finance.forEach((entry) => {
    if (typeof entry.date !== "string" || entry.status === "cancelado") return;
    const month = entry.date.slice(0, 7);
    if (map[month] && entry.type === "entrada" && (!entry.status || entry.status === "pago")) map[month].entrada += Number(entry.amount) || 0;
  });
  return Object.values(map)
    .map((entry) => ({ ...entry, saida: monthGroups(finance, cards, entry._m).spent.total }))
    .filter((entry) => entry.entrada > 0 || entry.saida > 0)
    .sort((a, b) => a._m.localeCompare(b._m));
}

function FinanceChartContent({ finance, cards = [], chartMonth, onChartMonthChange }) {
  const months = financeChartMonths(finance, cards);
  const chartData = chartMonth === "todos"
    ? months.slice(-6)
    : months.filter((entry) => entry._m === chartMonth);

  return (
    <>
      <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap" }}>
        <p className="cr-label" style={{ margin: 0 }}>{chartMonth === "todos" ? "Últimos meses" : `Movimentação de ${monthLabel(chartMonth)}`}</p>
        <select className="cr-select" aria-label="Selecionar mês do gráfico" value={chartMonth}
          onChange={(event) => onChartMonthChange(event.target.value)}>
          <option value="todos">Últimos 6 meses</option>
          {months.slice().reverse().map((entry) => <option key={entry._m} value={entry._m}>{monthLabel(entry._m)}</option>)}
        </select>
      </div>
      {chartData.length === 0
        ? <p className="cr-empty">Nenhum lançamento financeiro ainda.</p>
        : <MiniBarChartFinance data={chartData} height={220} />}
      <p className="cr-sub" style={{ margin: "6px 0 0", fontSize: 12 }}>Saídas = gasto do mês (o que saiu da conta: fora do cartão e faturas pagas).</p>
    </>
  );
}

function dateInMonth(month, day) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return `${month}-${String(Math.min(Math.max(1, Number(day) || 1), lastDay)).padStart(2, "0")}`;
}

function cardInvoiceWindow(card, dueMonth) {
  const closingDay = Number(card.closingDay) || 1;
  const dueDay = Number(card.dueDay) || 1;
  const closeMonth = dueDay <= closingDay ? addMonths(`${dueMonth}-01`, -1).slice(0, 7) : dueMonth;
  const closeDate = dateInMonth(closeMonth, closingDay);
  const previousClose = dateInMonth(addMonths(closeDate, -1).slice(0, 7), closingDay);
  return { closeDate, previousClose, dueDate: dateInMonth(dueMonth, dueDay) };
}

const CATEGORY_PALETTE = ["#C9A57E", "#D9A79A", "#97A587", "#A99BC0", "#9DB4BE", "#D6A98C", "#B7A6C9", "#E0AFA6"];
const EXPENSE_CLASS_LABEL = {
  fixed: "Fixo",
  variable: "Variável",
  recurring: "Recorrente",
  one_time: "Pontual",
  procedure: "Procedimento",
  hobby: "Hobby / lazer",
  reserve: "Transferência para reserva",
  investment: "Investimento",
};

// Gráfico por categoria: usa os grupos do mês (mesma regra da caixa de resumo). As faturas pagas entram como
// a categoria "Fatura do cartão" (as compras delas já saíram da conta juntas).
const CATEGORY_GROUP_OPTIONS = [
  { id: "all", label: "Tudo comprometido" }, { id: "spent", label: "Gasto do mês" }, { id: "scheduled", label: "Agendados" },
  { id: "credit", label: "Crédito" }, { id: "planned", label: "Previstos" },
];
function categoryGroupEntries(finance, month, { group = "all", cards = [] } = {}) {
  const groups = monthGroups(finance, cards, month);
  const keys = group === "all" ? MONTH_GROUP_KEYS : [group];
  return keys.flatMap((key) => [
    ...groups[key].items,
    ...groups[key].lines.map((line, index) => ({ id: `line:${key}:${index}`, type: "saida", desc: line.label, category: "Fatura do cartão", amount: line.amount, date: `${month}-01`, _line: true })),
  ]);
}

function categoryDetail(finance, month, label, options = {}) {
  const groupLabel = CATEGORY_GROUP_OPTIONS.find((option) => option.id === (options.group || "all"))?.label || "";
  const entries = categoryGroupEntries(finance, month, options).filter((f) => (f.category || "Outros") === label);
  return {
    title: `${label} · ${monthLabel(month)}`,
    note: `${groupLabel}: os mesmos lançamentos do gráfico.`,
    groups: [{ label: "", sign: 1, items: entries.filter((f) => !f._line), lines: entries.filter((f) => f._line).map((f) => ({ label: f.desc, amount: f.amount })) }],
  };
}

function expenseCategoryData(finance, month, options = {}) {
  const catMap = {};
  categoryGroupEntries(finance, month, options).forEach((f) => {
    const cat = f.category || "Outros";
    catMap[cat] = (catMap[cat] || 0) + Math.round((Number(f.amount) || 0) * 100);
  });
  return Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value], i) => ({ label, value: value / 100, color: CATEGORY_PALETTE[i % CATEGORY_PALETTE.length] }));
}

// Seletor do grupo mostrado no gráfico por categoria (fica salvo e vale para Finanças e Dashboard).
function CategoryGroupSelector({ value, onChange }) {
  return (
    <div className="cr-catchart-types" role="group" aria-label="Grupo mostrado no gráfico" style={{ marginBottom: 8 }}>
      {CATEGORY_GROUP_OPTIONS.map((option) => (
        <button key={option.id} type="button" className={`cr-tabbtn ${value === option.id ? "active" : ""}`} aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}>
          {option.id !== "all" && <MonthGroupDot group={option.id} />}{option.label}
        </button>
      ))}
    </div>
  );
}

function categoryChartGroupOf(settings) {
  return CATEGORY_GROUP_OPTIONS.some((option) => option.id === settings?.categoryChartGroup) ? settings.categoryChartGroup : "all";
}

function generateRecurringOccurrences(base, monthsAhead) {
  const recurringId = uid();
  const list = [{ ...base, id: uid(), recurringId, status: base.date <= todayStr() ? "pago" : "agendado" }];
  for (let i = 1; i <= monthsAhead; i++) {
    list.push({ ...base, id: uid(), date: addMonths(base.date, i), recurringId, status: "agendado" });
  }
  return list;
}

const STATUS_LABEL = new Proxy({}, { get: (_, st) => (st === "atrasado" ? "Atrasado" : listName("financeStatus", st)) });

function PandaMood({ mood, size = 110 }) {
  const mouthPath = mood === "happy" ? "M 38 72 Q 55 86 72 72" : mood === "sad" ? "M 38 80 Q 55 66 72 80" : "M 40 74 L 70 74";
  const eyeOffsetY = mood === "sad" ? 2 : mood === "happy" ? -1 : 0;
  const patchRotL = mood === "sad" ? -8 : mood === "happy" ? 8 : 0;
  const patchRotR = mood === "sad" ? 8 : mood === "happy" ? -8 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 110 110">
      <circle cx="22" cy="20" r="14" fill="#2E2A25" />
      <circle cx="88" cy="20" r="14" fill="#2E2A25" />
      <circle cx="55" cy="55" r="42" fill="#FBF7F2" stroke="#E9E1D6" strokeWidth="2" />
      <ellipse cx="38" cy="52" rx="13" ry="16" fill="#2E2A25" transform={`rotate(${patchRotL} 38 52)`} />
      <ellipse cx="72" cy="52" rx="13" ry="16" fill="#2E2A25" transform={`rotate(${patchRotR} 72 52)`} />
      <circle cx="38" cy={52 + eyeOffsetY} r="4.5" fill="#fff" />
      <circle cx="72" cy={52 + eyeOffsetY} r="4.5" fill="#fff" />
      <circle cx="38" cy={53 + eyeOffsetY} r="2.2" fill="#2E2A25" />
      <circle cx="72" cy={53 + eyeOffsetY} r="2.2" fill="#2E2A25" />
      <ellipse cx="55" cy="64" rx="4" ry="3" fill="#2E2A25" />
      <path d={mouthPath} stroke="#2E2A25" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {mood === "happy" && (
        <>
          <circle cx="24" cy="66" r="5.5" fill="#E3B5AB" opacity="0.55" />
          <circle cx="86" cy="66" r="5.5" fill="#E3B5AB" opacity="0.55" />
        </>
      )}
    </svg>
  );
}

// Renda líquida prevista do Planejamento (mesma conta da aba Planejamento).
function planExpectedNet(plan) {
  const p = plan || {};
  if (Number(p.netSalary) > 0) return Number(p.netSalary);
  const deductions = Array.isArray(p.deductions)
    ? p.deductions.reduce((total, row) => total + (Number(row.amount) || 0), 0)
    : Number(p.deductions) || 0;
  return Math.max(0, (Number(p.grossSalary) || 0) + (Number(p.extraIncome) || 0) - deductions);
}

function spendingStatusFor(finance, settings, cards, month, investments = []) {
  return monthSpendingStatus(finance, settings?.financePlan, month, {
    cards, expectedIncome: planExpectedNet(settings?.financePlan), investments, investmentGoals: settings?.investmentGoals || {},
  });
}

// Detalhe "como é calculado": o que entrou no gasto do mês e qual regra gerou a frase.
// Grupos do mês (8ª rodada): rótulo, cor e ícone de cada um, iguais em toda a visão mensal.
const MONTH_GROUP_META = {
  spent: { label: "Gasto do mês", short: "gastos", color: "#5C7A56", hint: "Pago fora do cartão e faturas pagas." },
  scheduled: { label: "Agendados/Pendentes", short: "agendados", color: "#B4781F", hint: "Fora do cartão, lançado e ainda não pago." },
  credit: { label: "Parcelas do mês (crédito)", short: "crédito", color: "#3F6C9E", hint: "Compras no crédito da fatura do mês ainda aberta." },
  planned: { label: "Gastos previstos", short: "previstos", color: "#A99BC0", hint: "Planejado, que ainda não aconteceu." },
  investments: { label: "Investimentos", short: "investimentos", color: "#4E8C84", hint: "Meta de investimento do mês: o que já foi aportado mais o que ainda falta investir (aba Investimentos)." },
};
const MONTH_GROUP_KEYS = ["spent", "scheduled", "credit", "planned"];
// Total comprometido: os 4 grupos de gastos + investimentos do mês
const COMMITTED_KEYS = [...MONTH_GROUP_KEYS, "investments"];

function MonthGroupDot({ group }) {
  return <span className="cr-group-dot" style={{ background: MONTH_GROUP_META[group].color }} aria-hidden="true" />;
}

// Lista de um ou mais grupos para o painel de detalhe (o total da lista é o número do bloco).
function monthGroupDetail(groups, keys, title, extra = {}) {
  return {
    title,
    groups: keys.map((key) => ({ label: keys.length > 1 ? MONTH_GROUP_META[key].label : "", sign: 1, items: groups[key].items, lines: groups[key].lines })),
    note: keys.length === 1 ? MONTH_GROUP_META[keys[0]].hint : "",
    ...extra,
  };
}

// Bloco Investimentos: aportes do mês (os mesmos que somam o "investido") + o que falta da meta.
function investmentsDetail(groups, month, goToInvestments) {
  const I = groups.investments;
  return {
    title: `Investimentos · ${monthLabel(month)}`,
    totalLabel: "Investimentos no total comprometido",
    note: I.goal === null
      ? "Sem meta de investimento para este mês: só os aportes já feitos entram no total comprometido."
      : `Meta do mês ${fmtBRL(I.goal)} · investido ${fmtBRL(I.invested)} · ${I.remaining > 0 ? `falta ${fmtBRL(I.remaining)}` : I.exceeded > 0 ? `meta batida (+${fmtBRL(I.exceeded)})` : "meta batida"}.`,
    extra: (
      <div className="cr-row" style={{ marginBottom: 10 }}>
        <button type="button" className="cr-btn" onClick={goToInvestments}>{I.goal === null ? "Definir a meta na aba Investimentos" : "Ir para a aba Investimentos"}</button>
      </div>
    ),
    groups: [
      { label: "Aportes do mês", sign: 1, items: I.items, showEmpty: true },
      { label: "Falta investir", sign: 1, items: [], lines: I.lines },
    ],
  };
}

function spendingRuleDetail(status, month) {
  const pct = status.pct === null ? "—" : `${Math.round(status.pct * 100)}%`;
  const baseText = status.baseSource === "received" ? `renda recebida no mês (${fmtBRL(status.base)})`
    : status.baseSource === "expected" ? `renda prevista no Planejamento (${fmtBRL(status.base)}), porque nada foi recebido ainda`
    : "nenhuma renda registrada";
  const g = status.groups;
  return {
    title: `Como é calculado · ${monthLabel(month)}`,
    totalLabel: "Total comprometido",
    extra: (
      <div className="cr-rule-box">
        <p><strong>Frase:</strong> {status.message}</p>
        <p><strong>Regra que gerou a frase:</strong> {status.rule}</p>
        <p><strong>Conta:</strong> total comprometido {fmtBRL(status.spent)} ({fmtBRL(g.spent.total)} gastos + {fmtBRL(g.scheduled.total)} agendados + {fmtBRL(g.credit.total)} crédito + {fmtBRL(g.planned.total)} previstos + {fmtBRL(g.investments.total)} investimentos) ÷ {baseText} = <strong>{pct}</strong>
          {status.average > 0 ? ` · média dos 3 meses anteriores: ${fmtBRL(status.average)}` : ""}</p>
        <ul>
          <li>Acima de 100% da renda: "passou do orçamento"</li>
          <li>De 85% a 100%: "atenção, gastos altos"</li>
          <li>Mais de 25% acima da média dos 3 meses anteriores: "gastando acima da média"</li>
          <li>De 60% a 85%: "dentro do orçamento, mas de olho"</li>
          <li>Abaixo de 60%: "economizando bem"</li>
        </ul>
        <p className="cr-sub" style={{ margin: 0 }}>Gasto do mês: pago fora do cartão e faturas pagas. Agendados: fora do cartão, lançados e não pagos. Crédito: compras da fatura do mês ainda aberta. Previstos: planejado que ainda não aconteceu. Investimentos: a meta do mês da aba Investimentos (o que já foi aportado + o que falta). Transferências para reserva não entram.</p>
      </div>
    ),
    groups: COMMITTED_KEYS.map((key) => ({ label: MONTH_GROUP_META[key].label, sign: 1, items: g[key].items, lines: g[key].lines, showEmpty: true })),
  };
}

// Disponível em forma de conta: renda do mês − cada grupo do Total comprometido = Disponível.
// Os números vêm dos mesmos grupos da caixa (a mesma função calcula o total e o disponível).
function availableAccountDetail(status, month, openGroup) {
  const g = status.groups;
  const baseLabel = status.baseSource === "expected" ? "Renda prevista do mês (Planejamento)" : status.baseSource === "received" ? "Renda recebida no mês" : "Renda do mês";
  const row = (label, amount, sign, key) => (
    <button key={label} type="button" className="cr-detail-row" disabled={!key} onClick={key ? () => openGroup(key) : undefined}
      title={key ? "Ver a lista deste grupo" : undefined}>
      <span className="cr-detail-desc"><strong>{sign}{label}</strong></span>
      <span className="cr-detail-amount">{fmtBRL(amount)}</span>
    </button>
  );
  return {
    title: `Disponível · ${monthLabel(month)}`,
    note: "Quanto sobra para gastar: renda do mês menos o Total comprometido (gasto do mês, agendados/pendentes, parcelas, previstos e a meta de investimento). Toque num grupo para ver a lista.",
    hideEmpty: true,
    hideTotal: true,
    extra: (
      <div className="cr-detail-group">
        {row(baseLabel, status.base, "", null)}
        {COMMITTED_KEYS.map((key) => row(MONTH_GROUP_META[key].label, g[key].total, "− ", key))}
        <div className="cr-detail-total">
          <span>= Disponível</span>
          <strong style={{ color: g.available < 0 ? "#A1493C" : undefined }}>{status.base > 0 ? fmtBRL(g.available) : "—"}</strong>
        </div>
        {status.base > 0 && g.available < 0 && <p className="cr-sub" style={{ margin: "6px 0 0", color: "#A1493C" }}>Você já comprometeu mais do que sua renda do mês.</p>}
        {status.base <= 0 && <p className="cr-sub" style={{ margin: "6px 0 0" }}>Ainda não há renda ou orçamento definido para este mês.</p>}
      </div>
    ),
    groups: [],
  };
}

function availableDetail(status, incomeItems, month) {
  return {
    title: `Disponível · ${monthLabel(month)}`,
    totalLabel: "Disponível",
    note: `Renda do mês menos o Gasto do mês e os aportes já feitos em investimentos (o que já saiu da conta). Crédito, agendados, previstos e o que ainda falta investir não descontam aqui.${status.baseSource === "expected" ? " Nada foi recebido ainda: a base é a renda prevista no Planejamento." : ""}`,
    groups: [
      status.baseSource === "expected"
        ? { label: "Renda prevista (Planejamento)", sign: 1, items: [], lines: [{ label: "Renda líquida prevista", amount: status.base }] }
        : { label: "Renda recebida", sign: 1, items: incomeItems },
      { label: "Gasto do mês", sign: -1, items: status.groups.spent.items, lines: status.groups.spent.lines },
      ...(status.groups.investments.items.length ? [{ label: "Aportes em investimentos", sign: -1, items: status.groups.investments.items }] : []),
    ],
  };
}

function financeMood(income, expense) {
  if (income <= 0 && expense <= 0) return { mood: "neutral", message: "Sem lançamentos neste mês ainda." };
  if (income <= 0) return { mood: "sad", message: "Só saiu dinheiro esse mês, nada entrou ainda." };
  const ratio = expense / income;
  if (ratio <= 0.7) return { mood: "happy", message: "Você está economizando bem esse mês!" };
  if (ratio <= 1) return { mood: "neutral", message: "Seus gastos estão quase batendo com a renda." };
  return { mood: "sad", message: "Você está gastando mais do que ganhou esse mês." };
}

function goalsMood(goals) {
  const active = goals.filter((g) => !isClosedItem("goalStatus", g.status));
  if (active.length === 0) return { mood: "neutral", message: "Nenhuma meta ativa no momento." };
  const avg = active.reduce((s, g) => s + Number(g.progress || 0), 0) / active.length;
  if (avg >= 60) return { mood: "happy", message: "Suas metas estão indo muito bem!" };
  if (avg >= 30) return { mood: "neutral", message: "Progresso moderado nas suas metas." };
  return { mood: "sad", message: "Suas metas ativas precisam de mais atenção." };
}

function overallMood(tasks, goals, habits, spending) {
  const today = todayStr();
  // Finanças: mesma regra da frase da tela de Finanças (todos os lançamentos do mês, inclusive cartão)
  const financeScores = { none: 60, good: 90, watch: 70, aboveAverage: 55, high: 40, over: 25, noIncome: 25 };
  const financeScore = financeScores[spending?.level] ?? 60;
  const financeLabel = spending?.label || "sem dados";

  const activeGoals = goals.filter((g) => !isClosedItem("goalStatus", g.status));
  let goalsScore = 60, goalsLabel = "sem dados";
  if (activeGoals.length > 0) {
    goalsScore = activeGoals.reduce((s, g) => s + Number(g.progress || 0), 0) / activeGoals.length;
    goalsLabel = goalsScore >= 60 ? "ótimo" : goalsScore >= 30 ? "ok" : "atenção";
  }

  let habitsScore = 60, habitsLabel = "sem dados";
  if (habits.length > 0) {
    const done = habits.filter((h) => h.log[today]).length;
    habitsScore = (done / habits.length) * 100;
    habitsLabel = habitsScore >= 70 ? "ótimo" : habitsScore >= 40 ? "ok" : "atenção";
  }

  const tasksToday = tasks.filter((t) => t.dueDate === today);
  const overdueCount = tasks.filter((t) => !t.done && t.dueDate && t.dueDate < today).length;
  let tasksScore = 60, tasksLabel = "sem dados";
  if (tasksToday.length > 0 || overdueCount > 0) {
    const base = tasksToday.length ? (tasksToday.filter((t) => t.done).length / tasksToday.length) * 100 : 60;
    tasksScore = Math.max(0, base - overdueCount * 10);
    tasksLabel = tasksScore >= 70 ? "ótimo" : tasksScore >= 40 ? "ok" : "atenção";
  }

  const overall = (financeScore + goalsScore + habitsScore + tasksScore) / 4;
  const mood = overall >= 65 ? "happy" : overall >= 40 ? "neutral" : "sad";
  const message = mood === "happy" ? "Seu panorama geral está ótimo hoje!"
    : mood === "neutral" ? "Dia equilibrado — dá pra melhorar em algumas áreas."
    : "Hoje está mais puxado — respire e ajuste o que der.";

  return {
    mood, message,
    breakdown: [
      { label: "Finanças", status: financeLabel },
      { label: "Metas", status: goalsLabel },
      { label: "Hábitos", status: habitsLabel },
      { label: "Tarefas", status: tasksLabel },
    ],
  };
}

function FinanceView({ finance: manualFinance, setFinance, shopping, setShopping, beauty, setBeauty, hobbies, setHobbies, accounts, setAccounts, cards, setCards, settings, setSettings, investments, setInvestments, goTo, onOrigin, originTarget, clearOriginTarget }) {
  const ctx = useContext(ListsContext);
  const [editing, setEditing] = useState(null);
  const [tab, setTab] = useState("visao");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [txFiltersOpen, setTxFiltersOpen] = useState(false);
  const [txType, setTxType] = useState("todos");
  const [txAllMonths, setTxAllMonths] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() => localDateStr(new Date()).slice(0, 7));
  const [invoiceExpenseCardId, setInvoiceExpenseCardId] = useState("");
  const [invoiceExpenseMonth, setInvoiceExpenseMonth] = useState("");
  const [editingInvoiceCard, setEditingInvoiceCard] = useState(null);
  const chartMonth = settings.financeChartMonth || "todos";
  const [receiptTarget, setReceiptTarget] = useState("");
  const [invoiceCard, setInvoiceCard] = useState(cards[0]?.id || "");
  const [invoicePaymentAmount, setInvoicePaymentAmount] = useState("");
  const [invoicePaymentDate, setInvoicePaymentDate] = useState(todayStr());
  useEffect(() => {
    if (originTarget?.type !== "financeEdit") return;
    const entry = manualFinance.find((item) => item.id === originTarget.sourceId);
    clearOriginTarget();
    if (entry) { setTab("lancamentos"); openEdit(entry); }
  }, [originTarget]);
  useEffect(() => {
    if (originTarget?.type !== "receiptSchedule") return;
    setTab("planejamento");
    setReceiptTarget(originTarget.sourceId);
    clearOriginTarget();
  }, [originTarget, clearOriginTarget]);
  useEffect(() => {
    if (cards.length && !cards.some((card) => card.id === invoiceCard)) setInvoiceCard(cards[0].id);
    if (!cards.length) setInvoiceCard("");
  }, [cards, invoiceCard]);
  const finance = useMemo(
    () => buildIntegratedFinance({ finance: manualFinance, shopping, beauty, hobbies, today: todayStr() }),
    [manualFinance, shopping, beauty, hobbies],
  );

  // Toda compra no crédito pertence a uma fatura (cartão + mês de pagamento); cria o registro se ainda não existir.
  const ensureInvoices = (cardId, months) => {
    const card = cards.find((entry) => entry.id === cardId);
    if (!card) return;
    const next = months.filter(Boolean).reduce((acc, month) => ensureInvoiceRecord(acc, month, todayStr()), card);
    if (next !== card) setCards(cards.map((entry) => entry.id === cardId ? next : entry));
  };
  // Beleza + Procedimento: cria/atualiza o card vinculado em Procedimentos estéticos.
  const syncLinkedCard = (nextFinance, entry, previousKey = "") => {
    const previousCard = previousKey ? (beauty || []).find((item) => item.financeLink?.key === previousKey) : undefined;
    if (!entry || entry.type !== "saida" && !linkedCardFor(beauty, entry) && !previousCard) return;
    if (isProcedureExpense(entry) || previousCard) {
      const updated = syncCardFromFinance(beauty, groupEntries(nextFinance, entry), { today: todayStr(), newId: uid, previousKey });
      if (updated !== beauty) setBeauty(updated);
      return;
    }
    // deixou de ser Beleza + Procedimento: some com o card criado agora há pouco, se você ainda não mexeu nele
    const card = linkedCardFor(beauty, entry);
    if (card && card.financeAuto && !card.userEdited && !(card.history || []).length) setBeauty(beauty.filter((item) => item.id !== card.id));
  };
  const save = (data) => {
    const { installmentsCount, recurringEnabled, recurringMonths, invoiceMonthExplicit, _editScope, paidCount, amountMode, firstInvoiceMonth, _effecting, ...base } = data;
    if (base.type === "saida" && base.paymentMethod === "Crédito" && base.cardId) {
      const card = cards.find((entry) => entry.id === base.cardId);
      base.invoiceMonthExplicit = !!invoiceMonthExplicit;
      Object.assign(base, financeEntryWithInvoiceMonth(base, card, invoiceMonthExplicit ? base.invoiceMonth : ""));
      if (!base.invoiceMonthExplicit) delete base.invoiceDueDate;
      if (card) {
        const month = cardInvoiceMonthForEntry(card, base, manualFinance);
        ensureInvoices(card.id, [month]);
        if (tab === "fatura" && month) { setInvoiceCard(card.id); setSelectedMonth(month); }
      }
    } else {
      delete base.invoiceMonth;
      delete base.invoiceMonthExplicit;
      delete base.invoiceDueDate;
    }
    if (base.type === "saida") {
      base.plannedAmount = Number(base.plannedAmount) || Number(base.amount) || 0;
    } else {
      delete base.plannedAmount;
    }
    let next = upsertById(manualFinance, base);
    // parcela editada com "todas as parcelas": leva os dados comuns para as outras parcelas do grupo
    if (_editScope === "all" && base.installmentGroup?.id) {
      const groupId = base.installmentGroup.id;
      const shared = Object.fromEntries(["type", "category", "expenseClass", "desc", "paymentMethod", "cardId", "accountId", "link"]
        .filter((key) => key in base).map((key) => [key, base[key]]));
      // o valor informado é o total da compra: dividido entre as parcelas (a diferença de centavos fica na última)
      const members = next.filter((entry) => entry.installmentGroup?.id === groupId)
        .sort((a, b) => Number(a.installmentGroup.index) - Number(b.installmentGroup.index));
      const total = Math.round((Number(base.amount) || 0) * 100) / 100;
      const per = Math.round((total / members.length) * 100) / 100;
      const amountOf = (entry) => (entry.id === members[members.length - 1].id ? Math.round((total - per * (members.length - 1)) * 100) / 100 : per);
      next = next.map((entry) => entry.installmentGroup?.id === groupId
        ? { ...entry, ...shared, amount: amountOf(entry), plannedAmount: amountOf(entry), installmentGroup: { ...entry.installmentGroup, totalAmount: total } }
        : entry);
    }
    syncLinkedCard(next, base);
    return setFinance(next);
  };
  // parcelamento e recorrência geram vários lançamentos de uma vez, então têm um botão próprio
  const generate = (data) => {
    const { installmentsCount, recurringEnabled, recurringMonths, invoiceMonthExplicit, id, _editScope, paidCount, amountMode, firstInvoiceMonth, ...base } = data;
    const explicitInvoiceMonth = invoiceMonthExplicit ? base.invoiceMonth : "";
    delete base.invoiceMonth;
    delete base.invoiceMonthExplicit;
    delete base.invoiceDueDate;
    const rest = manualFinance.filter((x) => x.id !== id);
    const isInstallmentPurchase = base.type === "saida" && base.paymentMethod === "Crédito"
      && !!base.cardId && Number(installmentsCount) > 1;
    const card = cards.find((entry) => entry.id === base.cardId);
    const paid = isInstallmentPurchase ? Math.max(0, Math.min(Number(installmentsCount) - 1, Number(paidCount) || 0)) : 0;
    // compra parcelada: mesma ficha (parcelas pagas nos meses anteriores, atual no mês, futuras depois)
    if (isInstallmentPurchase) {
      const { entries, payments } = materializeFinanceEntries({
        ...base, invoiceMonth: explicitInvoiceMonth, invoiceMonthExplicit: !!explicitInvoiceMonth,
        installmentsCount, paidCount: paid, firstInvoiceMonth,
      }, { card, today: todayStr(), newId: uid, groupId: `installments:${id}` });
      const nextCards = applyCardInvoiceChanges(cards, { entries, payments, today: todayStr() });
      if (nextCards !== cards) setCards(nextCards);
      if (tab === "fatura" && card) { setInvoiceCard(card.id); setSelectedMonth(entries[paid].invoiceMonth); }
      const nextFinance = [...entries, ...rest];
      setFinance(nextFinance);
      syncLinkedCard(nextFinance, entries[0]);
      setEditing(null);
      setInvoiceExpenseCardId("");
      setInvoiceExpenseMonth("");
      return;
    }
    const generatedRaw = isInstallmentPurchase
      ? createCardFinanceInstallments(base, Number(installmentsCount), card, explicitInvoiceMonth)
      : generateRecurringOccurrences(base, Number(recurringMonths) || 12);
    const generated = isInstallmentPurchase
      ? generatedRaw.map((entry) => ({ ...entry, installmentGroup: { ...entry.installmentGroup, purchaseDate: base.date } }))
      : generatedRaw;
    const withInvoiceMonths = isInstallmentPurchase && explicitInvoiceMonth
      ? generated.map((entry) => ({ ...entry, invoiceMonthExplicit: true }))
      : base.type === "saida" && base.paymentMethod === "Crédito" && card
        ? generated.map((entry, index) => ({
          ...financeEntryWithInvoiceMonth(entry, card, index === 0 ? explicitInvoiceMonth : ""),
          ...(index === 0 && explicitInvoiceMonth ? { invoiceMonthExplicit: true } : {}),
        }))
        : generated;
    if (base.type === "saida" && base.paymentMethod === "Crédito" && card) {
      const months = withInvoiceMonths.map((entry) => cardInvoiceMonthForEntry(card, entry, withInvoiceMonths));
      ensureInvoices(card.id, months);
      if (tab === "fatura" && months[0]) { setInvoiceCard(card.id); setSelectedMonth(months[0]); }
    }
    const nextFinance = [...withInvoiceMonths, ...rest];
    setFinance(nextFinance);
    if (withInvoiceMonths[0]) syncLinkedCard(nextFinance, withInvoiceMonths[0]);
    setEditing(null);
    setInvoiceExpenseCardId("");
    setInvoiceExpenseMonth("");
  };
  // Edição que muda o parcelamento (à vista ↔ parcelado, nº de parcelas, parcela atual ou fatura): refaz os lançamentos.
  const regenerate = (data, original) => {
    const { recurringEnabled, recurringMonths, _editScope, amountMode, id, installmentGroup, ...form } = data;
    const oldEntries = original.installmentGroup && original.installmentGroup.kind !== "sessions"
      ? groupEntries(manualFinance, original) : [original];
    const removedIds = oldEntries.map((entry) => entry.id);
    const card = cards.find((entry) => entry.id === form.cardId);
    const single = !(form.type === "saida" && form.paymentMethod === "Crédito" && form.cardId && Number(form.installmentsCount) > 1);
    const { entries, payments } = materializeFinanceEntries(
      { ...form, ...(single ? { firstInvoiceMonth: "", paidCount: 0, installmentsCount: 1 } : {}) },
      { card, today: todayStr(), newId: uid, entryId: single && !original.installmentGroup ? original.id : undefined },
    );
    const nextFinance = [...entries, ...manualFinance.filter((entry) => !removedIds.includes(entry.id))];
    const nextCards = applyCardInvoiceChanges(cards, { entries, payments, removedIds, today: todayStr() });
    if (nextCards !== cards) setCards(nextCards);
    setFinance(nextFinance);
    syncLinkedCard(nextFinance, entries[0], financeLinkKey(original));
    setEditing(null);
  };
  const discardDraft = (id) => {
    if (manualFinance.some((x) => x.id === id)) setFinance(manualFinance.filter((x) => x.id !== id));
    // o rascunho virou parcelamento: o card criado para ele (ainda intocado) sai também
    const card = (beauty || []).find((item) => item.financeLink?.key === id);
    if (card && card.financeAuto && !card.userEdited && !(card.history || []).length) setBeauty(beauty.filter((item) => item.id !== card.id));
  };
  // Efetivar um previsto: abre a ficha do mesmo lançamento já como pago (hoje) para conferir valor, data e pagamento.
  // Previsto parcelado: todas as parcelas viram lançadas de uma vez (ficam no crédito do mês de cada fatura).
  const effect = (entry) => {
    const original = manualFinance.find((item) => item.id === entry.id) || entry;
    setDetail(null);
    if (original.installmentGroup && original.installmentGroup.kind !== "sessions") {
      const ids = groupEntries(manualFinance, original).map((item) => item.id);
      const next = manualFinance.map((item) => (ids.includes(item.id) ? { ...item, status: "agendado" } : item));
      setFinance(next);
      syncLinkedCard(next, original);
      notify(`${original.desc || "Compra"}: ${ids.length} parcelas lançadas na fatura.`);
      return;
    }
    setEditing({ ...original, status: "pago", date: todayStr(), _effecting: true });
  };
  // Cancelar um previsto vencido: o lançamento fica cancelado (não some) e o card do procedimento vinculado acompanha.
  const cancelPlanned = (entry) => {
    const next = manualFinance.map((item) => (item.id === entry.id ? { ...item, status: "cancelado" } : item));
    setFinance(next);
    syncLinkedCard(next, { ...entry, status: "cancelado" });
  };
  // Parcela: pergunta se a edição vale só para ela ou para todas as parcelas da compra.
  const [editScopeAsk, setEditScopeAsk] = useState(null);
  const openEdit = (entry) => {
    if (entry?.installmentGroup && !entry.sourceRef) { setEditScopeAsk(entry); return; }
    setEditing(entry);
  };
  // Exclusão de lançamento manual: parcelas perguntam se é só esta ou todas; card vinculado pergunta se sai junto.
  const [confirmRemove, setConfirmRemove] = useState(null);
  const executeRemove = ({ entry, scope, removeCard }) => {
    const ids = new Set(scope === "all" ? groupEntries(manualFinance, entry).map((item) => item.id) : [entry.id]);
    const nextFinance = manualFinance.filter((item) => !ids.has(item.id));
    setFinance(nextFinance);
    // pagamentos automáticos das parcelas já pagas saem junto
    if (entry.cardId && cards.some((card) => (card.payments || []).some((payment) => ids.has(payment.installmentEntryId)))) {
      setCards(cards.map((card) => ({ ...card, payments: (card.payments || []).filter((payment) => !ids.has(payment.installmentEntryId)) })));
    }
    const card = linkedCardFor(beauty, entry);
    if (!card) return;
    const remaining = nextFinance.filter((item) => financeLinkKey(item) === financeLinkKey(entry));
    if (remaining.length === 0) {
      if (removeCard) {
        setBeauty(beauty.flatMap((item) => item.id !== card.id ? [item] : (item.history || []).length ? [{ ...item, archived: true, recurring: false }] : []));
      } else {
        setBeauty(beauty.map((item) => {
          if (item.id !== card.id) return item;
          const { financeLink, financeAuto, ...rest } = item;
          // o lançamento foi excluído em Finanças: não recria sozinho
          return { ...rest, financeRegister: false, financeOptOut: true };
        }));
      }
    } else {
      const updated = syncCardFromFinance(beauty, remaining, { today: todayStr(), newId: uid });
      if (updated !== beauty) setBeauty(updated);
    }
  };
  const remove = (id) => {
    const transaction = finance.find((entry) => entry.id === id);
    if (!transaction?.sourceRef) {
      const entry = manualFinance.find((item) => item.id === id);
      if (entry && (entry.installmentGroup || linkedCardFor(beauty, entry))) { setConfirmRemove(entry); return; }
      setFinance(manualFinance.filter((entry) => entry.id !== id));
      return;
    }
    if (transaction.sourceKind === "previsao") return;
    const { type, sourceId, eventId } = transaction.sourceRef;
    if (type === "receiptSchedule") {
      setFinance(manualFinance.filter((entry) => entry.id !== id));
    } else if (type === "shopping") {
      setShopping(shopping.map((item) => {
        if (item.id !== sourceId) return item;
        const purchaseHistory = removeHistoryEvent(item.purchaseHistory, eventId);
        const latest = latestHistoryEntry(purchaseHistory);
        return {
          ...item,
          purchaseHistory,
          lastPurchaseDate: latest?.date || "",
          nextPurchaseDate: latest ? nextFinanceDate(latest.date, item.purchaseFrequency, item.productDurationDays) : "",
        };
      }));
    } else if (type === "beauty") {
      setBeauty(beauty.map((item) => {
        if (item.id !== sourceId) return item;
        const history = removeHistoryEvent(item.history, eventId);
        const latest = latestHistoryEntry(history);
        return {
          ...item,
          history,
          dateDone: latest?.date || "",
          professional: latest?.professional || "",
          clinic: latest?.clinic || "",
          cost: latest?.cost ?? item.cost,
          notes: latest?.notes || "",
          result: latest?.result || "",
          nextExpenseDate: latest && item.recurring
            ? nextFinanceDate(latest.date, item.frequencyUnit === "dias" ? "" : `a cada ${item.frequencyValue} meses`, item.frequencyUnit === "dias" ? item.frequencyValue : 0)
            : "",
        };
      }));
    } else if (type === "hobbies") {
      setHobbies(hobbies.map((item) => {
        if (item.id !== sourceId) return item;
        const expenseHistory = removeHistoryEvent(item.expenseHistory, eventId);
        const latest = latestHistoryEntry(expenseHistory);
        return {
          ...item,
          expenseHistory,
          lastExpenseDate: latest?.date || "",
          nextExpenseDate: latest ? nextFinanceDate(latest.date, item.expenseFrequency) : "",
        };
      }));
    }
  };

  const cardInvoices = useMemo(() => {
    const card = cards.find((entry) => entry.id === invoiceCard);
    return card ? buildCardInvoices(card, finance) : [];
  }, [cards, finance, invoiceCard]);
  const invoiceDetails = useMemo(() => {
    const card = cards.find((entry) => entry.id === invoiceCard);
    if (!card) return null;
    const window = cardInvoiceWindow(card, selectedMonth);
    const invoice = cardInvoices.find((entry) => entry.month === selectedMonth) || {
      month: selectedMonth, purchases: [], informed: 0, total: 0, payments: [], paid: 0, remaining: 0,
      dueDate: cardInvoiceDueDate(card, selectedMonth), record: undefined, status: "aberta",
    };
    return { card, window, ...invoice, existingAmount: invoice.informed };
  }, [cards, cardInvoices, invoiceCard, selectedMonth]);
  const showInvoiceMonth = (month) => {
    setSelectedMonth(month);
  };
  const setInvoicePaidStatus = (paidStatus) => {
    if (!invoiceDetails) return;
    const { card, remaining } = invoiceDetails;
    const withRecord = ensureInvoiceRecord(card, selectedMonth, todayStr());
    const record = withRecord.invoices[selectedMonth];
    let payments = Array.isArray(withRecord.payments) ? withRecord.payments : [];
    if (paidStatus === "paga" && remaining > 0) {
      payments = [...payments, { id: uid(), invoiceMonth: selectedMonth, date: todayStr(), amount: remaining, auto: true }];
    }
    if (paidStatus === "aberta") payments = payments.filter((payment) => !(payment.auto && payment.invoiceMonth === selectedMonth));
    const next = {
      ...withRecord,
      payments,
      invoices: { ...withRecord.invoices, [selectedMonth]: { ...record, status: paidStatus, paidAt: paidStatus === "paga" ? todayStr() : "" } },
    };
    setCards(cards.map((entry) => entry.id === card.id ? next : entry));
  };
  const removeInvoicePayment = (paymentId) => {
    if (!invoiceDetails) return;
    setCards(cards.map((entry) => entry.id === invoiceDetails.card.id
      ? { ...entry, payments: (entry.payments || []).filter((payment) => payment.id !== paymentId) }
      : entry));
  };
  const shiftSelectedMonth = (offset) => {
    setSelectedMonth(addMonths(`${selectedMonth}-01`, offset).slice(0, 7));
  };
  const returnToCurrentMonth = () => setSelectedMonth(localDateStr(new Date()).slice(0, 7));
  const registerInvoicePayment = () => {
    if (!invoiceDetails || !invoicePaymentDate || invoicePaymentDate > todayStr()) return;
    const amount = Number(invoicePaymentAmount);
    if (!(amount > 0) || amount > invoiceDetails.remaining) return;
    const payment = { id: uid(), invoiceMonth: selectedMonth, date: invoicePaymentDate, amount };
    setCards(cards.map((card) => card.id === invoiceDetails.card.id
      ? { ...card, payments: [...(Array.isArray(card.payments) ? card.payments : []), payment] }
      : card));
    setInvoicePaymentAmount("");
  };

  const monthTx = finance.filter((f) => f.date?.slice(0, 7) === selectedMonth && f.status !== "cancelado");
  const planSummary = useMemo(
    () => summarizeFinanceMonth(finance, settings.financePlan, selectedMonth),
    [finance, settings.financePlan, selectedMonth],
  );
  const forecast = useMemo(
    () => buildFinanceForecast(finance, settings.financePlan, selectedMonth, 12),
    [finance, settings.financePlan, selectedMonth],
  );
  const alerts = useMemo(
    () => buildFinanceAlerts(finance, settings.financePlan, selectedMonth, todayStr()),
    [finance, settings.financePlan, selectedMonth],
  );
  const averages = useMemo(() => actualExpenseAverages(finance, todayStr()), [finance]);
  const spendingStatus = useMemo(() => spendingStatusFor(finance, settings, cards, selectedMonth, investments), [finance, settings, cards, selectedMonth, investments]);
  // Grupos do mês: a única regra de números da visão mensal (caixa, panda, blocos e gráficos)
  const G = spendingStatus.groups;
  const overduePlanned = manualFinance.filter((f) => f.status === "previsto" && f.type === "saida" && f.date < todayStr())
    .sort((a, b) => a.date.localeCompare(b.date));
  const income = planSummary.receivedIncome;
  const expense = planSummary.spent;
  const balance = income - expense;
  const invoiceTotal = invoiceDetails?.total || 0;
  const futureInstallmentList = finance.filter((f) => f.installmentGroup && f.date.slice(0, 7) > selectedMonth);
  const futureInstallments = futureInstallmentList.reduce((s, f) => s + Number(f.amount), 0);
  const installmentGroups = new Map();
  finance.filter((transaction) => transaction.installmentGroup).forEach((transaction) => {
    const group = transaction.installmentGroup;
    if (group.id && !installmentGroups.has(group.id)) {
      installmentGroups.set(group.id, { entry: transaction, amount: Number(group.totalAmount) || Number(transaction.amount) * Number(group.total || 1) });
    }
  });
  const installmentTotal = [...installmentGroups.values()].reduce((sum, item) => sum + item.amount, 0);
  const currentMonthInstallmentList = monthTx.filter((transaction) => transaction.installmentGroup);
  const currentMonthInstallments = currentMonthInstallmentList
    .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);

  // Detalhe dos blocos: as mesmas listas usadas para calcular cada número.
  const [detail, setDetail] = useState(null);
  const L = planSummary.lists;
  const openEntryFromDetail = (tx) => {
    setDetail(null);
    if (tx.investmentId) { setTab("investimentos"); return; }
    if (tx.sourceRef) { if (onOrigin) onOrigin(tx.sourceRef); else goTo("finance"); return; }
    openEdit(manualFinance.find((entry) => entry.id === tx.id) || tx);
  };
  const monthName = monthLabel(selectedMonth);
  // Partes dos grupos usadas pelos blocos (mesmas listas, então os números batem com as listas)
  const sumOfItems = (items, lines = []) => (items.reduce((t, e) => t + Math.round((Number(e.amount) || 0) * 100), 0)
    + lines.reduce((t, l) => t + Math.round((Number(l.amount) || 0) * 100), 0)) / 100;
  const scheduledFixed = G.scheduled.items.filter((e) => e.expenseClass === "fixed");
  const scheduledVariable = G.scheduled.items.filter((e) => e.expenseClass !== "fixed");
  const spentFixed = G.spent.items.filter((e) => e.expenseClass === "fixed");
  const spentVariable = G.spent.items.filter((e) => e.expenseClass !== "fixed");
  // continua com os 4 grupos de gastos: as transferências já descontam à parte (sem somar investimentos duas vezes)
  const availableForGoals = Math.round((income - G.expensesTotal - planSummary.transferPaid - planSummary.reservedRemaining) * 100) / 100;
  const detailFor = (key) => {
    const g = (label, items, sign = 1, extra = {}) => ({ label, items, sign, ...extra });
    switch (key) {
      case "income": return { title: `Renda recebida · ${monthName}`, groups: [g("", L.income)], note: "Entradas com status pago neste mês." };
      case "spent": return { title: `Gastos realizados · ${monthName}`, groups: [g("", G.spent.items, 1, { lines: G.spent.lines })], note: MONTH_GROUP_META.spent.hint };
      case "balance": return { ...availableDetail(spendingStatus, L.income, selectedMonth), title: `Saldo após gastos de consumo · ${monthName}`, totalLabel: "Saldo" };
      case "commitments": return { title: `Comprometido (pendente) · ${monthName}`, groups: [g("", L.commitments)], note: "Saídas pendentes ou agendadas do mês, inclusive transferências; não inclui estimativas." };
      case "fixedCommitments": return { title: `Despesas fixas pendentes · ${monthName}`, groups: [g("", scheduledFixed)], note: "Agendados/Pendentes com classificação Fixo." };
      case "fixedSpent": return { title: `Gastos fixos realizados · ${monthName}`, groups: [g("", spentFixed)], note: "Gasto do mês com classificação Fixo." };
      case "variableSpent": return { title: `Gastos variáveis realizados · ${monthName}`, groups: [g("", spentVariable, 1, { lines: G.spent.lines })], note: "Gasto do mês que não é Fixo (faturas pagas contam aqui)." };
      case "variableCommitments": return { title: `Outras despesas pendentes · ${monthName}`, groups: [g("", scheduledVariable)], note: "Agendados/Pendentes que não são Fixos." };
      case "reservedRemaining": return { title: `Reserva protegida ainda pendente · ${monthName}`, noSort: true,
        groups: [g("", [], 1, { lines: L.protectedLines.map((line) => ({ label: line.category || "Sem categoria", sub: `meta ${fmtBRL(line.target)} − já transferido ${fmtBRL(line.done)}`, amount: line.amount })) })],
        note: "Metas protegidas da aba Planejamento menos o que já foi transferido neste mês." };
      case "transferPaid": return { title: `Reservas e investimentos realizados · ${monthName}`, groups: [g("", L.transferPaid)] };
      case "projectedSpending": return monthGroupDetail(G, MONTH_GROUP_KEYS, `Previsão de gastos do mês · ${monthName}`, { totalLabel: "Total dos gastos", note: "Os 4 grupos de gastos. O Total comprometido da caixa de resumo soma também os investimentos do mês." });
      case "estimated": return { title: `Despesas estimadas · ${monthName}`, groups: [g("", G.planned.items)], note: MONTH_GROUP_META.planned.hint };
      case "available": return { title: `Disponível sem comprometer metas · ${monthName}`, totalLabel: "Disponível", groups: [
        g("Renda recebida", L.income),
        ...MONTH_GROUP_KEYS.map((key) => g(MONTH_GROUP_META[key].label, G[key].items, -1, { lines: G[key].lines })),
        g("Transferências realizadas", L.transferPaid, -1),
        g("Reserva protegida pendente", [], -1, { lines: L.protectedLines.map((line) => ({ label: line.category || "Sem categoria", sub: `meta ${fmtBRL(line.target)} − já transferido ${fmtBRL(line.done)}`, amount: line.amount })) }),
      ] };
      case "percent": return { title: `Percentual da renda comprometido · ${monthName}`, totalLabel: "Total comprometido ÷ renda recebida",
        groups: [g("Renda recebida", L.income), ...COMMITTED_KEYS.map((key) => g(MONTH_GROUP_META[key].label, G[key].items, 0, { lines: G[key].lines }))],
        formatTotal: (_total, groups) => (groups[0].subtotal > 0 ? `${Math.round((groups.slice(1).reduce((t, x) => t + x.subtotal, 0) / groups[0].subtotal) * 100)}%` : "—") };
      case "invoice": return invoiceDetails
        ? { title: `Fatura ${invoiceDetails.card.name} · ${monthName}`, groups: [
          g("Compras na fatura", invoiceDetails.purchases),
          g("Saldo informado manualmente", [], 1, { lines: invoiceDetails.informed > 0 ? [{ label: "Saldo informado", amount: invoiceDetails.informed }] : [] }),
        ] }
        : { title: "Fatura do cartão", groups: [g("", [])], note: "Cadastre um cartão em Contas & Cartões." };
      case "invoicePaid": return invoiceDetails
        ? { title: `Já pago · fatura ${invoiceDetails.card.name} ${monthName}`, noSort: true, groups: [g("", [], 1, { lines: invoiceDetails.payments.map((payment) => ({ label: payment.auto ? "Pagamento automático" : "Pagamento", sub: fmtDateBR(payment.date), amount: Number(payment.amount) || 0 })) })] }
        : null;
      case "invoiceRemaining": return invoiceDetails
        ? { title: `Saldo a pagar · fatura ${invoiceDetails.card.name} ${monthName}`, totalLabel: "Saldo a pagar", groups: [
          g("Compras na fatura", invoiceDetails.purchases),
          g("Saldo informado manualmente", [], 1, { lines: invoiceDetails.informed > 0 ? [{ label: "Saldo informado", amount: invoiceDetails.informed }] : [] }),
          g("Pagamentos", [], -1, { lines: invoiceDetails.payments.map((payment) => ({ label: "Pagamento", sub: fmtDateBR(payment.date), amount: Number(payment.amount) || 0 })) }),
        ], formatTotal: (total) => fmtBRL(Math.max(0, total)) }
        : null;
      case "invoiceCount": return invoiceDetails
        ? { title: `Lançamentos · fatura ${invoiceDetails.card.name} ${monthName}`, groups: [g("", invoiceDetails.purchases)], formatTotal: () => `${invoiceDetails.purchases.length} lançamento(s)` }
        : null;
      case "futureInstallments": return { title: `Parcelas futuras (depois de ${monthName})`, groups: [g("", futureInstallmentList)] };
      case "installmentTotal": return { title: "Valor original parcelado", noSort: true, note: "Valor total de cada compra parcelada (uma linha por compra).",
        groups: [g("", [...installmentGroups.values()].map((item) => ({ ...item.entry, amount: item.amount, desc: `${item.entry.desc || item.entry.category || "Compra"} · ${item.entry.installmentGroup.total}x` })))] };
      case "monthInstallments": return monthGroupDetail(G, ["credit"], `Parcelas do mês · ${monthName}`);
      case "monthCount": return { title: `Lançamentos de ${monthName}`, groups: [g("Entradas", monthTx.filter((tx) => tx.type === "entrada")), g("Saídas", monthTx.filter((tx) => tx.type !== "entrada"))],
        formatTotal: () => `${monthTx.length} lançamento(s)`, totalLabel: "Quantidade" };
      default: return null;
    }
  };
  const showDetail = (key) => { const d = detailFor(key); if (d) setDetail(d); };
  const forecastHorizon = (months) => forecast.slice(0, months).reduce((sum, entry) => ({
    planned: sum.planned + entry.plannedBalance,
    probable: sum.probable + entry.probableBalance,
    attention: sum.attention + entry.attentionBalance,
  }), { planned: 0, probable: 0, attention: 0 });

  const filteredTx = finance
    .filter((f) => filterStatus === "todos" || effectiveStatus(f) === filterStatus)
    .slice().sort((a, b) => b.date.localeCompare(a.date));

  const cashFlow = forecast.slice(0, 4).map((entry) => ({
    month: monthLabel(entry.month),
    income: entry.expectedIncome,
    expense: entry.expectedIncome - entry.plannedBalance,
    balance: entry.plannedBalance,
  }));

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="cr-h1 cr-serif">Finanças</h1>
          <p className="cr-sub">Orçamento mensal, renda recebida, compromissos, despesas e investimentos.</p>
        </div>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo lançamento</button>
      </div>

      <div className="cr-tabbar" style={{ marginTop: 14 }}>
        <button className={`cr-tabbtn ${tab === "visao" ? "active" : ""}`} onClick={() => setTab("visao")}>Visão mensal</button>
        <button className={`cr-tabbtn ${tab === "planejamento" ? "active" : ""}`} onClick={() => setTab("planejamento")}>Planejamento</button>
        <button className={`cr-tabbtn ${tab === "lancamentos" ? "active" : ""}`} onClick={() => setTab("lancamentos")}>Lançamentos</button>
        <button className={`cr-tabbtn ${tab === "fatura" ? "active" : ""}`} onClick={() => setTab("fatura")}>Fatura</button>
        <button className={`cr-tabbtn ${tab === "fluxo" ? "active" : ""}`} onClick={() => setTab("fluxo")}>Fluxo de caixa</button>
        <button className={`cr-tabbtn ${tab === "investimentos" ? "active" : ""}`} onClick={() => setTab("investimentos")}>Investimentos</button>
        <button className={`cr-tabbtn ${tab === "contas" ? "active" : ""}`} onClick={() => setTab("contas")}>Contas & Cartões</button>
      </div>

      {tab === "visao" && (
        <div>
          <div className="cr-row" style={{ margin: "14px 0", alignItems: "center" }}>
            <button type="button" className="cr-btn ghost" onClick={() => shiftSelectedMonth(-1)}>←</button>
            <span className="cr-serif" style={{ fontSize: 16, minWidth: 90, textAlign: "center" }}>{monthLabel(selectedMonth)}</span>
            <button type="button" className="cr-btn ghost" onClick={() => shiftSelectedMonth(1)}>→</button>
            {selectedMonth !== localDateStr(new Date()).slice(0, 7) && <button type="button" className="cr-btn ghost" onClick={returnToCurrentMonth}>hoje</button>}
          </div>
          {(() => {
            const st = spendingStatus;
            const usedPct = st.pct === null ? 0 : Math.min(100, Math.round(st.pct * 100));
            return (
              <>
                <div className="cr-card" style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", position: "relative" }}>
                  <button type="button" className="cr-panda-info" aria-label="Como é calculado" title="Como é calculado"
                    onClick={() => setDetail(spendingRuleDetail(st, selectedMonth))}><Info size={15} /></button>
                  <PandaMood mood={st.mood} />
                  <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                    <p className="cr-label" style={{ marginBottom: 4 }}>Como está seu mês</p>
                    <p className="cr-serif" style={{ fontSize: 15, margin: 0, paddingRight: 28 }}>{st.message}</p>
                  </div>
                </div>
                {/* Resumo rápido: a primeira coisa do mês (4 grupos separados + total comprometido) */}
                <div className="cr-card cr-quickbox" style={{ marginBottom: 16 }}>
                  <div className="cr-quickbox-values cr-quickbox-five cr-quickbox-six">
                    <button type="button" className="cr-quickbox-item" title="Ver o que entrou no mês"
                      onClick={() => showDetail("income")}>
                      <span className="cr-label">Entrou no mês</span>
                      <span className="cr-quickbox-number" style={{ color: st.receivedIncome > 0 ? "#5C7A56" : "var(--ink-soft)" }}>{fmtBRL(st.receivedIncome)}</span>
                      <span className="cr-quickbox-sub">
                        {st.receivedIncome > 0 ? "recebido na conta" : st.expectedIncome > 0 ? `ainda não entrou · previsto ${fmtBRL(st.expectedIncome)}` : "nada recebido ainda"}
                      </span>
                    </button>
                    <button type="button" className="cr-quickbox-item" title="Ver o que compõe este valor"
                      onClick={() => setDetail(monthGroupDetail(G, ["spent"], `Gasto do mês · ${monthLabel(selectedMonth)}`))}>
                      <span className="cr-label"><MonthGroupDot group="spent" />Gasto do mês</span>
                      <span className="cr-quickbox-number">{fmtBRL(G.spent.total)}</span>
                      <span className="cr-quickbox-sub">já saiu da conta</span>
                    </button>
                    <button type="button" className="cr-quickbox-item" title="Ver a conta do Disponível"
                      onClick={() => setDetail(availableAccountDetail(st, selectedMonth, (key) => setDetail(key === "investments"
                        ? investmentsDetail(G, selectedMonth, () => { setDetail(null); setTab("investimentos"); })
                        : monthGroupDetail(G, [key], `${MONTH_GROUP_META[key].label} · ${monthLabel(selectedMonth)}`))))}>
                      <span className="cr-label">Disponível</span>
                      <span className="cr-quickbox-number" style={{ color: st.base > 0 ? (G.available >= 0 ? "#5C7A56" : "#A1493C") : "var(--ink-soft)" }}>
                        {st.base > 0 ? fmtBRL(G.available) : "—"}
                      </span>
                      <span className="cr-quickbox-sub">renda − total comprometido</span>
                      {st.base > 0 && G.available < 0 && (
                        <span className="cr-quickbox-sub" style={{ color: "#A1493C" }}>Você já comprometeu mais do que sua renda do mês</span>
                      )}
                    </button>
                    <button type="button" className="cr-quickbox-item" title="Ver as compras no crédito do mês"
                      onClick={() => setDetail(monthGroupDetail(G, ["credit"], `Parcelas do mês · ${monthLabel(selectedMonth)}`))}>
                      <span className="cr-label"><MonthGroupDot group="credit" />Parcelas do mês</span>
                      <span className="cr-quickbox-number">{fmtBRL(G.credit.total)}</span>
                      <span className="cr-quickbox-sub">em {G.credit.count} {G.credit.count === 1 ? "lançamento" : "lançamentos"} no crédito</span>
                    </button>
                    <button type="button" className="cr-quickbox-item" title="Ver os gastos previstos"
                      onClick={() => setDetail(monthGroupDetail(G, ["planned"], `Gastos previstos · ${monthLabel(selectedMonth)}`))}>
                      <span className="cr-label"><MonthGroupDot group="planned" />Gastos previstos</span>
                      <span className="cr-quickbox-number">{fmtBRL(G.planned.total)}</span>
                      <span className="cr-quickbox-sub">{G.planned.count} {G.planned.count === 1 ? "previsto" : "previstos"}</span>
                    </button>
                    {(() => {
                      const I = G.investments;
                      const pct = I.progress === null ? 0 : Math.round(I.progress * 100);
                      return (
                        <button type="button" className="cr-quickbox-item" title="Ver os aportes do mês"
                          onClick={() => setDetail(investmentsDetail(G, selectedMonth, () => { setDetail(null); setTab("investimentos"); }))}>
                          <span className="cr-label"><MonthGroupDot group="investments" />Investimentos</span>
                          {I.goal === null ? (
                            <>
                              <span className="cr-quickbox-number">{fmtBRL(I.invested)}</span>
                              <span className="cr-quickbox-sub">investido · sem meta definida</span>
                              <span className="cr-quickbox-sub" style={{ textDecoration: "underline" }}>definir meta</span>
                            </>
                          ) : (
                            <>
                              <span className="cr-quickbox-number">{fmtBRL(I.invested)}</span>
                              <span className="cr-quickbox-sub">investido de {fmtBRL(I.goal)}</span>
                              <span className="cr-quickbox-thin" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Quanto da meta de investimento já foi aportado">
                                <div style={{ width: `${pct}%`, background: MONTH_GROUP_META.investments.color }} />
                              </span>
                              <span className="cr-quickbox-sub">{I.remaining > 0 ? `falta ${fmtBRL(I.remaining)}` : I.exceeded > 0 ? `meta batida · +${fmtBRL(I.exceeded)}` : "meta batida"}</span>
                            </>
                          )}
                        </button>
                      );
                    })()}
                    <button type="button" className="cr-quickbox-item cr-quickbox-total" title="Ver os grupos"
                      onClick={() => setDetail(monthGroupDetail(G, COMMITTED_KEYS, `Total comprometido · ${monthLabel(selectedMonth)}`, {
                        totalLabel: "Total comprometido", note: `Vai cair no cartão (parcelas do mês + previstos no crédito): ${fmtBRL(G.toCard)}.`,
                      }))}>
                      <span className="cr-label">Total comprometido</span>
                      <span className="cr-quickbox-number">{fmtBRL(G.total)}</span>
                      <span className="cr-quickbox-sub">
                        {fmtBRL(G.spent.total)} gastos + {fmtBRL(G.scheduled.total)} agendados + {fmtBRL(G.credit.total)} crédito + {fmtBRL(G.planned.total)} previstos + {fmtBRL(G.investments.total)} investimentos
                      </span>
                      <span className="cr-quickbox-sub">vai cair no cartão: {fmtBRL(G.toCard)}</span>
                    </button>
                  </div>
                  {st.base > 0 ? (
                    <>
                      <div className="cr-quickbox-track cr-quickbox-segments" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={usedPct}
                        aria-label="Quanto da renda do mês está comprometido">
                        {COMMITTED_KEYS.map((key) => {
                          const width = Math.max(0, Math.min(100, (G[key].total / st.base) * 100));
                          return width > 0 ? <div key={key} title={`${MONTH_GROUP_META[key].label}: ${fmtBRL(G[key].total)}`} style={{ width: `${width}%`, background: MONTH_GROUP_META[key].color }} /> : null;
                        })}
                      </div>
                      <div className="cr-quickbox-legend">
                        {COMMITTED_KEYS.map((key) => <span key={key}><MonthGroupDot group={key} />{MONTH_GROUP_META[key].short}</span>)}
                      </div>
                      <p className="cr-sub" style={{ margin: "6px 0 0", fontSize: 12 }}>
                        {Math.round(st.pct * 100)}% da renda do mês {st.baseSource === "expected" ? "prevista" : "recebida"} ({fmtBRL(st.base)}) está comprometida
                      </p>
                    </>
                  ) : (
                    <p className="cr-sub" style={{ margin: "6px 0 0", fontSize: 12.5 }}>
                      Ainda não há renda ou orçamento definido para este mês.{" "}
                      <button type="button" className="cr-btn ghost" style={{ padding: "0 4px", minHeight: 0, display: "inline" }} onClick={() => setTab("planejamento")}>Definir renda do mês</button>
                    </p>
                  )}
                </div>
              </>
            );
          })()}
          {settings.plannedReportV9 && !settings.plannedReportV9.dismissed && (() => {
            const R = settings.plannedReportV9;
            const groups = [["created", "Criados agora"], ["linked", "Já estavam em Finanças"]].filter(([key]) => (R[key] || []).length);
            const skipped = R.skipped || [];
            const empty = !groups.length && !skipped.length;
            return (
              <FinanceNotice icon={<CalendarClock size={16} />} title="Previstos dos procedimentos"
                subtitle={empty ? "Nenhum procedimento com sessão futura encontrado." : "Sessões futuras dos procedimentos estéticos viraram gastos previstos."}
                onClose={() => setSettings({ ...settings, plannedReportV9: { ...R, dismissed: true } })}>
                {groups.map(([key, label]) => (
                  <div key={key} className="cr-notice-group">
                    <p className="cr-notice-label">{label}</p>
                    {R[key].map((item) => (
                      <div key={item.id} className="cr-notice-row">
                        <span><strong>{item.name}</strong><small>{fmtDateBR(item.date)}{item.status ? ` · ${listName("financeStatus", item.status.split(", ")[0])}${item.status.includes(",") ? " e outros" : ""}` : ""}</small></span>
                        <span className="cr-notice-value">{fmtBRL(item.amount)}</span>
                      </div>
                    ))}
                  </div>
                ))}
                {skipped.length > 0 && (
                  <div className="cr-notice-group">
                    <p className="cr-notice-label">Ficaram de fora</p>
                    {skipped.map((item) => (
                      <div key={item.id} className="cr-notice-row"><span><strong>{item.name}</strong><small>{item.reason}</small></span></div>
                    ))}
                  </div>
                )}
              </FinanceNotice>
            );
          })()}
          {settings.plannedReportV8 && !settings.plannedReportV8.dismissed && (() => {
            const R = settings.plannedReportV8;
            const groups = [["created", "Previsto criado"], ["converted", "Já existia e virou previsto"]].filter(([key]) => (R[key] || []).length);
            const skipped = R.skipped || [];
            return (
              <FinanceNotice icon={<CalendarClock size={16} />} title="Procedimentos agendados"
                subtitle="Agora aparecem como gastos previstos do mês."
                onClose={() => setSettings({ ...settings, plannedReportV8: { ...R, dismissed: true } })}>
                {groups.map(([key, label]) => (
                  <div key={key} className="cr-notice-group">
                    <p className="cr-notice-label">{label}</p>
                    {R[key].map((item) => (
                      <div key={item.id} className="cr-notice-row">
                        <span><strong>{item.name}</strong><small>{fmtDateBR(item.date)}</small></span>
                        <span className="cr-notice-value">{fmtBRL(item.amount)}</span>
                      </div>
                    ))}
                  </div>
                ))}
                {skipped.length > 0 && (
                  <div className="cr-notice-group">
                    <p className="cr-notice-label">Ficaram de fora</p>
                    {skipped.map((item) => (
                      <div key={item.id} className="cr-notice-row"><span><strong>{item.name}</strong><small>{item.reason} · informe o valor no procedimento para entrar</small></span></div>
                    ))}
                  </div>
                )}
              </FinanceNotice>
            );
          })()}
          {/* Previstos com data passada: lembrete discreto para efetivar, ajustar a data ou cancelar */}
          {overduePlanned.length > 0 && (
            <div className="cr-missing-finance" style={{ margin: "0 0 16px" }}>
              <p className="cr-sub" style={{ margin: "0 0 4px", fontSize: 12.5, color: "#96631C" }}>
                {overduePlanned.length === 1 ? "1 gasto previsto já passou da data" : `${overduePlanned.length} gastos previstos já passaram da data`}: efetive, ajuste a data ou cancele.
              </p>
              {overduePlanned.map((f) => (
                <div key={f.id} className="cr-overdue-row">
                  <span className="cr-detail-desc"><strong>{f.desc || f.category || "Previsto"}</strong><span>{fmtDateBR(f.date)} · {fmtBRL(Number(f.amount) || 0)}</span></span>
                  <span className="cr-row" style={{ gap: 4, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <button type="button" className="cr-btn cr-effect-btn" onClick={() => effect(f)}>Efetivar</button>
                    <button type="button" className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={() => openEdit(f)}>Ajustar data</button>
                    <button type="button" className="cr-btn ghost danger" style={{ padding: "4px 8px" }}
                      onClick={() => cancelPlanned(f)}>Cancelar</button>
                  </span>
                </div>
              ))}
            </div>
          )}
          {alerts.length > 0 && (
            <FinanceNotice tone="alert" icon={<AlertTriangle size={16} />} title="Alertas financeiros">
              {alerts.map((alert) => (
                <div key={alert.id} className={`cr-notice-alert ${alert.level === "alto" ? "is-high" : ""}`}>
                  <span className="cr-notice-dot" aria-hidden="true" />
                  <span>{alert.message}</span>
                </div>
              ))}
              {planSummary.available < 0 && <p className="cr-notice-sub" style={{ margin: "6px 0 0" }}>Considere adiar compras opcionais até o saldo voltar a ficar positivo. Despesas reais continuam liberadas para registro.</p>}
            </FinanceNotice>
          )}
          {/* Gráficos, números e listas: cada bloco recolhido */}
          <VisaoFold id="graficos" title="Gráfico de entradas e saídas">
          {financeChartMonths(finance, cards).length > 0 && (
            <div className="cr-card" style={{ marginBottom: 16 }}>
              <FinanceChartContent finance={finance} cards={cards} chartMonth={chartMonth}
                onChartMonthChange={(value) => setSettings({ ...settings, financeChartMonth: value })} />
            </div>
          )}
          </VisaoFold>
          <VisaoFold id="numeros" title="Todos os números do mês" hint="fixos, variáveis, reservas, fatura, parcelas">
          <div className="cr-grid cr-grid-3" style={{ marginBottom: 4 }}>
            <SummaryBlock label="Renda efetivamente recebida" value={fmtBRL(income)} onClick={() => showDetail("income")} />
            <SummaryBlock label="Gastos efetivamente realizados" value={fmtBRL(G.spent.total)} onClick={() => showDetail("spent")} />
            <SummaryBlock label="Saldo após gastos de consumo" value={fmtBRL(G.balanceAfterSpent)} valueStyle={{ color: G.balanceAfterSpent >= 0 ? "#5C7A56" : "#A1493C" }} onClick={() => showDetail("balance")} />
            <SummaryBlock label="Despesas fixas pendentes" value={fmtBRL(sumOfItems(scheduledFixed))} onClick={() => showDetail("fixedCommitments")} />
            <SummaryBlock label="Gastos fixos realizados" value={fmtBRL(sumOfItems(spentFixed))} onClick={() => showDetail("fixedSpent")} />
            <SummaryBlock label="Gastos variáveis realizados" value={fmtBRL(sumOfItems(spentVariable, G.spent.lines))} onClick={() => showDetail("variableSpent")} />
            <SummaryBlock label="Outras despesas pendentes" value={fmtBRL(sumOfItems(scheduledVariable))} onClick={() => showDetail("variableCommitments")} />
            <SummaryBlock label="Reserva protegida ainda pendente" value={fmtBRL(planSummary.reservedRemaining)} onClick={() => showDetail("reservedRemaining")} />
            <SummaryBlock label="Reservas e investimentos realizados" value={fmtBRL(planSummary.transferPaid)} onClick={() => showDetail("transferPaid")} />
            <SummaryBlock label="Previsão de gastos do mês" value={fmtBRL(G.expensesTotal)} onClick={() => showDetail("projectedSpending")} />
            <SummaryBlock label="Despesas estimadas (não realizadas)" value={fmtBRL(G.planned.total)} onClick={() => showDetail("estimated")} />
            <SummaryBlock label="Disponível sem comprometer metas" value={fmtBRL(availableForGoals)} valueStyle={{ color: availableForGoals >= 0 ? "#5C7A56" : "#A1493C" }} onClick={() => showDetail("available")} />
            <SummaryBlock label="Percentual da renda comprometido" value={income > 0 ? `${Math.round((G.total / income) * 100)}%` : "—"} onClick={() => showDetail("percent")} />
            <SummaryBlock label="Fatura do cartão (crédito)" value={fmtBRL(invoiceTotal)} onClick={() => showDetail("invoice")} />
            <SummaryBlock label="Parcelas futuras" value={fmtBRL(futureInstallments)} onClick={() => showDetail("futureInstallments")} />
            <SummaryBlock label="Valor original parcelado" value={fmtBRL(installmentTotal)} onClick={() => showDetail("installmentTotal")} />
            <SummaryBlock label="Parcelas com vencimento no mês" value={fmtBRL(G.credit.total)} onClick={() => showDetail("monthInstallments")} />
            <SummaryBlock label="Lançamentos no mês" value={monthTx.length} onClick={() => showDetail("monthCount")} />
          </div>
          </VisaoFold>
          <VisaoFold id="previsao" title="Previsão e cenários" hint="3, 6 e 12 meses">
          <div className="cr-card" style={{ marginBottom: 4 }}>
            <p className="cr-sub" style={{ margin: "0 0 10px" }}>
              As previsões usam somente salário informado, lançamentos agendados e estimativas das outras abas. Estimativas não são lançadas como gastos reais.
            </p>
            <div className="cr-grid cr-grid-3">
              {[3, 6, 12].map((months) => {
                const totals = forecastHorizon(months);
                const monthsList = forecast.slice(0, months);
                const scenario = (label, field) => ({ label, sign: 1, items: [], lines: monthsList.map((entry) => ({ label: monthLabel(entry.month), amount: entry[field] })) });
                return (
                  <button type="button" className="cr-card cr-summary-block" key={months} title="Ver o saldo previsto mês a mês"
                    onClick={() => setDetail({
                      title: `Próximos ${months} meses · saldo previsto`, noSort: true, hideTotal: true,
                      note: "Saldo previsto de cada mês (renda prevista menos saídas previstas). O subtotal de cada cenário é o valor do bloco.",
                      groups: [scenario("Planejado", "plannedBalance"), scenario("Provável (sem opcionais baixos)", "probableBalance"), scenario("Atenção (sem salário futuro presumido)", "attentionBalance")],
                    })}>
                    <span className="cr-label">Próximos {months} meses · saldo previsto acumulado</span>
                    <span className="cr-sub" style={{ margin: "4px 0" }}>Planejado: {fmtBRL(totals.planned)}</span>
                    <span className="cr-sub" style={{ margin: "4px 0" }}>Provável (sem opcionais baixos): {fmtBRL(totals.probable)}</span>
                    <span className="cr-sub" style={{ margin: "4px 0" }}>Atenção (sem salário futuro presumido): {fmtBRL(totals.attention)}</span>
                    <ChevronRight size={15} className="cr-summary-arrow" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <p className="cr-label" style={{ margin: "14px 0 6px" }}>Médias mensais de despesas reais (sem previsões nem transferências)</p>
            <div className="cr-row" style={{ flexWrap: "wrap" }}>
              {[
                ["Mês", averages.monthly],
                ["Trimestre", averages.quarterly],
                ["Ano", averages.yearly],
              ].map(([label, average]) => (
                <span className="cr-chip" key={label}>
                  {label}: {fmtBRL(average.value)}{average.sufficient ? "" : ` · dados insuficientes (${average.months} mês(es) com gasto)`}
                </span>
              ))}
            </div>
          </div>
          </VisaoFold>
          <VisaoFold id="categorias" title="Planejamento por categoria">
          <div className="cr-card" style={{ marginBottom: 4 }}>
            {planSummary.byCategory.length === 0
              ? <p className="cr-sub" style={{ margin: 0 }}>Configure limites na aba Planejamento. Os limites acompanham apenas rendas efetivamente recebidas.</p>
              : planSummary.byCategory.map((entry) => (
                <div className="cr-list-row" key={entry.id}>
                  <span className="cr-list-title" style={{ flex: 1 }}>{entry.category}</span>
                  <span className="cr-chip">limite {fmtBRL(entry.limit)}</span>
                  <span className="cr-chip">gasto {fmtBRL(entry.spent)}</span>
                  <span className="cr-chip">comprometido {fmtBRL(entry.committed)}</span>
                  <strong style={{ color: entry.remaining >= 0 ? "#5C7A56" : "#A1493C" }}>{fmtBRL(entry.remaining)}</strong>
                </div>
              ))}
          </div>
          </VisaoFold>
          <VisaoFold id="lancamentos" title="Lançamentos do mês" hint={`${monthTx.length} ${monthTx.length === 1 ? "lançamento" : "lançamentos"}`}>
          <div className="cr-card">
            <FinanceTxByDay items={monthTx} rowProps={(f) => ({ onEdit: () => openEdit(f), onRemove: () => remove(f.id), goTo, onOrigin, procedure: f.sourceRef ? null : linkedCardFor(beauty, f), onEffect: effect })} />
          </div>
          </VisaoFold>
        </div>
      )}

      {tab === "lancamentos" && (() => {
        const list = filteredTx.filter((f) => (txAllMonths || (f.date || "").slice(0, 7) === selectedMonth) && (txType === "todos" || f.type === txType));
        const tot = list.filter((f) => effectiveStatus(f) !== "cancelado").reduce((t, f) => ({ in: t.in + (f.type === "entrada" ? Number(f.amount) || 0 : 0), out: t.out + (f.type === "saida" ? Number(f.amount) || 0 : 0) }), { in: 0, out: 0 });
        const activeFilters = (filterStatus !== "todos" ? 1 : 0) + (txType !== "todos" ? 1 : 0) + (txAllMonths ? 1 : 0);
        return (
          <div>
            <div className="cr-row" style={{ margin: "14px 0", alignItems: "center", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
              <div className="cr-row" style={{ gap: 4, flexWrap: "nowrap", alignItems: "center", opacity: txAllMonths ? 0.4 : 1 }}>
                <button type="button" className="cr-btn ghost" aria-label="Mês anterior" disabled={txAllMonths} onClick={() => shiftSelectedMonth(-1)}>←</button>
                <span className="cr-serif" style={{ fontSize: 16, minWidth: 90, textAlign: "center" }}>{monthLabel(selectedMonth)}</span>
                <button type="button" className="cr-btn ghost" aria-label="Próximo mês" disabled={txAllMonths} onClick={() => shiftSelectedMonth(1)}>→</button>
                {!txAllMonths && selectedMonth !== localDateStr(new Date()).slice(0, 7) && <button type="button" className="cr-btn ghost" onClick={returnToCurrentMonth}>hoje</button>}
              </div>
              <button type="button" className={`cr-btn ${txFiltersOpen ? "primary" : ""}`} aria-expanded={txFiltersOpen} onClick={() => setTxFiltersOpen(!txFiltersOpen)}>
                <Filter size={13} /> Filtros{activeFilters ? ` (${activeFilters})` : ""}
              </button>
            </div>
            {txFiltersOpen && (
              <div className="cr-card" style={{ marginBottom: 12, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                <select className="cr-select" style={{ maxWidth: 170 }} aria-label="Tipo" value={txType} onChange={(e) => setTxType(e.target.value)}>
                  <option value="todos">Entradas e saídas</option><option value="entrada">Só entradas</option><option value="saida">Só saídas</option>
                </select>
                <select className="cr-select" style={{ maxWidth: 180 }} aria-label="Status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  <option value="todos">Todos os status</option>
                  {getList("financeStatus").map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
                  <option value="atrasado">Atrasado</option>
                </select>
                <label className="cr-row" style={{ gap: 6, cursor: "pointer", fontSize: 13.5 }}>
                  <input type="checkbox" checked={txAllMonths} onChange={(e) => setTxAllMonths(e.target.checked)} style={{ minHeight: 0 }} /> Ver todos os meses
                </label>
                <button className="cr-btn ghost" title="Gerenciar opções (criar, renomear, excluir, reordenar)" onClick={() => ctx.openManager("financeStatus")}><SettingsIcon size={13} /> Gerenciar status</button>
                {activeFilters > 0 && <button className="cr-btn ghost" onClick={() => { setFilterStatus("todos"); setTxType("todos"); setTxAllMonths(false); }}>Limpar</button>}
              </div>
            )}
            <div className="cr-row" style={{ gap: 14, margin: "0 2px 10px", fontSize: 13 }}>
              <span>{list.length} {list.length === 1 ? "lançamento" : "lançamentos"}</span>
              <span style={{ color: "#5C7A56", fontWeight: 600 }}>+{fmtBRL(tot.in)}</span>
              <span style={{ color: "#A1493C", fontWeight: 600 }}>−{fmtBRL(tot.out)}</span>
            </div>
            <div className="cr-card">
              <FinanceTxByDay items={list} rowProps={(f) => ({ onEdit: () => openEdit(f), onRemove: () => remove(f.id), goTo, onOrigin, procedure: f.sourceRef ? null : linkedCardFor(beauty, f), onEffect: effect })} />
            </div>
          </div>
        );
      })()}

      {tab === "planejamento" && (
        <FinancePlanningPanel finance={finance} manualFinance={manualFinance} setFinance={setFinance} month={selectedMonth} settings={settings} setSettings={setSettings} summary={planSummary}
          receiptTarget={receiptTarget} onReceiptTargetHandled={() => setReceiptTarget("")}
          onDetail={(keyOrDetail) => (typeof keyOrDetail === "string" ? showDetail(keyOrDetail) : setDetail(keyOrDetail))} />
      )}

      {tab === "fatura" && (
        <div>
          <div className="cr-row" style={{ margin: "14px 0", alignItems: "center", flexWrap: "wrap" }}>
            <select className="cr-select" style={{ maxWidth: 220 }} aria-label="Cartão da fatura" value={invoiceCard} onChange={(e) => setInvoiceCard(e.target.value)}>
              <option value="">Selecione um cartão</option>
              {cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="cr-row" style={{ gap: 4, flexWrap: "nowrap" }}>
              <button type="button" className="cr-btn ghost" aria-label="Fatura anterior" onClick={() => shiftSelectedMonth(-1)}>←</button>
              <span className="cr-serif" style={{ fontSize: 15, minWidth: 74, textAlign: "center" }}>{monthLabel(selectedMonth)}</span>
              <button type="button" className="cr-btn ghost" aria-label="Próxima fatura" onClick={() => shiftSelectedMonth(1)}>→</button>
              {selectedMonth !== localDateStr(new Date()).slice(0, 7) && <button type="button" className="cr-btn ghost" onClick={returnToCurrentMonth}>hoje</button>}
            </div>
            {invoiceCard && <button className="cr-btn primary" onClick={() => {
              setInvoiceExpenseCardId(invoiceCard);
              setInvoiceExpenseMonth(selectedMonth);
              setEditing("new");
            }}><Plus size={14} /> Adicionar compra à fatura</button>}
          </div>
          {cards.length === 0 && <div className="cr-card"><p className="cr-empty">Cadastre um cartão em "Contas & Cartões" para acompanhar compras e faturas.</p><button className="cr-btn" onClick={() => setTab("contas")}>Cadastrar cartão</button></div>}
          {invoiceDetails && (() => {
            const { card, window, purchases, existingAmount, total, payments, paid, remaining, status, dueDate } = invoiceDetails;
            const plannedInInvoice = invoiceDetails.planned || [];
            const limitSummary = cardLimitSummary(card, finance);
            const limitProgress = Math.min(100, Math.max(0, limitSummary.usedPercent));
            const hasCycleDays = Number(card.closingDay) >= 1 && Number(card.dueDay) >= 1;
            return (
              <div className="cr-invoice-layout">
                <div className="cr-card">
                  <div className="cr-invoice-head">
                    <div style={{ minWidth: 0 }}>
                      <p className="cr-label" style={{ margin: 0 }}>{card.name}</p>
                      <h2 className="cr-serif" style={{ margin: "2px 0 4px", fontSize: 20 }}>Fatura de {monthLabel(selectedMonth)}</h2>
                      <p className="cr-sub" style={{ margin: 0 }}>
                        Pagamento em {fmtDateShort(dueDate)}
                        {hasCycleDays ? ` · compras de ${fmtDateShort(window.previousClose)} a ${fmtDateShort(window.closeDate)}` : ""}
                      </p>
                    </div>
                    <span className="cr-chip" style={status === "paga"
                      ? { background: "#E3EBDF", color: "#4F6B49", fontWeight: 700 }
                      : { background: "#FBEBD4", color: "#96631C", fontWeight: 700 }}>
                      {status === "paga" ? "Paga" : "Aberta"}
                    </span>
                  </div>
                  <button type="button" className="cr-invoice-total cr-summary-inline" onClick={() => showDetail("invoice")} title="Ver de onde vem este valor">
                    <span className="cr-serif" style={{ fontSize: 16 }}>Total da fatura</span>
                    <span className="cr-serif cr-money" style={{ fontSize: 22, color: status === "paga" ? "#5C7A56" : undefined }} title={status === "paga" ? "Fatura paga" : undefined}>{fmtBRL(total)} <ChevronRight size={15} className="cr-summary-arrow-inline" aria-hidden="true" /></span>
                  </button>
                  <div className="cr-grid cr-grid-3" style={{ marginBottom: 12, gap: 10 }}>
                    <SummaryBlock compact label="Já pago" value={fmtBRL(paid)} onClick={() => showDetail("invoicePaid")} />
                    <SummaryBlock compact label="Saldo a pagar" value={fmtBRL(remaining)} onClick={() => showDetail("invoiceRemaining")} />
                    <SummaryBlock compact label="Lançamentos" value={purchases.length} onClick={() => showDetail("invoiceCount")} />
                  </div>
                  <div className="cr-row" style={{ flexWrap: "wrap", marginBottom: 6 }}>
                    {status === "paga"
                      ? <button type="button" className="cr-btn" onClick={() => setInvoicePaidStatus("aberta")}>Reabrir fatura</button>
                      : <button type="button" className="cr-btn primary" disabled={total <= 0} onClick={() => setInvoicePaidStatus("paga")}><Check size={14} /> Marcar como paga</button>}
                    <button type="button" className="cr-btn ghost" onClick={() => setEditingInvoiceCard(card)}>Editar saldo informado</button>
                  </div>
                  {existingAmount > 0 && <p className="cr-sub" style={{ margin: "0 0 10px" }}>Inclui saldo informado manualmente: {fmtBRL(existingAmount)}.</p>}

                  <h3 className="cr-serif" style={{ fontSize: 15, marginTop: 16 }}>Lançamentos</h3>
                  {purchases.length === 0 && <p className="cr-empty">Nenhum lançamento nesta fatura. Use “Adicionar compra à fatura” ou registre um lançamento no Crédito com este cartão.</p>}
                  {purchases.map((f) => (
                    <div className="cr-list-row" key={f.id}>
                      <span className="cr-list-title">{f.desc || f.category || "Compra"}</span>
                      <span className="cr-chip">compra {fmtDateShort(f.date)}</span>
                      {f.installmentGroup && <span className="cr-chip">{f.installmentGroup.index}/{f.installmentGroup.total}</span>}
                      {!f.sourceRef && <ProcedureLinkChip card={linkedCardFor(beauty, f)} onOrigin={onOrigin} />}
                      <span style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: "nowrap" }}>{fmtBRL(f.amount)}</span>
                      {!f.sourceRef && <>
                        <button className="cr-btn ghost" aria-label={`Editar ${f.desc || "lançamento"}`} onClick={() => openEdit(manualFinance.find((entry) => entry.id === f.id) || f)}><Pencil size={13} /></button>
                        <button className="cr-btn ghost danger" aria-label={`Excluir ${f.desc || "lançamento"}`} onClick={() => remove(f.id)}><Trash2 size={13} /></button>
                      </>}
                    </div>
                  ))}

                  {plannedInInvoice.length > 0 && (
                    <div className="cr-invoice-preview">
                      <h3 className="cr-serif" style={{ fontSize: 15, margin: "16px 0 4px" }}>Prévia: previstos que cairiam nesta fatura</h3>
                      <p className="cr-sub" style={{ margin: "0 0 6px" }}>Ainda não aconteceram: não entram no total da fatura nem no limite. Total previsto: {fmtBRL(invoiceDetails.plannedTotal || 0)}.</p>
                      {plannedInInvoice.map((f) => (
                        <div className="cr-list-row is-planned" key={f.id}>
                          <span className="cr-list-title">{f.desc || f.category || "Previsto"}</span>
                          <span className="cr-chip">previsto {fmtDateShort(f.date)}</span>
                          {f.installmentGroup && <span className="cr-chip">{f.installmentGroup.index}/{f.installmentGroup.total}</span>}
                          <span style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: "nowrap" }}>{fmtBRL(f.amount)}</span>
                          {!f.sourceRef && <button type="button" className="cr-btn cr-effect-btn" onClick={() => effect(f)}>Efetivar</button>}
                        </div>
                      ))}
                    </div>
                  )}
                  <h3 className="cr-serif" style={{ fontSize: 15, marginTop: 18 }}>Pagamentos registrados</h3>
                  {payments.map((payment) => (
                    <div className="cr-list-row" key={payment.id}>
                      <span className="cr-list-title">{fmtDateShort(payment.date)}{payment.auto ? " · marcada como paga" : ""}</span>
                      <strong style={{ whiteSpace: "nowrap" }}>{fmtBRL(payment.amount)}</strong>
                      <button className="cr-btn ghost danger" aria-label="Excluir pagamento" onClick={() => removeInvoicePayment(payment.id)}><Trash2 size={13} /></button>
                    </div>
                  ))}
                  {payments.length === 0 && <p className="cr-sub">Nenhum pagamento registrado para esta fatura.</p>}
                  {remaining > 0 && (
                    <div className="cr-row" style={{ marginTop: 12, alignItems: "end", flexWrap: "wrap" }}>
                      <div className="cr-field" style={{ flex: "1 1 160px" }}><label className="cr-label">Valor pago (R$)</label>
                        <MoneyInput className="cr-input" value={invoicePaymentAmount} onChange={(event) => setInvoicePaymentAmount(event.target.value)} /></div>
                      <div className="cr-field" style={{ flex: "1 1 160px" }}><label className="cr-label">Data do pagamento</label>
                        <input type="date" max={todayStr()} className="cr-input" value={invoicePaymentDate} onChange={(event) => setInvoicePaymentDate(event.target.value)} /></div>
                      <button className="cr-btn primary" style={{ marginBottom: 12 }} disabled={!(Number(invoicePaymentAmount) > 0) || Number(invoicePaymentAmount) > remaining || invoicePaymentDate > todayStr()} onClick={registerInvoicePayment}>Registrar pagamento</button>
                    </div>
                  )}
                </div>

                <div className="cr-invoice-side">
                  <div className="cr-card">
                    <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 15 }}>Limite do cartão</h3>
                    <div className="cr-grid" style={{ gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(120px, 100%), 1fr))" }}>
                      <div><p className="cr-label">Limite geral</p><strong>{limitSummary.limit > 0 ? fmtBRL(limitSummary.limit) : "Não informado"}</strong></div>
                      <div><p className="cr-label">Usado</p><strong>{fmtBRL(limitSummary.used)}</strong></div>
                      <div><p className="cr-label">Disponível</p><strong>{limitSummary.limit > 0 ? fmtBRL(limitSummary.available) : "—"}</strong></div>
                    </div>
                    {limitSummary.limit > 0 && (
                      <div style={{ marginTop: 10 }}>
                        <div className="cr-progress-track" role="progressbar" aria-label="Uso do limite do cartão"
                          aria-valuemin={0} aria-valuemax={100} aria-valuenow={limitProgress}>
                          <div className="cr-progress-fill" style={{ width: `${limitProgress}%`, background: limitUseColor(limitSummary) }} />
                        </div>
                        <p className="cr-sub" style={{ margin: "4px 0 0" }}>{limitSummary.usedPercent.toFixed(0)}% do limite em uso</p>
                      </div>
                    )}
                  </div>
                  <div className="cr-card">
                    <h3 className="cr-serif" style={{ margin: "0 0 6px", fontSize: 15 }}>Histórico de faturas</h3>
                    {cardInvoices.length === 0 && <p className="cr-sub" style={{ margin: 0 }}>As faturas aparecem aqui assim que houver um lançamento no cartão.</p>}
                    {cardInvoices.map((invoice) => (
                      <button type="button" key={invoice.month} className={`cr-invoice-history ${invoice.month === selectedMonth ? "active" : ""}`}
                        onClick={() => showInvoiceMonth(invoice.month)} aria-current={invoice.month === selectedMonth ? "true" : undefined}>
                        <span className="cr-serif">{monthLabel(invoice.month)}</span>
                        <span className="cr-chip" style={invoice.status === "paga" ? { background: "#E3EBDF", color: "#4F6B49" } : { background: "#FBEBD4", color: "#96631C" }}>{invoice.status === "paga" ? "Paga" : "Aberta"}</span>
                        <strong className="cr-money" style={invoice.status === "paga" ? { color: "#5C7A56" } : undefined}>{fmtBRL(invoice.total)}</strong>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {tab === "fluxo" && (() => {
        const max = Math.max(1, ...cashFlow.flatMap((m) => [m.income, Math.max(0, m.expense)]));
        const total = cashFlow.reduce((t, m) => ({ income: t.income + m.income, expense: t.expense + m.expense }), { income: 0, expense: 0 });
        const bar = (value, color) => (
          <div style={{ height: 8, borderRadius: 99, background: "var(--line)", overflow: "hidden" }}>
            <div style={{ width: `${Math.min(100, (Math.max(0, value) / max) * 100)}%`, height: "100%", background: color, borderRadius: 99 }} />
          </div>
        );
        return (
          <div style={{ marginTop: 14 }}>
            <p className="cr-sub" style={{ margin: "0 0 14px" }}>Previsão dos próximos {cashFlow.length} meses a partir dos lançamentos agendados e pagos. Renda futura só vira saldo disponível depois de recebida.</p>
            <div className="cr-grid cr-grid-3" style={{ marginBottom: 14 }}>
              <div className="cr-card"><p className="cr-label" style={{ margin: 0 }}>Entradas previstas</p><p className="cr-serif" style={{ fontSize: 22, margin: "4px 0 0", color: "#5C7A56" }}>{fmtBRL(total.income)}</p></div>
              <div className="cr-card"><p className="cr-label" style={{ margin: 0 }}>Saídas previstas</p><p className="cr-serif" style={{ fontSize: 22, margin: "4px 0 0", color: "#A1493C" }}>{fmtBRL(total.expense)}</p></div>
              <div className="cr-card"><p className="cr-label" style={{ margin: 0 }}>Sobra no período</p><p className="cr-serif" style={{ fontSize: 22, margin: "4px 0 0", color: total.income - total.expense >= 0 ? "#5C7A56" : "#A1493C" }}>{fmtBRL(total.income - total.expense)}</p></div>
            </div>
            <div className="cr-card">
              {cashFlow.map((m, i) => (
                <div key={i} style={{ padding: "14px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                  <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                    <strong className="cr-serif" style={{ fontSize: 16, textTransform: "capitalize" }}>{m.month}{i === 0 && selectedMonth === todayStr().slice(0, 7) && <span className="cr-chip" style={{ marginLeft: 8, fontSize: 11 }}>mês atual</span>}</strong>
                    <span style={{ textAlign: "right" }}>
                      <span className="cr-label" style={{ margin: 0, display: "block" }}>Saldo</span>
                      <strong className="cr-serif" style={{ fontSize: 18, color: m.balance >= 0 ? "#5C7A56" : "#A1493C" }}>{fmtBRL(m.balance)}</strong>
                    </span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "70px 1fr auto", gap: "6px 10px", alignItems: "center", fontSize: 13 }}>
                    <span className="cr-sub" style={{ margin: 0 }}>Entradas</span>{bar(m.income, "#5C7A56")}<span style={{ color: "#5C7A56", fontWeight: 600, textAlign: "right" }}>+{fmtBRL(m.income)}</span>
                    <span className="cr-sub" style={{ margin: 0 }}>Saídas</span>{bar(m.expense, "#A1493C")}<span style={{ color: "#A1493C", fontWeight: 600, textAlign: "right" }}>−{fmtBRL(m.expense)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {tab === "investimentos" && <InvestmentsPanel investments={investments} setInvestments={setInvestments} settings={settings} setSettings={setSettings}
        finance={finance} month={selectedMonth} setMonth={setSelectedMonth} />}

      {tab === "contas" && (
        <AccountsCardsPanel accounts={accounts} setAccounts={setAccounts} cards={cards} setCards={setCards} settings={settings} setSettings={setSettings} finance={finance} invoiceMonth={selectedMonth} />
      )}

      {editing && (
        <FinanceModal item={editing === "new" ? null : editing} initialCardId={invoiceExpenseCardId} initialInvoiceMonth={invoiceExpenseMonth} onSave={save} onGenerate={generate} onRegenerate={regenerate} onDiscard={discardDraft} onClose={() => { setEditing(null); setInvoiceExpenseCardId(""); setInvoiceExpenseMonth(""); }} finance={finance}
          accounts={accounts} cards={cards} paymentMethods={settings.paymentMethods || DEFAULT_SETTINGS.paymentMethods}
          categories={settings.financeCategories || DEFAULT_SETTINGS.financeCategories} />
      )}
      {detail && <FinanceDetailModal detail={detail} accounts={accounts} cards={cards} onOpenEntry={openEntryFromDetail} onClose={() => setDetail(null)} onEffect={effect} />}
      {editScopeAsk && (
        <Modal size="small" title="Editar parcela" onClose={() => setEditScopeAsk(null)}>
          <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>
            Esta é a {editScopeAsk.installmentGroup.kind === "sessions" ? "sessão" : "parcela"} {editScopeAsk.installmentGroup.index}/{editScopeAsk.installmentGroup.total} de "{editScopeAsk.desc || editScopeAsk.category}". A edição vale para:
          </p>
          <div className="cr-row" style={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 8 }}>
            <button type="button" className="cr-btn" onClick={() => { setEditing({ ...editScopeAsk, _editScope: "one" }); setEditScopeAsk(null); }}>Só esta {editScopeAsk.installmentGroup.kind === "sessions" ? "sessão" : "parcela"}</button>
            <button type="button" className="cr-btn primary" onClick={() => { setEditing({ ...editScopeAsk, _editScope: "all" }); setEditScopeAsk(null); }}>Todas as {editScopeAsk.installmentGroup.kind === "sessions" ? "sessões" : "parcelas"}</button>
          </div>
        </Modal>
      )}
      {confirmRemove && <FinanceRemoveModal entry={confirmRemove} card={linkedCardFor(beauty, confirmRemove)}
        onCancel={() => setConfirmRemove(null)}
        onConfirm={(options) => { executeRemove({ entry: confirmRemove, ...options }); setConfirmRemove(null); }} />}
      {editingInvoiceCard && <CardModal item={editingInvoiceCard} invoiceMonth={selectedMonth} onSave={(data) => setCards(upsertById(cards, data))} onClose={() => setEditingInvoiceCard(null)} />}
    </div>
  );
}

// Bloco de resumo clicável: abre a lista de lançamentos que compõem o valor.
function SummaryBlock({ label, value, valueStyle, onClick, compact = false }) {
  return (
    <button type="button" className={`cr-card cr-summary-block ${compact ? "is-compact" : ""}`} onClick={onClick}
      title="Ver de onde vem este valor" aria-label={`${label}: ver os lançamentos que compõem este valor`}>
      <span className="cr-label">{label}</span>
      <span className={`${compact ? "cr-summary-value is-compact" : "cr-serif cr-summary-value"}${typeof value === "string" && value.includes("R$") ? " is-money" : ""}`} style={valueStyle}>{value}</span>
      <ChevronRight size={15} className="cr-summary-arrow" aria-hidden="true" />
    </button>
  );
}

const sumAmounts = (list) => (list || []).reduce((total, tx) => total + (Number(tx.amount) > 0 ? Number(tx.amount) : 0), 0);

function financePaymentLabel(tx, accounts, cards) {
  if (tx.cardId) return `Cartão ${(cards || []).find((c) => c.id === tx.cardId)?.name || ""}`.trim();
  if (tx.accountId) return (accounts || []).find((a) => a.id === tx.accountId)?.name || tx.paymentMethod || "";
  if (tx.sourceRef) return tx.sourceKind === "previsao" ? "Estimativa" : "Integrado";
  return tx.paymentMethod || "";
}

// Painel com os lançamentos de um bloco, agrupados e com subtotal; o total final é a soma das mesmas listas do bloco.
// groups: [{ label, sign: 1 | -1, items: [lançamentos], lines: [{ label, amount }] }]
function FinanceDetailModal({ detail, accounts, cards, onOpenEntry, onClose, onEffect }) {
  const [sortBy, setSortBy] = useState("data");
  const today = todayStr();
  const distance = (date) => Math.abs(new Date(`${date || today}T00:00:00`) - new Date(`${today}T00:00:00`));
  const sortItems = (items) => [...items].sort((a, b) => (sortBy === "valor"
    ? Number(b.amount) - Number(a.amount)
    : distance(a.date) - distance(b.date) || String(a.date).localeCompare(String(b.date))));
  const groups = (detail.groups || []).map((group) => {
    const subtotal = sumAmounts(group.items) + (group.lines || []).reduce((t, line) => t + line.amount, 0);
    return { ...group, subtotal };
  });
  const total = groups.reduce((t, group) => t + (group.sign ?? 1) * group.subtotal, 0);
  const empty = groups.every((group) => !(group.items || []).length && !(group.lines || []).length);
  const showGroupHeads = groups.length > 1 || groups.some((group) => group.label);
  const fmt = detail.format || fmtBRL;
  return (
    <Modal size="small" title={detail.title} onClose={onClose}>
      <div className="cr-detail">
        {detail.note && <p className="cr-sub" style={{ marginTop: 0 }}>{detail.note}</p>}
        {detail.extra}
        {!empty && !detail.noSort && (
          <div className="cr-row" style={{ gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
            <span className="cr-sub" style={{ margin: 0 }}>Ordenar:</span>
            <button type="button" className={`cr-tabbtn ${sortBy === "data" ? "active" : ""}`} onClick={() => setSortBy("data")}>Data mais próxima</button>
            <button type="button" className={`cr-tabbtn ${sortBy === "valor" ? "active" : ""}`} onClick={() => setSortBy("valor")}>Valor</button>
          </div>
        )}
        {empty && !detail.hideEmpty && <p className="cr-empty">Nenhum lançamento neste valor.</p>}
        {!empty && groups.map((group, gi) => ((group.items || []).length || (group.lines || []).length || group.showEmpty) ? (
          <section key={group.label || gi} className="cr-detail-group">
            {showGroupHeads && (
              <div className="cr-detail-group-head">
                <strong>{group.sign === -1 ? "− " : groups.length > 1 && gi > 0 ? "+ " : ""}{group.label || "Lançamentos"}</strong>
                <span>{group.countOnly ? `${(group.items || []).length}` : fmt(group.subtotal)}</span>
              </div>
            )}
            {!(group.items || []).length && !(group.lines || []).length && <p className="cr-sub" style={{ margin: "2px 0 6px" }}>Nenhum lançamento.</p>}
            {sortItems(group.items || []).map((tx) => (
              <div key={tx.id} className={`cr-detail-row-wrap ${tx.status === "previsto" || tx.sourceKind === "previsao" ? "is-planned" : ""}`}>
              <button type="button" className="cr-detail-row" onClick={() => onOpenEntry(tx)}
                title={tx.sourceRef ? "Abrir na área de origem" : "Abrir para editar"}>
                <span className="cr-detail-desc">
                  <strong>{tx.desc || tx.category || "Lançamento"}{tx.installmentGroup ? ` (${tx.installmentGroup.index}/${tx.installmentGroup.total})` : ""}</strong>
                  <span>{[tx.category, fmtDateBR(tx.date), financePaymentLabel(tx, accounts, cards),
                    tx.targetInvoiceMonth ? `fatura ${monthLabel(tx.targetInvoiceMonth)}`
                      : tx.paymentMethod === "Crédito" && tx.invoiceMonth ? `fatura ${monthLabel(tx.invoiceMonth)}` : ""].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="cr-detail-amount">{fmtBRL(Number(tx.amount) || 0)}</span>
              </button>
              {onEffect && tx.status === "previsto" && !tx.sourceRef && (
                <button type="button" className="cr-btn cr-effect-btn" onClick={() => onEffect(tx)} title="Virar lançamento real">Efetivar</button>
              )}
              </div>
            ))}
            {(group.lines || []).map((line, li) => (
              <div key={li} className="cr-detail-row is-info">
                <span className="cr-detail-desc"><strong>{line.label}</strong>{line.sub && <span>{line.sub}</span>}</span>
                <span className="cr-detail-amount">{fmtBRL(line.amount)}</span>
              </div>
            ))}
          </section>
        ) : null)}
        {!empty && !detail.hideTotal && (
          <div className="cr-detail-total">
            <span>{detail.totalLabel || "Total"}</span>
            <strong>{detail.formatTotal ? detail.formatTotal(total, groups) : fmt(total)}</strong>
          </div>
        )}
      </div>
    </Modal>
  );
}

function FinanceRemoveModal({ entry, card, onConfirm, onCancel }) {
  const group = entry.installmentGroup;
  const unit = group?.kind === "sessions" ? "sessão" : "parcela";
  const units = group?.kind === "sessions" ? "sessões" : "parcelas";
  const [scope, setScope] = useState(group ? "one" : "all");
  const [removeCard, setRemoveCard] = useState(false);
  // o card só sai junto quando todo o lançamento (ou todas as parcelas) é excluído
  const removesAll = !group || scope === "all" || Number(group.total) === 1;
  return (
    <Modal size="small" title={group ? `Excluir ${unit}` : "Excluir lançamento"} onClose={onCancel}>
      <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>
        {group ? `"${entry.desc || entry.category}" é a ${unit} ${group.index}/${group.total}. O que você quer excluir?` : `Excluir "${entry.desc || entry.category}"?`}
      </p>
      {group && (
        <div style={{ display: "grid", gap: 6, marginBottom: 10 }}>
          <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap" }}>
            <input type="radio" name="remove-scope" checked={scope === "one"} onChange={() => setScope("one")} style={{ minHeight: 0 }} />
            <span style={{ fontSize: 14 }}>Só esta {unit} ({group.index}/{group.total})</span>
          </label>
          <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap" }}>
            <input type="radio" name="remove-scope" checked={scope === "all"} onChange={() => setScope("all")} style={{ minHeight: 0 }} />
            <span style={{ fontSize: 14 }}>Todas as {group.total} {units}</span>
          </label>
        </div>
      )}
      {card && removesAll && (
        <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap", marginBottom: 10 }}>
          <input type="checkbox" checked={removeCard} onChange={(event) => setRemoveCard(event.target.checked)} style={{ minHeight: 0 }} />
          <span style={{ fontSize: 14 }}>Excluir também o card "{card.name}" em Procedimentos estéticos</span>
        </label>
      )}
      {card && !removesAll && <p className="cr-sub" style={{ marginTop: 0 }}>O card "{card.name}" em Procedimentos continua e o valor dele é atualizado.</p>}
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button type="button" className="cr-btn" onClick={onCancel}>Cancelar</button>
        <button type="button" className="cr-btn primary" style={{ background: "#A1493C" }} onClick={() => onConfirm({ scope, removeCard: removesAll && removeCard })}>Excluir</button>
      </div>
    </Modal>
  );
}

function FinancePlanningPanel({ finance, manualFinance, setFinance, month, settings, setSettings, summary, receiptTarget, onReceiptTargetHandled, onDetail = () => {} }) {
  const plan = settings.financePlan || { grossSalary: "", extraIncome: "", deductions: "", netSalary: "", payday: "5", allocations: [] };
  const allocations = Array.isArray(plan.allocations) ? plan.allocations : [];
  const receipts = Array.isArray(plan.receipts) ? plan.receipts : [];
  const [receiptDraft, setReceiptDraft] = useState({ description: "", amount: "", date: todayStr(), frequency: "mensal" });
  const [editingReceiptId, setEditingReceiptId] = useState(null);
  const grossSalary = Number(plan.grossSalary) || 0;
  const extraIncome = Number(plan.extraIncome) || 0;
  const deductionRows = Array.isArray(plan.deductions)
    ? plan.deductions
    : Number(plan.deductions) > 0
      ? [{ id: "legacy-deductions", description: "Descontos anteriores", amount: Number(plan.deductions) }]
      : [];
  const deductions = deductionRows.reduce((total, row) => total + (Number(row.amount) || 0), 0);
  const calculatedNet = Math.max(0, grossSalary + extraIncome - deductions);
  const expectedNet = Number(plan.netSalary) > 0 ? Number(plan.netSalary) : calculatedNet;
  const receiptDate = (receipt) => receiptDateFor(receipt, month);
  const scheduledMonthlyIncome = receipts.reduce((sum, receipt) => sum + (receiptDate(receipt) ? Number(receipt.amount) || 0 : 0), 0);
  const plannedIncome = receipts.length ? scheduledMonthlyIncome : expectedNet;
  const expectedAllocationTotal = allocations.reduce((total, allocation) =>
    total + allocationValue(allocation, plannedIncome), 0);
  const plannedUnallocated = plannedIncome - expectedAllocationTotal;
  const setPlan = (next) => setSettings({ ...settings, financePlan: { ...plan, ...next } });
  const updateDeduction = (id, changes) => setPlan({
    deductions: deductionRows.map((row) => row.id === id ? { ...row, ...changes } : row),
  });
  const addDeduction = () => setPlan({
    deductions: [...deductionRows, { id: uid(), description: "", amount: "" }],
  });
  const removeDeduction = (id) => setPlan({ deductions: deductionRows.filter((row) => row.id !== id) });
  const paydayDates = Array.isArray(plan.paydayDates)
    ? plan.paydayDates
    : plan.payday ? [String(plan.payday)] : [""];
  const updatePayday = (index, value) => setPlan({
    paydayDates: paydayDates.map((date, current) => current === index ? value : date),
  });
  useEffect(() => {
    if (!receiptTarget) return;
    document.getElementById(`finance-receipt-${receiptTarget}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    onReceiptTargetHandled();
  }, [receiptTarget, onReceiptTargetHandled]);
  const addReceipt = () => {
    if (!receiptDraft.description.trim() || !(Number(receiptDraft.amount) > 0) || !receiptDraft.date) return;
    const row = { ...receiptDraft, description: receiptDraft.description.trim(), amount: Number(receiptDraft.amount) };
    setPlan({ receipts: editingReceiptId
      ? receipts.map((receipt) => (receipt.id === editingReceiptId ? { ...receipt, ...row, id: receipt.id } : receipt))
      : [...receipts, { ...row, id: uid() }] });
    setReceiptDraft({ description: "", amount: "", date: todayStr(), frequency: "mensal" });
    setEditingReceiptId(null);
  };
  const startEditReceipt = (receipt) => {
    setEditingReceiptId(receipt.id);
    setReceiptDraft({ description: receipt.description || "", amount: String(receipt.amount ?? ""), date: receipt.date || todayStr(), frequency: receipt.frequency || "mensal" });
    setTimeout(() => document.getElementById("finance-receipt-form")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
  };
  const cancelEditReceipt = () => { setEditingReceiptId(null); setReceiptDraft({ description: "", amount: "", date: todayStr(), frequency: "mensal" }); };
  // Lançamento de entrada que já existe (pendente/agendado): confirmar marca como recebido (pago), sem criar outro.
  const confirmReceipt = (transaction, date) => {
    if (!manualFinance.some((entry) => entry.id === transaction.id)) return;
    setFinance(manualFinance.map((entry) => (entry.id === transaction.id ? { ...entry, status: "pago", date: entry.date || date } : entry)));
  };
  const removeReceipt = (id) => setPlan({ receipts: receipts.filter((receipt) => receipt.id !== id) });
  const registerReceipt = (receipt, date) => {
    const sourceRef = { type: "receiptSchedule", sourceId: receipt.id, eventId: month };
    const existing = manualFinance.find((transaction) => transaction.sourceRef?.type === sourceRef.type
      && transaction.sourceRef.sourceId === sourceRef.sourceId && transaction.sourceRef.eventId === sourceRef.eventId);
    if (existing || !date || date > todayStr()) return;
    setFinance(upsertById(manualFinance, {
      id: `income:${receipt.id}:${month}`,
      type: "entrada", category: "Recebimentos", desc: receipt.description,
      amount: Number(receipt.amount), date, status: "pago", sourceRef, sourceLabel: receipt.description,
    }));
  };
  const updateAllocation = (id, changes) => setPlan({
    allocations: allocations.map((allocation) => allocation.id === id ? { ...allocation, ...changes } : allocation),
  });
  const removeAllocation = (id) => setPlan({ allocations: allocations.filter((allocation) => allocation.id !== id) });
  const addAllocation = () => setPlan({
    allocations: [...allocations, {
      id: uid(), category: "", mode: "percent", amount: "", priority: "normal", protected: false,
    }],
  });

  const monthIncome = summary.receivedIncome;

  return (
    <div>
      <p className="cr-sub" style={{ margin: "14px 0" }}>
        Planeje sua renda e a distribuição do orçamento de {monthLabel(month)}. A renda prevista é apenas uma referência: dinheiro futuro só entra no cálculo de disponibilidade depois de ser registrado como recebido.
      </p>
      <div className="cr-card" style={{ marginBottom: 16 }}>
        <div className="cr-row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 className="cr-serif" style={{ fontSize: 18, margin: 0 }}>Recebimentos previstos</h2>
            <p className="cr-sub" style={{ margin: "4px 0 0" }}>Cadastre cada parcela, adiantamento ou renda recorrente separadamente. Ao registrar como recebido, o valor passa a contar uma única vez no saldo e no planejamento.</p>
          </div>
        </div>
        {receipts.map((receipt) => {
          const date = receiptDate(receipt);
          const eventId = month;
          const matchingIncome = findReceiptIncome(finance, receipt, eventId, date);
          const registered = !!matchingIncome;
          const received = matchingIncome && (!matchingIncome.status || matchingIncome.status === "pago");
          return (
            <div className="cr-list-row" id={`finance-receipt-${receipt.id}`} key={receipt.id}>
              <div style={{ flex: 1 }}>
                <strong>{receipt.description}</strong>
                <div className="cr-sub" style={{ margin: 0 }}>{date ? fmtDateShort(date) : "Não previsto neste mês"} · {receipt.frequency === "mensal" ? "Mensal" : "Pontual"}</div>
              </div>
              <strong>{fmtBRL(receipt.amount)}</strong>
              {date && (received
                ? <span className="cr-chip" style={{ background: "#E3EBDF", color: "#4F6B49" }}>Recebido</span>
                : registered
                  ? <button className="cr-btn primary" disabled={date > todayStr() || !manualFinance.some((entry) => entry.id === matchingIncome.id)}
                      title={date > todayStr() ? `Libera em ${fmtDateShort(date)}` : "Marca o lançamento que já existe como recebido"}
                      onClick={() => confirmReceipt(matchingIncome, date)}>Confirmar recebimento</button>
                  : <button className="cr-btn" disabled={date > todayStr()} title={date > todayStr() ? `Libera em ${fmtDateShort(date)}` : undefined} onClick={() => registerReceipt(receipt, date)}>Registrar recebimento</button>)}
              <button className="cr-btn ghost" aria-label="Editar recebimento previsto" title="Editar" onClick={() => startEditReceipt(receipt)}><Pencil size={13} /></button>
              <button className="cr-btn ghost danger" aria-label="Remover recebimento previsto" onClick={() => removeReceipt(receipt.id)}><Trash2 size={13} /></button>
            </div>
          );
        })}
        {editingReceiptId && <p className="cr-label" style={{ margin: "12px 0 0" }}>Editando "{receipts.find((r) => r.id === editingReceiptId)?.description}"</p>}
        <div className="cr-grid cr-grid-4" style={{ marginTop: 10 }} id="finance-receipt-form">
          <div className="cr-field"><label className="cr-label">Descrição</label><input className="cr-input" value={receiptDraft.description} onChange={(event) => setReceiptDraft({ ...receiptDraft, description: event.target.value })} placeholder="Salário, adiantamento…" /></div>
          <div className="cr-field"><label className="cr-label">Valor recebido (R$)</label><MoneyInput className="cr-input" value={receiptDraft.amount} onChange={(event) => setReceiptDraft({ ...receiptDraft, amount: event.target.value })} /></div>
          <div className="cr-field"><label className="cr-label">Data</label><input type="date" className="cr-input" value={receiptDraft.date} onChange={(event) => setReceiptDraft({ ...receiptDraft, date: event.target.value })} /></div>
          <div className="cr-field"><label className="cr-label">Frequência</label>
            <select className="cr-select" value={receiptDraft.frequency} onChange={(event) => setReceiptDraft({ ...receiptDraft, frequency: event.target.value })}>
              <option value="mensal">Mensal</option><option value="pontual">Pontual</option>
            </select></div>
        </div>
        <button className="cr-btn primary" disabled={!receiptDraft.description.trim() || !(Number(receiptDraft.amount) > 0) || !receiptDraft.date} onClick={addReceipt}>{editingReceiptId ? <><Check size={13} /> Salvar alterações</> : <><Plus size={13} /> Adicionar recebimento</>}</button>
        {editingReceiptId && <button className="cr-btn ghost" style={{ marginLeft: 6 }} onClick={cancelEditReceipt}>Cancelar</button>}
      </div>
      <div className="cr-grid cr-grid-3" style={{ marginBottom: 16 }}>
        <div className="cr-card">
          <p className="cr-label">Salário bruto mensal</p>
          <MoneyInput className="cr-input" value={plan.grossSalary ?? ""}
            onChange={(event) => setPlan({ grossSalary: event.target.value })} aria-label="Salário bruto mensal" />
        </div>
        <div className="cr-card">
          <p className="cr-label">Renda extra prevista</p>
          <MoneyInput className="cr-input" value={plan.extraIncome ?? ""}
            onChange={(event) => setPlan({ extraIncome: event.target.value })} aria-label="Renda extra prevista" />
        </div>
        <div className="cr-card">
          <div className="cr-row" style={{ justifyContent: "space-between" }}>
            <p className="cr-label" style={{ margin: 0 }}>Descontos e deduções</p>
            <button type="button" className="cr-btn ghost" aria-label="Adicionar desconto" onClick={addDeduction}><Plus size={13} /> Desconto</button>
          </div>
          {deductionRows.map((row) => (
            <div className="cr-row" key={row.id} style={{ marginTop: 8 }}>
              <input className="cr-input" aria-label="Nome do desconto" placeholder="Ex.: INSS, plano de saúde"
                value={row.description || ""} onChange={(event) => updateDeduction(row.id, { description: event.target.value })} />
              <MoneyInput className="cr-input" aria-label="Valor do desconto"
                value={row.amount ?? ""} onChange={(event) => updateDeduction(row.id, { amount: event.target.value })} />
              <button type="button" className="cr-btn ghost danger" aria-label="Remover desconto" onClick={() => removeDeduction(row.id)}><Trash2 size={13} /></button>
            </div>
          ))}
          {deductionRows.length === 0 && <p className="cr-sub">Nenhum desconto cadastrado. Total: {fmtBRL(0)}</p>}
          {deductionRows.length > 0 && <p className="cr-sub" style={{ marginBottom: 0 }}>Total descontado: {fmtBRL(deductions)}</p>}
        </div>
        <div className="cr-card">
          <p className="cr-label">Salário líquido esperado (opcional)</p>
          <MoneyInput className="cr-input" value={plan.netSalary ?? ""}
            onChange={(event) => setPlan({ netSalary: event.target.value })} aria-label="Salário líquido esperado" />
          <p className="cr-sub" style={{ margin: "6px 0 0" }}>Estimativa calculada: {fmtBRL(calculatedNet)}.</p>
        </div>
        <div className="cr-card">
          <div className="cr-row" style={{ justifyContent: "space-between" }}>
            <p className="cr-label" style={{ margin: 0 }}>Dias previstos para receber</p>
            <button type="button" className="cr-btn ghost" aria-label="Adicionar dia de recebimento"
              onClick={() => setPlan({ paydayDates: [...paydayDates, ""] })}><Plus size={13} /> Data</button>
          </div>
          {paydayDates.map((date, index) => (
            <div className="cr-row" key={`${index}-${date}`} style={{ marginTop: 8 }}>
              <input type="number" min="1" max="31" step="1" className="cr-input" value={date}
                onChange={(event) => updatePayday(index, event.target.value)} aria-label={`Dia previsto ${index + 1}`} />
              {paydayDates.length > 1 && <button type="button" className="cr-btn ghost danger" aria-label="Remover dia de recebimento"
                onClick={() => setPlan({ paydayDates: paydayDates.filter((_, current) => current !== index) })}><Trash2 size={13} /></button>}
            </div>
          ))}
        </div>
        <div className="cr-card">
          <p className="cr-label">Renda líquida prevista</p>
          <p className="cr-serif" style={{ fontSize: 20, margin: 0 }}>{fmtBRL(plannedIncome)}</p>
          <p className="cr-sub" style={{ margin: "6px 0 0" }}>Recebido em {monthLabel(month)}: {fmtBRL(monthIncome)}</p>
        </div>
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
          <div>
            <h2 className="cr-serif" style={{ fontSize: 18, margin: 0 }}>Distribuição do orçamento</h2>
            <p className="cr-sub" style={{ margin: "4px 0 0" }}>Defina limites por percentual ou valor. Valores protegidos representam reserva/objetivos e reduzem o dinheiro livre sem serem tratados como consumo. Classifique a transferência realizada e use a mesma categoria da alocação para evitar desconto duplicado.</p>
          </div>
          <button className="cr-btn primary" onClick={addAllocation}><Plus size={14} /> Adicionar categoria</button>
        </div>
        {allocations.length === 0 && <p className="cr-empty">Nenhuma distribuição configurada ainda.</p>}
        {allocations.map((allocation) => (
          <div className="cr-card" key={allocation.id} style={{ marginTop: 10, padding: 12 }}>
            <div className="cr-grid cr-grid-3">
              <div className="cr-field">
                <label className="cr-label">Categoria / objetivo</label>
                <input className="cr-input" value={allocation.category || ""}
                  onChange={(event) => updateAllocation(allocation.id, { category: event.target.value })}
                  placeholder="ex.: Moradia, Reserva de emergência" />
              </div>
              <div className="cr-field">
                <label className="cr-label">Tipo de limite</label>
                <select className="cr-select" value={allocation.mode || "percent"}
                  onChange={(event) => updateAllocation(allocation.id, { mode: event.target.value })}>
                  <option value="percent">Percentual da renda recebida</option>
                  <option value="fixed">Valor fixo mensal</option>
                </select>
              </div>
              <div className="cr-field">
                <label className="cr-label">{allocation.mode === "fixed" ? "Valor mensal (R$)" : "Percentual (%)"}</label>
                <MoneyInput className="cr-input" value={allocation.amount ?? ""}
                  onChange={(event) => updateAllocation(allocation.id, { amount: event.target.value })} />
              </div>
              <div className="cr-field">
                <label className="cr-label">Prioridade</label>
                <select className="cr-select" value={allocation.priority || "normal"}
                  onChange={(event) => updateAllocation(allocation.id, { priority: event.target.value })}>
                  <option value="high">Prioritária</option>
                  <option value="normal">Normal</option>
                  <option value="low">Opcional</option>
                </select>
              </div>
              <label className="cr-row" style={{ alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input type="checkbox" checked={allocation.protected === true}
                  onChange={(event) => updateAllocation(allocation.id, { protected: event.target.checked })} />
                <span className="cr-label" style={{ margin: 0 }}>Valor protegido (reserva/investimento)</span>
              </label>
              <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <span className="cr-sub" style={{ margin: 0 }}>
                  Limite planejado: {fmtBRL(allocationValue(allocation, plannedIncome))} · recebido: {fmtBRL(allocationValue(allocation, monthIncome))}
                </span>
                <button className="cr-btn ghost danger" onClick={() => removeAllocation(allocation.id)} aria-label="Remover categoria">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {allocations.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="cr-row" style={{ justifyContent: "space-between" }}>
              <span className="cr-sub" style={{ margin: 0 }}>Distribuído sobre a renda prevista: {fmtBRL(expectedAllocationTotal)}</span>
              <strong role={plannedUnallocated < 0 ? "alert" : undefined} style={{ color: plannedUnallocated >= 0 ? "#5C7A56" : "#A1493C" }}>
                {plannedUnallocated < 0
                  ? `Plano excede o líquido esperado em ${fmtBRL(Math.abs(plannedUnallocated))}`
                  : `Líquido esperado sem distribuição: ${fmtBRL(plannedUnallocated)}`}
              </strong>
            </div>
            <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 4 }}>
              <span className="cr-sub" style={{ margin: 0 }}>Distribuído com dinheiro já recebido: {fmtBRL(summary.allocationTotal)}</span>
              <span className="cr-sub" style={{ margin: 0 }}>Ainda não distribuído: {fmtBRL(summary.unallocated)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="cr-card">
        <h2 className="cr-serif" style={{ fontSize: 18, margin: "0 0 8px" }}>Dinheiro do mês: recebido, comprometido e gasto</h2>
        <p className="cr-sub" style={{ margin: "0 0 12px" }}>
          Só lançamentos de entrada com status pago contam como renda recebida. Despesas pendentes são compromissos, não gastos realizados. Ao registrar uma despesa, marque-a como paga quando o pagamento acontecer para que os valores não sejam contados duas vezes.
        </p>
        <div className="cr-grid cr-grid-3">
          <SummaryBlock compact label="Recebido" value={fmtBRL(summary.receivedIncome)} onClick={() => onDetail("income")} />
          <SummaryBlock compact label="Gasto" value={fmtBRL(summary.spent)} onClick={() => onDetail("spent")} />
          <SummaryBlock compact label="Comprometido" value={fmtBRL(summary.commitments)} onClick={() => onDetail("commitments")} />
          <SummaryBlock compact label="Protegido para objetivos (ainda não transferido)" value={fmtBRL(summary.reservedRemaining)} onClick={() => onDetail("reservedRemaining")} />
          <SummaryBlock compact label="Transferido para reserva/investimento" value={fmtBRL(summary.transferPaid)} onClick={() => onDetail("transferPaid")} />
          <SummaryBlock compact label="Disponível sem comprometer metas" value={fmtBRL(summary.available)}
            valueStyle={{ color: summary.available >= 0 ? "#5C7A56" : "#A1493C" }} onClick={() => onDetail("available")} />
          <SummaryBlock compact label="Líquido esperado (não recebido)" value={fmtBRL(expectedNet)} onClick={() => onDetail({
            title: "Líquido esperado (não recebido)", noSort: true, totalLabel: "Líquido esperado",
            note: "Vem dos valores informados acima no Planejamento, não de lançamentos.",
            groups: Number(plan.netSalary) > 0
              ? [{ label: "", sign: 1, items: [], lines: [{ label: "Salário líquido informado", amount: Number(plan.netSalary) }] }]
              : [
                { label: "Renda", sign: 1, items: [], lines: [{ label: "Salário bruto", amount: grossSalary }, { label: "Renda extra prevista", amount: extraIncome }].filter((line) => line.amount > 0) },
                { label: "Descontos", sign: -1, items: [], lines: deductionRows.map((row) => ({ label: row.description || "Desconto", amount: Number(row.amount) || 0 })).filter((line) => line.amount > 0) },
              ],
            formatTotal: (total) => fmtBRL(Math.max(0, total)),
          })} />
        </div>
        {summary.available < 0 && (
          <p role="alert" style={{ color: "#A1493C", marginBottom: 0 }}>
            Seus gastos, compromissos e reservas excedem em {fmtBRL(Math.abs(summary.available))} a renda recebida deste mês. Não conte com rendas futuras para cobrir esse saldo.
          </p>
        )}
        {summary.byCategory.length > 0 && (
          <div className="cr-card" style={{ marginTop: 14 }}>
            <h3 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 16 }}>Limites por categoria: realizado x planejado</h3>
            {summary.byCategory.map((category) => (
              <div className="cr-list-row" key={category.id} style={{ flexWrap: "wrap" }}>
                <span className="cr-list-title" style={{ flex: 1 }}>{category.category}</span>
                <span className="cr-chip">Limite {fmtBRL(category.limit)}</span>
                <span className="cr-chip">Realizado {fmtBRL(category.spent)}</span>
                <span className="cr-chip">Comprometido {fmtBRL(category.committed)}</span>
                {category.planned > 0 && <span className="cr-chip">Estimado {fmtBRL(category.planned)}</span>}
                <span className="cr-chip" style={category.remaining < 0 ? { background: "#F6DEDA", color: "#A1493C" } : undefined}>
                  Saldo do limite {fmtBRL(category.remaining)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ProcedureLinkChip({ card, onOrigin }) {
  if (!card) return null;
  return (
    <button type="button" className="cr-chip cr-chip-btn cr-proc-link-chip" title={`Lançamento do procedimento "${card.name}". Abrir o card.`}
      onClick={(event) => { event.stopPropagation(); if (onOrigin) onOrigin({ type: "beauty", sourceId: card.id }); }}>
      <Sparkle size={11} style={{ verticalAlign: "-1px", marginRight: 3 }} />Procedimento: {card.name || "sem nome"}
    </button>
  );
}

function FinanceRow({ f, onEdit, onRemove, goTo, onOrigin, procedure, onEffect }) {
  const st = effectiveStatus(f);
  const originTabs = { shopping: "shopping", beauty: "beauty", hobbies: "hobbies", receiptSchedule: "finance" };
  const deletableSource = ["receiptSchedule", "shopping", "beauty", "hobbies"].includes(f.sourceRef?.type);
  return (
    <div className={`cr-list-row ${f.status === "previsto" || f.sourceKind === "previsao" ? "is-planned" : ""}`}>
      <span className="cr-chip">{fmtDateShort(f.date)}</span>
      <span className="cr-list-title" style={{ flex: 1 }}>{f.desc || f.category}</span>
      <span className="cr-chip">{f.category}</span>
      {f.type === "saida" && <span className="cr-chip">{EXPENSE_CLASS_LABEL[f.expenseClass] || EXPENSE_CLASS_LABEL.variable}</span>}
      {f.type === "saida" && Number(f.plannedAmount) > 0 && Number(f.plannedAmount) !== Number(f.amount)
        && <span className="cr-chip">prev. {fmtBRL(f.plannedAmount)}</span>}
      {f.paymentMethod && <span className="cr-chip">{f.paymentMethod}</span>}
      {f.installmentGroup && <span className="cr-chip">{f.installmentGroup.index}/{f.installmentGroup.total}</span>}
      {f.recurringId && <span className="cr-chip">recorrente</span>}
      <ProcedureLinkChip card={procedure} onOrigin={onOrigin} />
      {f.sourceRef && <span className="cr-chip">{f.sourceKind === "previsao" ? "Estimativa" : "Integrado"} · {f.sourceLabel}</span>}
      <span className="cr-chip" style={st === "atrasado" ? { background: "#F6DEDA", color: "#A1493C" } : st === "cancelado" ? { opacity: 0.6 } : undefined}>{STATUS_LABEL[st]}</span>
      <span style={{ color: f.type === "entrada" ? "#5C7A56" : "#A1493C", fontWeight: 600, fontSize: 13.5 }}>
        {f.type === "entrada" ? "+" : "-"}{fmtBRL(f.amount)}
      </span>
      {f.sourceRef
        ? <>
          <button className="cr-btn ghost" title={`Abrir ${f.sourceLabel} na aba de origem`}
            onClick={() => onOrigin ? onOrigin(f.sourceRef) : goTo(originTabs[f.sourceRef.type] || "finance")}>Origem</button>
          {deletableSource && f.sourceKind !== "previsao" && <button className="cr-btn ghost danger" aria-label="Excluir lançamento integrado" onClick={onRemove}><Trash2 size={14} /></button>}
        </>
        : <>
          {onEffect && f.status === "previsto" && <button type="button" className="cr-btn cr-effect-btn" onClick={() => onEffect(f)} title="Virar lançamento real">Efetivar</button>}
          <button className="cr-btn ghost" onClick={onEdit}><Pencil size={14} /></button>
          <button className="cr-btn ghost danger" onClick={onRemove}><Trash2 size={14} /></button>
        </>}
    </div>
  );
}

// Lista de lançamentos agrupada por dia: descrição, categoria e valor (verde entrada, vermelho saída).
const WEEKDAY_SHORT_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
function FinanceTxLine({ f, onEdit, onRemove, goTo, onOrigin, procedure, onEffect }) {
  const st = effectiveStatus(f);
  const originTabs = { shopping: "shopping", beauty: "beauty", hobbies: "hobbies", receiptSchedule: "finance" };
  const deletableSource = ["receiptSchedule", "shopping", "beauty", "hobbies"].includes(f.sourceRef?.type);
  const planned = f.status === "previsto" || f.sourceKind === "previsao";
  const meta = [
    f.category,
    f.paymentMethod,
    f.installmentGroup ? `${f.installmentGroup.index}/${f.installmentGroup.total}` : "",
    f.recurringId ? "recorrente" : "",
    f.sourceRef ? (f.sourceKind === "previsao" ? "estimativa" : "integrado") : "",
  ].filter(Boolean).join(" · ");
  const statusStyle = st === "atrasado" ? { background: "#F6DEDA", color: "#A1493C" } : st === "cancelado" ? { opacity: 0.6 } : undefined;
  return (
    <div className={`cr-tx-line ${planned ? "is-planned" : ""}`}>
      <div className="cr-tx-main">
        <span className="cr-tx-desc" style={{ textDecoration: st === "cancelado" ? "line-through" : "none" }}>{f.desc || f.category || "Lançamento"}</span>
        <span className="cr-tx-meta">
          {meta}
          {st !== "pago" && <span className="cr-chip cr-tx-status" style={statusStyle}>{STATUS_LABEL[st]}</span>}
          <ProcedureLinkChip card={procedure} onOrigin={onOrigin} />
        </span>
      </div>
      <span className="cr-tx-amount" style={{ color: f.type === "entrada" ? "#5C7A56" : "#A1493C" }}>{f.type === "entrada" ? "+" : "−"}{fmtBRL(f.amount)}</span>
      <span className="cr-tx-actions">
        {f.sourceRef
          ? <>
            <button className="cr-btn ghost" title={`Abrir ${f.sourceLabel} na aba de origem`} onClick={() => onOrigin ? onOrigin(f.sourceRef) : goTo(originTabs[f.sourceRef.type] || "finance")}>Origem</button>
            {deletableSource && f.sourceKind !== "previsao" && <button className="cr-btn ghost danger" aria-label="Excluir lançamento integrado" onClick={onRemove}><Trash2 size={14} /></button>}
          </>
          : <>
            {onEffect && f.status === "previsto" && <button type="button" className="cr-btn cr-effect-btn" onClick={() => onEffect(f)} title="Virar lançamento real">Efetivar</button>}
            <button className="cr-btn ghost" aria-label="Editar lançamento" onClick={onEdit}><Pencil size={14} /></button>
            <button className="cr-btn ghost danger" aria-label="Excluir lançamento" onClick={onRemove}><Trash2 size={14} /></button>
          </>}
      </span>
    </div>
  );
}

function FinanceTxByDay({ items, rowProps }) {
  const days = [];
  items.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")).forEach((f) => {
    const last = days[days.length - 1];
    if (last && last.date === f.date) last.items.push(f); else days.push({ date: f.date, items: [f] });
  });
  if (days.length === 0) return <p className="cr-empty">Nenhum lançamento encontrado.</p>;
  return days.map((day) => {
    const net = day.items.filter((f) => effectiveStatus(f) !== "cancelado").reduce((t, f) => t + (f.type === "entrada" ? 1 : -1) * (Number(f.amount) || 0), 0);
    const d = /^\d{4}-\d{2}-\d{2}$/.test(day.date || "") ? new Date(`${day.date}T12:00:00`) : null;
    return (
      <div key={day.date || "sem-data"} className="cr-tx-day">
        <div className="cr-tx-dayhead">
          <span>{d ? `${WEEKDAY_SHORT_PT[d.getDay()]}, ${fmtDateShort(day.date)}` : "Sem data"}</span>
          <span style={{ color: net >= 0 ? "#5C7A56" : "#A1493C" }}>{net >= 0 ? "+" : "−"}{fmtBRL(Math.abs(net))}</span>
        </div>
        {day.items.map((f) => <FinanceTxLine key={f.id} f={f} {...rowProps(f)} />)}
      </div>
    );
  });
}

// Bloco recolhível da Visão mensal (começa fechado; lembra se ficou aberto).
// Aviso da visão mensal: ícone, título, frase curta e linhas organizadas (nome à esquerda, valor à direita)
function FinanceNotice({ tone = "info", icon, title, subtitle, onClose, children }) {
  return (
    <div className={`cr-notice is-${tone}`} role={tone === "alert" ? "status" : undefined}>
      <span className="cr-notice-icon">{icon}</span>
      <div className="cr-notice-body">
        <div className="cr-notice-head">
          <h3 className="cr-serif">{title}</h3>
          {onClose && <button type="button" className="cr-notice-close" aria-label="Fechar aviso" title="Fechar" onClick={onClose}><X size={14} /></button>}
        </div>
        {subtitle && <p className="cr-notice-sub">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

function VisaoFold({ id, title, hint, children }) {
  const [open, toggle] = useSavedOpen(`finance-visao-${id}`);
  return (
    <div style={{ marginBottom: 12 }}>
      <button type="button" className="cr-card cr-fold-head" onClick={toggle} aria-expanded={open}>
        <ChevronRight size={16} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform .15s", flexShrink: 0 }} />
        <span className="cr-serif" style={{ fontSize: 15.5, fontWeight: 600 }}>{title}</span>
        {hint && <span className="cr-sub" style={{ margin: "0 0 0 auto", fontSize: 12.5, textAlign: "right" }}>{hint}</span>}
      </button>
      {open && <div style={{ marginTop: 10 }}>{children}</div>}
    </div>
  );
}

// Meta de investimento mensal: padrão (vale do mês visualizado em diante) e ajuste de um mês específico.
function InvestmentGoalCard({ investments, finance, settings, setSettings, month, setMonth }) {
  const goals = settings.investmentGoals || {};
  const goal = investmentGoalFor(goals, month);
  const defaultGoal = investmentGoalFor({ defaults: goals.defaults }, month);
  const monthGoal = (goals.months || {})[month];
  const m = monthInvestments(investments, finance, goals, month);
  const [defaultDraft, setDefaultDraft] = useState(null);
  const [monthDraft, setMonthDraft] = useState(null);
  const commitDefault = () => {
    if (defaultDraft === null) return;
    setSettings({ ...settings, investmentGoals: setDefaultInvestmentGoal(goals, defaultDraft === "" ? null : Number(defaultDraft), month) });
    setDefaultDraft(null);
  };
  const commitMonth = () => {
    if (monthDraft === null) return;
    setSettings({ ...settings, investmentGoals: setMonthInvestmentGoal(goals, month, monthDraft === "" ? null : Number(monthDraft)) });
    setMonthDraft(null);
  };
  const onEnter = (commit) => (e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } };
  const pct = m.progress === null ? 0 : Math.round(m.progress * 100);
  return (
    <div className="cr-card" style={{ marginBottom: 18 }}>
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>Meta de investimento mensal</h3>
        <div className="cr-row" style={{ gap: 4, flexWrap: "nowrap" }}>
          <button type="button" className="cr-btn ghost" aria-label="Mês anterior" onClick={() => setMonth(shiftMonthStr(month, -1))}>←</button>
          <span style={{ minWidth: 64, textAlign: "center" }}>{monthLabel(month)}</span>
          <button type="button" className="cr-btn ghost" aria-label="Próximo mês" onClick={() => setMonth(shiftMonthStr(month, 1))}>→</button>
        </div>
      </div>
      <div className="cr-row" style={{ gap: 12, flexWrap: "wrap", marginTop: 10 }}>
        <div className="cr-field" style={{ flex: "1 1 180px", margin: 0 }}>
          <label className="cr-label">Meta padrão (R$ por mês)</label>
          <MoneyInput className="cr-input" aria-label="Meta padrão de investimento mensal"
            value={defaultDraft ?? (defaultGoal.amount ?? "")} placeholder="Ex.: 500"
            onChange={(e) => setDefaultDraft(e.target.value)} onBlur={commitDefault} onKeyDown={onEnter(commitDefault)} />
          <p className="cr-sub" style={{ margin: "4px 0 0", fontSize: 12 }}>Vale de {monthLabel(month)} em diante. Os meses anteriores mantêm a meta que tinham.</p>
        </div>
        <div className="cr-field" style={{ flex: "1 1 180px", margin: 0 }}>
          <label className="cr-label">Meta só de {monthLabel(month)} (R$)</label>
          <MoneyInput className="cr-input" aria-label={`Meta de investimento de ${monthLabel(month)}`}
            value={monthDraft ?? (monthGoal ?? "")} placeholder={defaultGoal.amount !== null ? `Padrão: ${fmtBRL(defaultGoal.amount)}` : "Opcional"}
            onChange={(e) => setMonthDraft(e.target.value)} onBlur={commitMonth} onKeyDown={onEnter(commitMonth)} />
          <p className="cr-sub" style={{ margin: "4px 0 0", fontSize: 12 }}>
            {monthGoal !== undefined
              ? <>Ajuste só deste mês. <button type="button" className="cr-btn ghost" style={{ padding: "0 4px", minHeight: 0, display: "inline" }}
                onClick={() => setSettings({ ...settings, investmentGoals: setMonthInvestmentGoal(goals, month, null) })}>usar o padrão</button></>
              : "Deixe em branco para usar o padrão."}
          </p>
        </div>
      </div>
      <div className="cr-grid cr-grid-3" style={{ marginTop: 12, gap: 8 }}>
        <div><p className="cr-label" style={{ margin: 0 }}>Meta do mês</p><strong>{goal.amount === null ? "—" : fmtBRL(goal.amount)}</strong></div>
        <div><p className="cr-label" style={{ margin: 0 }}>Investido no mês</p><strong>{fmtBRL(m.invested)}</strong></div>
        <div><p className="cr-label" style={{ margin: 0 }}>{m.remaining > 0 || goal.amount === null ? "Falta investir" : "Meta batida"}</p>
          <strong style={{ color: goal.amount !== null && m.remaining === 0 ? "#5C7A56" : undefined }}>
            {goal.amount === null ? "—" : m.remaining > 0 ? fmtBRL(m.remaining) : m.exceeded > 0 ? `+${fmtBRL(m.exceeded)}` : "✓"}
          </strong></div>
      </div>
      {goal.amount !== null && (
        <div className="cr-progress-track" style={{ marginTop: 8 }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Quanto da meta já foi investido">
          <div className="cr-progress-fill" style={{ width: `${pct}%`, background: MONTH_GROUP_META.investments.color }} />
        </div>
      )}
      <p className="cr-sub" style={{ margin: "8px 0 0", fontSize: 12 }}>
        Investido no mês: os investimentos abaixo com data em {monthLabel(month)} e os lançamentos de Finanças classificados como Investimento (pagos). Um mesmo aporte nos dois lugares (mesma data e valor) conta uma vez só.
      </p>
      {m.items.length > 0 && (
        <div style={{ marginTop: 8 }}>
          {m.items.map((item) => (
            <div key={item.id} className="cr-list-row" style={{ padding: "4px 0" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                {item.investmentId && (!item.desc || item.desc === "Aporte")
                  ? <div className="cr-serif cr-invest-cheer">{investmentCheer(item.investmentId)}</div>
                  : <div>{item.desc || "Aporte"}</div>}
                <div className="cr-sub" style={{ margin: 0 }}>{[item.investmentId ? "" : "Lançamento em Finanças", fmtDateShort(item.date)].filter(Boolean).join(" · ")}</div>
              </div>
              {item.investmentId && item.category && item.category !== "Investimento" && <span className="cr-chip cr-invest-bank">{item.category}</span>}
              <strong>{fmtBRL(Number(item.amount) || 0)}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Mensagens de incentivo para aportes sem nome (sempre a mesma para o mesmo aporte)
const INVESTMENT_CHEERS = [
  "Muito bem, você conseguiu guardar dinheiro!",
  "Arrasou! Mais um passo rumo ao seu sonho",
  "Você está na meta, continue assim",
  "Falta pouco para alcançar seu sonho",
  "Que orgulho: mais um aporte feito",
  "Seu eu do futuro agradece",
  "Pouquinho a pouquinho, você chega lá",
  "Dinheiro guardado é tranquilidade",
];
function investmentCheer(id) {
  const key = String(id || "");
  let h = 0;
  for (let k = 0; k < key.length; k++) h = (h * 31 + key.charCodeAt(k)) >>> 0;
  return INVESTMENT_CHEERS[h % INVESTMENT_CHEERS.length];
}

// Cor da barra do limite do cartão: verde até metade, amarelo, laranja e vermelho quando está estourando
function limitUseColor(summary) {
  const used = Number(summary?.usedPercent) || 0;
  if (summary?.overLimit || used >= 90) return "#A1493C";
  if (used >= 75) return "#D07A35";
  if (used >= 50) return "#D9A93A";
  return "#5C7A56";
}

function InvestmentsPanel({ investments, setInvestments, settings, setSettings, finance = [], month, setMonth }) {
  const [editing, setEditing] = useState(null);
  const [catModal, setCatModal] = useState(false);
  const categories = settings.investmentCategories || DEFAULT_INVESTMENT_CATEGORIES;
  const setCategories = (list) => setSettings({ ...settings, investmentCategories: list });
  const [confirmDel, setConfirmDel] = useState(null);

  const save = (data) => { setInvestments(upsertById(investments, data)); };
  const remove = (id) => setInvestments(investments.filter((x) => x.id !== id));
  const catName = (id) => (categories.find((c) => c.id === id) || {}).name || "Sem categoria";

  const active = investments.filter((i) => i.status !== "resgatado");
  const total = active.reduce((s, i) => s + Number(i.amount || 0), 0);
  const redeemed = investments.filter((i) => i.status === "resgatado").reduce((s, i) => s + Number(i.amount || 0), 0);

  const byCat = categories.map((c, idx) => ({
    id: c.id, label: c.name, color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
    value: active.filter((i) => i.categoryId === c.id).reduce((s, i) => s + Number(i.amount || 0), 0),
  }));
  const noCat = active.filter((i) => !categories.some((c) => c.id === i.categoryId)).reduce((s, i) => s + Number(i.amount || 0), 0);
  if (noCat > 0) byCat.push({ id: "", label: "Sem categoria", value: noCat, color: "#B9B2A6" });
  const donutData = byCat.filter((c) => c.value > 0);

  const deleteCategory = (id) => {
    setInvestments(investments.map((i) => (i.categoryId === id ? { ...i, categoryId: "" } : i)));
    setCategories(categories.filter((c) => c.id !== id));
    setConfirmDel(null);
  };

  return (
    <div>
      <div className="cr-row" style={{ margin: "14px 0", justifyContent: "space-between", flexWrap: "wrap" }}>
        <div>
          <p className="cr-label" style={{ marginBottom: 2 }}>Total investido</p>
          <p className="cr-serif" style={{ fontSize: 30, margin: 0 }}>{fmtBRL(total)}</p>
          {redeemed > 0 && <p className="cr-sub" style={{ margin: "2px 0 0" }}>{fmtBRL(redeemed)} já resgatados</p>}
        </div>
        <div className="cr-row">
          <button className="cr-btn" onClick={() => setCatModal(true)}>Objetivos e categorias</button>
          <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo investimento</button>
        </div>
      </div>

      {month && <InvestmentGoalCard investments={investments} finance={finance} settings={settings} setSettings={setSettings} month={month} setMonth={setMonth} />}

      <div className="cr-grid cr-grid-2" style={{ marginBottom: 18 }}>
        <div className="cr-card">
          <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 15 }}>Para onde está indo o dinheiro</h3>
          {donutData.length === 0 ? <p className="cr-empty">Nenhum investimento cadastrado ainda.</p> : <DonutChart data={donutData} size={190} format={(n) => formatMoneyText(Math.round(n * 100) / 100)} />}
        </div>
        <div className="cr-card">
          <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 15 }}>Por objetivo</h3>
          {byCat.map((c) => (
            <div key={c.id || "none"} style={{ marginBottom: 10 }}>
              <div className="cr-row" style={{ justifyContent: "space-between" }}>
                <span style={{ fontSize: 13.5 }}><span style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: c.color, marginRight: 7 }} />{c.label}</span>
                <strong style={{ fontSize: 13.5 }}>{fmtBRL(c.value)}</strong>
              </div>
              <div className="cr-progress-track" style={{ marginTop: 4 }}>
                <div className="cr-progress-fill" style={{ width: `${total ? (c.value / total) * 100 : 0}%`, background: c.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {categories.concat(noCat > 0 || investments.some((i) => !categories.some((c) => c.id === i.categoryId)) ? [{ id: "", name: "Sem categoria" }] : []).map((c) => {
        const items = investments.filter((i) => (c.id ? i.categoryId === c.id : !categories.some((x) => x.id === i.categoryId)))
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        if (items.length === 0) return null;
        return (
          <div key={c.id || "none"} style={{ marginBottom: 14 }}>
            <SectionTitle title={c.name} count={`${items.length} ${items.length === 1 ? "investimento" : "investimentos"}`} />
            <div className="cr-card">
            {items.map((i) => (
              <div className="cr-list-row" key={i.id}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {String(i.name || "").trim()
                    ? <div style={{ textDecoration: i.status === "resgatado" ? "line-through" : "none" }}>{i.name}</div>
                    : <div className="cr-serif cr-invest-cheer">{i.status === "resgatado" ? "Resgatado: usou quando precisou, é pra isso que serve" : investmentCheer(i.id)}</div>}
                  <div className="cr-sub" style={{ margin: 0 }}>{[i.date ? fmtDateShort(i.date) : "", i.notes].filter(Boolean).join(" · ")}</div>
                </div>
                {i.status === "resgatado" && <span className="cr-chip">resgatado</span>}
                {i.institution && <span className="cr-chip cr-invest-bank">{i.institution}</span>}
                <strong>{fmtBRL(i.amount)}</strong>
                <button className="cr-btn ghost" onClick={() => setEditing(i)}><Pencil size={14} /></button>
                <button className="cr-btn ghost danger" onClick={() => remove(i.id)}><Trash2 size={14} /></button>
              </div>
            ))}
            </div>
          </div>
        );
      })}

      {editing && <InvestmentModal item={editing === "new" ? null : editing} categories={categories} onSave={save} onClose={() => setEditing(null)} />}
      {catModal && (
        <Modal size="small" title="Objetivos e categorias de investimento" onClose={() => setCatModal(false)}>
          <p className="cr-sub" style={{ marginTop: 0 }}>↑ ↓ mover · nome editável · lixeira excluir · salvo automaticamente.</p>
          {categories.map((c) => (
            <div className="cr-row" key={c.id} style={{ marginBottom: 6, flexWrap: "nowrap" }}>
              <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={categories.indexOf(c) === 0} onClick={() => setCategories(moveItem(categories, categories.indexOf(c), -1))}>↑</button>
              <button className="cr-btn ghost" style={{ padding: "4px 6px" }} disabled={categories.indexOf(c) === categories.length - 1} onClick={() => setCategories(moveItem(categories, categories.indexOf(c), 1))}>↓</button>
              <input className="cr-input" value={c.name} onChange={(e) => setCategories(categories.map((x) => x.id === c.id ? { ...x, name: e.target.value } : x))} />
              <button className="cr-btn ghost danger" onClick={() => setConfirmDel(c)}><Trash2 size={13} /></button>
            </div>
          ))}
          <button className="cr-btn primary" onClick={() => setCategories([...categories, { id: uid(), name: "Novo objetivo" }])}><Plus size={13} /> Adicionar novo objetivo</button>
          <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 12 }}>
            <button className="cr-btn primary" onClick={() => setCatModal(false)}>Concluir</button>
          </div>
        </Modal>
      )}
      {confirmDel && (
        <ConfirmModal title="Excluir objetivo" message={`Excluir "${confirmDel.name}"? Os investimentos dele continuam salvos, só ficam sem categoria.`}
          onConfirm={() => deleteCategory(confirmDel.id)} onCancel={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function InvestmentModal({ item, categories, onSave, onClose }) {
  const [form, setForm] = useState(item || { name: "", amount: "", categoryId: categories[0]?.id || "", date: todayStr(), institution: "", status: "ativo", notes: "" });
  // Nome é opcional: basta o valor para salvar.
  const autoStatus = useAutoSave(form, onSave, (f) => ({ ...f, name: String(f.name || "").trim(), amount: Number(f.amount) || 0 }), undefined,
    (f) => !!f.id || Number(f.amount) > 0 || !!String(f.name || "").trim());
  return (
    <Modal title={item ? "Editar investimento" : "Novo investimento"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome (opcional)</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ex: Tesouro Selic, CDB…" /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Valor (R$)</label>
          <MoneyInput className="cr-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Data</label>
          <input type="date" className="cr-input" value={form.date || ""} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Objetivo / categoria</label>
        <select className="cr-select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
          <option value="">Sem categoria</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Instituição ou local</label>
          <input className="cr-input" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} placeholder="ex: Nubank, corretora…" /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Status</label>
          <select className="cr-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="ativo">ativo</option><option value="resgatado">resgatado</option>
          </select></div>
      </div>
      <div className="cr-field"><label className="cr-label">Observação</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

// Ficha de lançamento: os mesmos campos no novo lançamento, na edição e no financeiro do procedimento.
// mode: "new" | "edit" | "procedure"; allowStructure: pode mudar parcelamento (não vale para "só esta parcela").
function FinanceEntryFields({ form, setForm, mode = "new", allowStructure = true, hideInstallments = false, accounts, cards, paymentMethods, categories, finance, excludeIds = [] }) {
  const ctx = useContext(ListsContext);
  const isEdit = mode === "edit";
  const isProcedure = mode === "procedure";
  const isCredit = form.paymentMethod === "Crédito";
  const selectedCard = cards.find((card) => card.id === form.cardId);
  const limitSummary = selectedCard
    ? cardLimitSummary(selectedCard, (finance || []).filter((entry) => !excludeIds.includes(entry.id)))
    : null;
  const invoiceMonthForForm = form.invoiceMonthExplicit
    ? form.invoiceMonth
    : selectedCard && defaultInvoicePaymentDate(selectedCard, form.date).slice(0, 7);
  // Data de pagamento da fatura: define em qual fatura (mês de pagamento) a compra entra.
  const invoicePaymentDateForForm = form.invoiceMonthExplicit
    ? (form.invoiceDueDate?.slice(0, 7) === form.invoiceMonth ? form.invoiceDueDate : cardInvoiceDueDate(selectedCard, form.invoiceMonth))
    : selectedCard ? defaultInvoicePaymentDate(selectedCard, form.date) : "";
  const isCreditPurchase = form.type === "saida" && isCredit;
  // Pré-visualização das parcelas (com parcelas já pagas nos meses anteriores)
  const installmentCount = Number(form.installmentsCount) || 1;
  const paidInstallments = Number(form.paidCount) || 0;
  const purchaseTotal = form.amountMode === "parcela" ? (Number(form.amount) || 0) * installmentCount : Number(form.amount) || 0;
  const planFirstMonth = form.firstInvoiceMonth
    || (paidInstallments > 0 ? shiftMonthStr(todayStr().slice(0, 7), -paidInstallments) : invoiceMonthForForm || "");
  const installmentPlan = allowStructure && isCredit && installmentCount > 1 && purchaseTotal > 0 && form.date
    ? planInstallments({ total: purchaseTotal, count: installmentCount, paidCount: paidInstallments, purchaseDate: form.date, firstInvoiceMonth: planFirstMonth })
      .map((p) => ({ ...p, status: p.paid || (paidInstallments === 0 && p.index === 1 && form.status === "pago" && p.date <= todayStr()) ? "paga" : "a pagar" }))
    : [];
  return (
    <>
      {!isProcedure && (
        <>
      <div className="cr-field"><label className="cr-label">Tipo</label>
        <select className="cr-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="entrada">entrada</option><option value="saida">saída</option>
        </select></div>
      <div className="cr-field"><label className="cr-label">Categoria</label>
        <div className="cr-row" style={{ flexWrap: "nowrap", gap: 6 }}>
          <input className="cr-input" list="finance-categories" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="ex: Alimentação, Salário…" />
          <button type="button" className="cr-btn ghost" style={{ padding: "6px 8px" }} title="Gerenciar categorias" onClick={() => ctx.openManager("financeCategories")}><SettingsIcon size={14} /></button>
        </div>
        <datalist id="finance-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      {form.type === "saida" && (
        <div className="cr-field">
          <label className="cr-label">Classificação da despesa</label>
          <select className="cr-select" value={form.expenseClass || "variable"}
            onChange={(e) => setForm({ ...form, expenseClass: e.target.value })}>
            {Object.entries(EXPENSE_CLASS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      )}
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}>
          <label className="cr-label">{allowStructure && isCredit && Number(form.installmentsCount) > 1
            ? (form.amountMode === "parcela" ? "Valor de cada parcela (R$)" : "Valor total da compra (R$)")
            : form.type === "saida" && form.status === "pago" ? "Valor real pago (R$)" : "Valor do lançamento / previsto (R$)"}</label>
          <MoneyInput className="cr-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </div>
        <div className="cr-field" style={{ flex: 1 }}>
          <label className="cr-label">{isCreditPurchase ? "Data da compra" : form.type === "saida" && form.status !== "pago" ? "Vencimento previsto" : "Data do lançamento / pagamento"}</label>
          <input type="date" className="cr-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
      </div>
      {form.type === "saida" && (
        <div className="cr-field">
          <label className="cr-label">Valor previsto original (R$), se diferente</label>
          <MoneyInput className="cr-input" value={form.plannedAmount ?? ""}
            onChange={(e) => setForm({ ...form, plannedAmount: e.target.value })} placeholder="Opcional" />
        </div>
      )}
      <div className="cr-field"><label className="cr-label">Descrição</label>
        <input className="cr-input" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} /></div>

        </>
      )}
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Forma de pagamento</label>
          <div className="cr-row" style={{ flexWrap: "nowrap", gap: 6 }}>
            <select className="cr-select" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value, cardId: e.target.value === "Crédito" ? form.cardId : "" })}>
              {paymentMethods.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <button type="button" className="cr-btn ghost" style={{ padding: "6px 8px" }} title="Gerenciar formas de pagamento" onClick={() => ctx.openManager("paymentMethods")}><SettingsIcon size={14} /></button>
          </div></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Status</label>
          <ManagedSelect listKey="financeStatus" value={form.status} onChange={(v) => setForm({
            ...form,
            status: v,
            plannedAmount: form.type === "saida" && v === "pago" && !form.plannedAmount ? form.amount : form.plannedAmount,
          })} /></div>
      </div>

      {isCredit && (
        <div className="cr-field"><label className="cr-label">Cartão</label>
          <select required className="cr-select" value={form.cardId} onChange={(e) => setForm({ ...form, cardId: e.target.value })}>
            <option value="">Selecione…</option>
            {cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
      )}
      {isCreditPurchase && form.cardId && !(allowStructure && Number(form.installmentsCount) > 1) && (
        <div className="cr-field">
          <label className="cr-label">Data de pagamento da fatura</label>
          <input type="date" className="cr-input" value={invoicePaymentDateForForm || ""}
            onChange={(e) => setForm(e.target.value
              ? { ...form, invoiceDueDate: e.target.value, invoiceMonth: e.target.value.slice(0, 7), invoiceMonthExplicit: true }
              : { ...form, invoiceDueDate: "", invoiceMonth: "", invoiceMonthExplicit: false })} />
          {invoiceMonthForForm && (
            <p className="cr-sub" style={{ margin: "4px 0 0" }}>
              Esta compra entra na fatura de <strong>{monthLabel(invoiceMonthForForm)}</strong>
              {form.invoiceMonthExplicit ? " (data informada por você)." : " (calculada pelo fechamento do cartão)."}
              {form.invoiceMonthExplicit && (
                <button type="button" className="cr-btn ghost" style={{ padding: "0 4px", minHeight: 0, display: "inline" }}
                  onClick={() => setForm({ ...form, invoiceDueDate: "", invoiceMonth: "", invoiceMonthExplicit: false })}>usar cálculo automático</button>
              )}
            </p>
          )}
        </div>
      )}
      {form.type === "saida" && isCredit && selectedCard && limitSummary.limit > 0
        && Number(form.amount) > limitSummary.available
        && <p className="cr-sub" role="alert" style={{ color: "#A1493C" }}>
          Esta compra de {fmtBRL(Number(form.amount))} ultrapassa o limite disponível de {fmtBRL(limitSummary.available)}. O lançamento ainda poderá ser salvo.
        </p>}
      {isCredit && cards.length === 0 && <p className="cr-sub" role="alert" style={{ color: "#A1493C" }}>Cadastre um cartão em Contas & Cartões para vincular esta compra à fatura.</p>}
      {!isCredit && accounts.length > 0 && (
        <div className="cr-field"><label className="cr-label">Conta</label>
          <select className="cr-select" value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })}>
            <option value="">Selecione…</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></div>
      )}

      {isCredit && !allowStructure && !hideInstallments && (
        <p className="cr-sub">Esta é a parcela {form.installmentGroup?.index}/{form.installmentGroup?.total}. Para mudar o parcelamento (número de parcelas, parcela atual ou fatura), edite "todas as parcelas".</p>
      )}
      {isCredit && allowStructure && (
        <div className="cr-field"><label className="cr-label">Parcelamento</label>
          <select className="cr-select" value={form.installmentsCount} onChange={(e) => setForm({ ...form, installmentsCount: Number(e.target.value), paidCount: 0, firstInvoiceMonth: "" })}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 24].map((n) => <option key={n} value={n}>{n === 1 ? "à vista / 1x" : `${n}x`}</option>)}
          </select>
          {form.installmentsCount > 1 && (
            <>
              <div className="cr-row" style={{ marginTop: 8, flexWrap: "wrap" }}>
                {mode === "new" && (
                <div className="cr-field" style={{ flex: "1 1 180px", margin: 0 }}>
                  <label className="cr-label">O valor informado acima é</label>
                  <select className="cr-select" value={form.amountMode || "total"} onChange={(e) => setForm({ ...form, amountMode: e.target.value })}>
                    <option value="total">o valor total da compra</option>
                    <option value="parcela">o valor de cada parcela</option>
                  </select>
                </div>
                )}
                <div className="cr-field" style={{ flex: "1 1 180px", margin: 0 }}>
                  <label className="cr-label">Já paguei até a parcela</label>
                  <select className="cr-select" value={Number(form.paidCount) || 0} onChange={(e) => setForm({ ...form, paidCount: Number(e.target.value), firstInvoiceMonth: "" })}>
                    <option value={0}>Nenhuma (compra nova)</option>
                    {Array.from({ length: form.installmentsCount - 1 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} de {form.installmentsCount}</option>)}
                  </select>
                </div>
              </div>
              {installmentPlan.length > 0 && (
                <div className="cr-installment-preview">
                  <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>
                      Pré-visualização · {form.installmentsCount}x de {fmtBRL(installmentPlan[0].amount)}{Number(form.paidCount) > 0 ? ` · parcela atual: ${Number(form.paidCount) + 1} de ${form.installmentsCount}` : ""}
                    </strong>
                    <label className="cr-row" style={{ gap: 6, fontSize: 12.5 }}>
                      Fatura da 1ª parcela
                      <input type="month" className="cr-input" style={{ width: 150, padding: "4px 8px" }} value={planFirstMonth}
                        onChange={(e) => setForm({ ...form, firstInvoiceMonth: e.target.value })} />
                    </label>
                  </div>
                  {form.firstInvoiceMonth && (
                    <button type="button" className="cr-btn ghost" style={{ padding: "0 4px", minHeight: 0 }} onClick={() => setForm({ ...form, firstInvoiceMonth: "" })}>usar o mês calculado</button>
                  )}
                  <ul>
                    {installmentPlan.map((p) => (
                      <li key={p.index} className={p.index === Number(form.paidCount || 0) + 1 ? "is-current" : ""}>
                        <span className="cr-chip">{p.index}/{p.total}</span>
                        <span style={{ flex: 1 }}>{p.invoiceMonth ? `fatura de ${monthLabel(p.invoiceMonth)}` : fmtDateShort(p.date)}</span>
                        <strong>{fmtBRL(p.amount)}</strong>
                        <span className="cr-chip" style={p.status === "paga" ? { background: "#E3EBDF", color: "#4F6B49" } : undefined}>{p.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {mode === "new" && (
        <div className="cr-field">
          <label className="cr-row" style={{ cursor: "pointer" }}>
            <div className={`cr-checkbox ${form.recurringEnabled ? "checked" : ""}`} onClick={() => setForm({ ...form, recurringEnabled: !form.recurringEnabled })}>
              {form.recurringEnabled && <Check size={13} />}
            </div>
            <span className="cr-label" style={{ margin: 0 }}>Lançamento recorrente (repete todo mês)</span>
          </label>
          {form.recurringEnabled && (
            <div className="cr-field" style={{ marginTop: 8 }}>
              <label className="cr-label">Gerar quantos meses à frente</label>
              <input type="number" className="cr-input" value={form.recurringMonths} onChange={(e) => setForm({ ...form, recurringMonths: e.target.value })} />
            </div>
          )}
        </div>
      )}

      {!isProcedure && <div className="cr-field"><label className="cr-label">Link (nota fiscal, comprovante, produto…)</label>
        <input className="cr-input" value={form.link || ""} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>}

    </>
  );
}

function FinanceModal({ item, initialCardId = "", initialInvoiceMonth = "", onSave, onGenerate, onRegenerate, onDiscard, onClose, accounts, cards, paymentMethods, categories, finance }) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  // Na edição, a ficha já vem com o parcelamento atual (número de parcelas, já pagas e fatura da 1ª).
  const [form, setForm] = useState(() => {
    if (!item) {
      return {
        type: "saida", category: categories[0] || "", expenseClass: "variable", amount: "", plannedAmount: "", date: todayStr(), desc: "",
        paymentMethod: initialCardId ? "Crédito" : "Pix", status: "pago", accountId: "", cardId: initialCardId, link: "",
        invoiceMonth: initialInvoiceMonth,
        invoiceMonthExplicit: !!initialInvoiceMonth,
        installmentsCount: 1, recurringEnabled: false, recurringMonths: 12,
      };
    }
    const group = item.installmentGroup && item.installmentGroup.kind !== "sessions" ? item.installmentGroup : null;
    const groupList = group ? (finance || []).filter((entry) => entry.installmentGroup?.id === group.id)
      .sort((a, b) => Number(a.installmentGroup.index) - Number(b.installmentGroup.index)) : [];
    const firstMonth = group ? (groupList[0]?.invoiceMonth || "") : (item.invoiceMonthExplicit ? item.invoiceMonth || "" : "");
    const original = { count: group ? Number(group.total) || 1 : 1, paid: group ? Number(group.paidCount) || 0 : 0, firstMonth };
    const allScope = item._editScope === "all" && group;
    return {
      ...item,
      invoiceMonthExplicit: item.invoiceMonthExplicit === true,
      // editando todas as parcelas, o valor é o total da compra (dividido entre as parcelas ao salvar)
      amount: allScope ? Number(group.totalAmount) || groupList.reduce((t, e) => t + Number(e.amount || 0), 0) : item.amount,
      amountMode: "total",
      installmentsCount: original.count,
      paidCount: original.paid,
      firstInvoiceMonth: group ? firstMonth : "",
      _original: original,
    };
  });
  const isEdit = !!item;
  const isCredit = form.paymentMethod === "Crédito";
  // editar "só esta parcela" não muda o parcelamento
  const allowStructure = !isEdit || !item.installmentGroup || item._editScope === "all";
  const structural = (f) => isEdit && allowStructure && f.type === "saida" && f.paymentMethod === "Crédito" && !!f.cardId && (
    (Number(f.installmentsCount) || 1) !== f._original.count
    || (Number(f.installmentsCount) > 1 && ((Number(f.paidCount) || 0) !== f._original.paid || (f.firstInvoiceMonth || "") !== (f._original.firstMonth || "")))
  );
  // parcelado no cartão que deixou de ser crédito: também refaz (volta a ser um lançamento só)
  const leftCredit = (f) => isEdit && allowStructure && f._original.count > 1 && !(f.paymentMethod === "Crédito" && f.cardId);
  const needsRegeneration = structural(form) || leftCredit(form);
  const draftId = useRef(uid());
  const needsGeneration = !isEdit && ((isCredit && Number(form.installmentsCount) > 1) || !!form.recurringEnabled);
  const autoStatus = useAutoSave(form, onSave, (f) => {
    const gen = !isEdit && ((f.paymentMethod === "Crédito" && Number(f.installmentsCount) > 1) || !!f.recurringEnabled);
    if (gen || structural(f) || leftCredit(f)) return null;
    const { _original, ...rest } = f;
    return { ...rest, amount: Number(f.amount) || 0 };
  }, draftId.current, (f) => Number(f.amount) > 0 && !!f.date
    && (f.type !== "saida" || f.paymentMethod !== "Crédito" || !!f.cardId));
  const saveTransaction = async () => {
    if (!(Number(form.amount) > 0) || !form.date || (form.type === "saida" && isCredit && !form.cardId) || saving) return;
    setSaving(true);
    setSaveError("");
    try {
      const { _original, ...rest } = form;
      const saved = await onSave({ ...rest, id: item?.id || draftId.current, amount: Number(form.amount) });
      if (saved === false) {
        setSaveError("Não foi possível confirmar o salvamento. Verifique a conexão e tente novamente.");
        return;
      }
      onClose();
    } catch (error) {
      console.error("Não foi possível salvar o lançamento financeiro.", error);
      setSaveError(error instanceof Error ? error.message : "Não foi possível salvar o lançamento. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => { if (needsGeneration && onDiscard) onDiscard(draftId.current); }, [needsGeneration]);
  const installmentCount = Number(form.installmentsCount) || 1;
  const purchaseTotal = form.amountMode === "parcela" ? (Number(form.amount) || 0) * installmentCount : Number(form.amount) || 0;
  const excludeIds = item ? (item.installmentGroup ? (finance || []).filter((e) => e.installmentGroup?.id === item.installmentGroup.id).map((e) => e.id) : [item.id]) : [];

  return (
    <Modal title={item?._effecting ? "Efetivar previsto" : item ? (item._editScope === "all" ? "Editar todas as parcelas" : item.installmentGroup ? `Editar parcela ${item.installmentGroup.index}/${item.installmentGroup.total}` : "Editar lançamento") : "Novo lançamento"} onClose={onClose}>
      {item?._effecting && (
        <p className="cr-sub" style={{ marginTop: 0 }}>Confira o valor final, a data e a forma de pagamento e toque em "Salvar lançamento". Ele deixa de ser previsto e passa a contar no grupo certo (gasto, agendado ou crédito).</p>
      )}
      {item?._editScope === "all" && (
        <p className="cr-sub" style={{ marginTop: 0 }}>O valor é o total da compra, dividido entre as parcelas. Categoria, classificação, descrição e forma de pagamento valem para todas; a data e o status continuam de cada parcela. Mudar o número de parcelas, a parcela atual ou a fatura refaz as parcelas.</p>
      )}
      <FinanceEntryFields form={form} setForm={setForm} mode={isEdit ? "edit" : "new"} allowStructure={allowStructure}
        accounts={accounts} cards={cards} paymentMethods={paymentMethods} categories={categories} finance={finance} excludeIds={excludeIds} />

      {isEdit && needsRegeneration ? (
        <div style={{ marginTop: 14 }}>
          <p className="cr-sub" style={{ marginTop: 0 }}>
            {leftCredit(form) ? "As parcelas viram um lançamento só, com o valor total." : `As parcelas serão refeitas: ${installmentCount === 1 ? "um lançamento à vista" : `${installmentCount} parcelas`}, nas faturas da pré-visualização.`}
          </p>
          <button className="cr-btn primary" style={{ width: "100%", justifyContent: "center" }}
            disabled={!(Number(form.amount) > 0) || !form.date || (isCredit && !form.cardId)}
            onClick={() => { const { _original, ...rest } = form; onRegenerate({ ...rest, amount: purchaseTotal }, item); }}>
            Salvar e refazer as parcelas
          </button>
        </div>
      ) : needsGeneration ? (
        <div style={{ marginTop: 14 }}>
          <p className="cr-sub" style={{ marginTop: 0 }}>
            {form.recurringEnabled ? "Este lançamento vai se repetir por vários meses." : `Esta compra será dividida em ${form.installmentsCount} parcelas.`} Confirme para criar todos os lançamentos de uma vez.
          </p>
          <button className="cr-btn primary" style={{ width: "100%", justifyContent: "center" }}
            disabled={!(Number(form.amount) > 0) || !form.date || (isCredit && !form.cardId)}
            onClick={() => onGenerate({ ...form, id: draftId.current, amount: form.recurringEnabled ? Number(form.amount) || 0 : purchaseTotal })}>
            {form.recurringEnabled ? "Criar lançamentos recorrentes" : "Criar parcelas"}
          </button>
        </div>
      ) : (
        <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 14, alignItems: "center" }}>
          <span className="cr-sub" style={{ margin: 0, fontSize: 12 }}>
            {saveError || (saving ? "Salvando lançamento…" : autoStatus === "salvando" ? "Salvando…" : autoStatus === "salvo" ? "✓ Salvo automaticamente" : form.type === "saida" && isCredit && !form.cardId ? "Selecione um cartão para gerar a fatura." : "Informe um valor maior que zero para salvar.")}
          </span>
          <button type="button" className="cr-btn primary" onClick={saveTransaction}
            disabled={saving || !(Number(form.amount) > 0) || !form.date || (form.type === "saida" && isCredit && !form.cardId)}>Salvar lançamento</button>
        </div>
      )}
    </Modal>
  );
}

function MiniBarChartFinance({ data, height = 280 }) {
  const [hover, setHover] = useState(null); // { i, series, value }
  const max = Math.max(1, ...data.flatMap((d) => [d.entrada, d.saida]));
  return (
    <div>
      <div className="cr-row" style={{ gap: 18, marginBottom: 10 }}>
        <span className="cr-row" style={{ gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: "#97A587", display: "inline-block" }} />
          <span className="cr-sub" style={{ margin: 0 }}>Entradas</span>
        </span>
        <span className="cr-row" style={{ gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: "#D9A79A", display: "inline-block" }} />
          <span className="cr-sub" style={{ margin: 0 }}>Saídas</span>
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", height, gap: 10, padding: "8px 4px 0", position: "relative" }}>
        {data.map((d, i) => (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
            <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: "85%", width: "100%", justifyContent: "center" }}>
              {[["entrada", d.entrada, "#97A587"], ["saida", d.saida, "#D9A79A"]].map(([key, val, color]) => (
                <div key={key} style={{ position: "relative", width: 26, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}
                  onMouseEnter={() => setHover({ i, key, val })} onMouseLeave={() => setHover(null)}
                  onClick={() => setHover(hover && hover.i === i && hover.key === key ? null : { i, key, val })}>
                  {hover && hover.i === i && hover.key === key && (
                    <div className="cr-serif" style={{
                      position: "absolute", bottom: `${Math.max(4, (val / max) * 100)}%`, marginBottom: 6,
                      background: "var(--ink)", color: "#fff", fontSize: 11, padding: "3px 8px", borderRadius: 6, whiteSpace: "nowrap", zIndex: 2,
                    }}>{fmtBRL(val)}</div>
                  )}
                  <div style={{ width: "100%", height: `${Math.max(2, (val / max) * 100)}%`, background: color, borderRadius: "5px 5px 0 0", cursor: "pointer" }} />
                </div>
              ))}
            </div>
            <span className="cr-sub" style={{ margin: "6px 0 0", fontSize: 11.5 }}>{d.month}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Cabeçalho de quadro recolhível (seta + título + contagem); começa recolhido.
function FoldHeader({ open, onToggle, title, count, right }) {
  return (
    <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        style={{ border: 0, background: "none", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, color: "inherit", font: "inherit" }}>
        <ChevronRight size={16} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform .15s" }} />
        <span className="cr-serif" style={{ fontSize: 16, fontWeight: 600 }}>{title}</span>
        <span className="cr-sub" style={{ margin: 0 }}>({count})</span>
      </button>
      {right}
    </div>
  );
}

function AccountsCardsPanel({ accounts, setAccounts, cards, setCards, settings, setSettings, finance, invoiceMonth }) {
  const [editingAccount, setEditingAccount] = useState(null);
  const [editingCard, setEditingCard] = useState(null);
  const [newMethod, setNewMethod] = useState("");
  const methods = settings.paymentMethods || DEFAULT_SETTINGS.paymentMethods;

  const saveAccount = (data) => { setAccounts(upsertById(accounts, data)); };
  const saveCard = (data) => { setCards(upsertById(cards, data)); };

  const addMethod = () => {
    if (!newMethod.trim()) return;
    setSettings({ ...settings, paymentMethods: [...methods, newMethod.trim()] });
    setNewMethod("");
  };
  const removeMethod = (m) => setSettings({ ...settings, paymentMethods: methods.filter((x) => x !== m) });
  const [accountsOpen, toggleAccounts] = useSavedOpen("finance-accounts");
  const [methodsOpen, toggleMethods] = useSavedOpen("finance-payment-methods");

  return (
    <div style={{ marginTop: 14 }}>
      <div className="cr-card" style={{ marginBottom: 16 }}>
        <div className="cr-row" style={{ justifyContent: "space-between" }}>
          <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>Cartões</h3>
          <button className="cr-btn" onClick={() => setEditingCard("new")}><Plus size={13} /> Novo cartão</button>
        </div>
        {cards.length === 0 && <p className="cr-empty">Nenhum cartão cadastrado.</p>}
        {cards.map((c) => (
          (() => {
            const limitSummary = cardLimitSummary(c, finance);
            const limitProgress = Math.min(100, Math.max(0, limitSummary.usedPercent));
            return (
              <div className="cr-account-row" key={c.id}>
                <div className="cr-account-row-head">
                  <span className="cr-list-title">{c.name}{c.bank ? <span className="cr-sub" style={{ margin: "0 0 0 6px", fontWeight: 400 }}>{c.bank}</span> : null}</span>
                  <div className="cr-account-row-actions">
                    <button className="cr-btn ghost" aria-label={`Editar ${c.name}`} onClick={() => setEditingCard(c)}><Pencil size={13} /></button>
                    <button className="cr-btn ghost danger" aria-label={`Excluir ${c.name}`} onClick={() => setCards(cards.filter((x) => x.id !== c.id))}><Trash2 size={13} /></button>
                  </div>
                </div>
                <div className="cr-account-row-meta">
                  <span className="cr-chip">limite geral {limitSummary.limit > 0 ? fmtBRL(limitSummary.limit) : "não informado"}</span>
                  <span className="cr-chip">disponível {limitSummary.limit > 0 ? fmtBRL(limitSummary.available) : "—"}</span>
                  <span className="cr-chip">fatura informada {fmtBRL(c.invoiceAmounts?.[invoiceMonth] || 0)}</span>
                  <span className="cr-chip">fecha dia {c.closingDay}</span>
                  <span className="cr-chip">vence dia {c.dueDay}</span>
                </div>
                {limitSummary.limit > 0 && (
                  <div className="cr-progress-track" style={{ width: "100%", maxWidth: 320 }} role="progressbar"
                    aria-label={`Uso do limite de ${c.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={limitProgress}>
                    <div className="cr-progress-fill" style={{
                      width: `${limitProgress}%`,
                      background: limitUseColor(limitSummary),
                    }} />
                  </div>
                )}
              </div>
            );
          })()
        ))}
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <FoldHeader open={accountsOpen} onToggle={toggleAccounts} title="Contas" count={accounts.length}
          right={accountsOpen && <button className="cr-btn" onClick={() => setEditingAccount("new")}><Plus size={13} /> Nova conta</button>} />
        {accountsOpen && (<>
        {accounts.length === 0 && <p className="cr-empty">Nenhuma conta cadastrada.</p>}
        {accounts.map((a) => (
          (() => {
            const posted = finance.filter((entry) => entry.accountId === a.id && entry.status !== "cancelado"
              && (!entry.status || entry.status === "pago"));
            const balance = posted.reduce((total, entry) => total + (entry.type === "entrada" ? 1 : -1) * Number(entry.amount || 0), 0);
            return (
              <div className="cr-account-row" key={a.id}>
                <div className="cr-account-row-head">
                  <span className="cr-list-title">{a.name}</span>
                  <div className="cr-account-row-actions">
                    <button className="cr-btn ghost" aria-label={`Editar ${a.name}`} onClick={() => setEditingAccount(a)}><Pencil size={13} /></button>
                    <button className="cr-btn ghost danger" aria-label={`Excluir ${a.name}`} onClick={() => setAccounts(accounts.filter((x) => x.id !== a.id))}><Trash2 size={13} /></button>
                  </div>
                </div>
                <div className="cr-account-row-meta">
                  <span className="cr-chip">{a.type}</span>
                  <span className="cr-chip">Saldo registrado: {fmtBRL(balance)}</span>
                </div>
              </div>
            );
          })()
        ))}
        </>)}
      </div>
      <div className="cr-card" style={{ marginBottom: 16 }}>
        <FoldHeader open={methodsOpen} onToggle={toggleMethods} title="Formas de pagamento" count={methods.length} />
        {methodsOpen && (<div style={{ marginTop: 10 }}>
        <div className="cr-row" style={{ flexWrap: "wrap", marginBottom: 10 }}>
          {methods.map((m) => (
            <span key={m} className="cr-chip">{m}
              <button className="cr-btn ghost" style={{ padding: 2 }} onClick={() => removeMethod(m)}><Trash2 size={11} /></button>
            </span>
          ))}
        </div>
        <div className="cr-row">
          <input className="cr-input" style={{ maxWidth: 200 }} placeholder="Nova forma de pagamento" value={newMethod} onChange={(e) => setNewMethod(e.target.value)} />
          <button className="cr-btn" onClick={addMethod}><Plus size={13} /></button>
        </div>
        </div>)}
      </div>

      {editingAccount && <AccountModal item={editingAccount === "new" ? null : editingAccount} onSave={saveAccount} onClose={() => setEditingAccount(null)} />}
      {editingCard && <CardModal item={editingCard === "new" ? null : editingCard} invoiceMonth={invoiceMonth} onSave={saveCard} onClose={() => setEditingCard(null)} />}
    </div>
  );
}

function AccountModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { id: uid(), name: "", type: "conta bancária" });
  const autoStatus = useAutoSave(form, onSave, undefined, undefined, (value) => !!value.name?.trim());
  const saveNow = () => {
    if (!form.name.trim()) return;
    onSave(form);
    onClose();
  };
  return (
    <Modal title={item ? "Editar conta" : "Nova conta"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Tipo</label>
        <ManagedSelect listKey="accountType" value={form.type} onChange={(v) => setForm({ ...form, type: v })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
      <button type="button" className="cr-btn primary" disabled={!form.name.trim()} onClick={saveNow}>Salvar conta</button>
    </Modal>
  );
}

function CardModal({ item, invoiceMonth = todayStr().slice(0, 7), onSave, onClose }) {
  const [form, setForm] = useState(() => ({
    ...(item || { id: uid(), name: "", limit: "", closingDay: "", dueDay: "", bank: "" }),
    invoiceMonth,
    invoiceAmount: String(item?.invoiceAmounts?.[invoiceMonth] ?? 0),
  }));
  const validDay = (value) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 31;
  const validMonth = (value) => /^\d{4}-\d{2}$/.test(value || "");
  const serializeCard = (value) => {
    const { invoiceMonth: month, invoiceAmount, ...card } = value;
    const invoiceAmounts = Object.fromEntries(Object.entries(card.invoiceAmounts || {}).map(([key, amount]) => {
      const numericAmount = Number(amount);
      return [key, Number.isFinite(numericAmount) ? Math.max(0, numericAmount) : 0];
    }));
    return {
      ...card,
      limit: Number(card.limit) || 0,
      invoiceAmounts: {
        ...invoiceAmounts,
        [month]: Math.max(0, Number(invoiceAmount) || 0),
      },
    };
  };
  const ready = (value) => !!value.name?.trim() && validDay(value.closingDay) && validDay(value.dueDay)
    && validMonth(value.invoiceMonth) && Number.isFinite(Number(value.invoiceAmount)) && Number(value.invoiceAmount) >= 0;
  const autoStatus = useAutoSave(form, onSave, serializeCard, undefined, ready);
  const saveNow = () => {
    if (!ready(form)) return;
    onSave(serializeCard(form));
    onClose();
  };
  return (
    <Modal title={item ? "Editar cartão" : "Novo cartão"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome do cartão</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Banco / instituição</label>
        <input className="cr-input" value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Limite (R$)</label>
          <MoneyInput className="cr-input" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Dia de fechamento</label>
          <input type="number" min="1" max="31" className="cr-input" value={form.closingDay} onChange={(e) => setForm({ ...form, closingDay: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Dia de vencimento</label>
          <input type="number" min="1" max="31" className="cr-input" value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} /></div>
      </div>
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        <div className="cr-field" style={{ flex: 1, minWidth: 150 }}><label className="cr-label">Mês da fatura</label>
          <input type="month" className="cr-input" value={form.invoiceMonth} onChange={(e) => setForm({
            ...form,
            invoiceMonth: e.target.value,
            invoiceAmount: String(form.invoiceAmounts?.[e.target.value] ?? 0),
          })} /></div>
        <div className="cr-field" style={{ flex: 1, minWidth: 150 }}><label className="cr-label">Saldo já existente na fatura (R$)</label>
          <MoneyInput className="cr-input" value={form.invoiceAmount} onChange={(e) => setForm({
            ...form,
            invoiceAmount: e.target.value,
            invoiceAmounts: { ...(form.invoiceAmounts || {}), [form.invoiceMonth]: e.target.value },
          })} /></div>
      </div>
      <p className="cr-sub">Informe o saldo que já existe neste mês. As compras registradas no app serão somadas a esse valor.</p>
      {(!validDay(form.closingDay) || !validDay(form.dueDay)) && <p className="cr-sub" role="alert" style={{ color: "#A1493C" }}>Informe os dias de fechamento e vencimento (1 a 31) para habilitar a fatura.</p>}
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
      <button type="button" className="cr-btn primary" disabled={!ready(form)} onClick={saveNow}>Salvar cartão</button>
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* NOTES                                                                   */
/* ---------------------------------------------------------------------- */

function NotesView({ notes, setNotes, areas }) {
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const save = (data) => { setNotes(upsertById(notes, data, { createdAt: todayStr() })); };
  const remove = (id) => setNotes(notes.filter((x) => x.id !== id));
  const filtered = notes.filter((n) => !query || n.title.toLowerCase().includes(query.toLowerCase()) || n.content.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Notas</h1><p className="cr-sub">Seu segundo cérebro pessoal.</p></div>
        <div className="cr-row cr-add-row">
          <CardFieldsTabButton tab="notes" />
          <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Nova nota</button>
        </div>
      </div>
      <input className="cr-input" style={{ maxWidth: 260, margin: "14px 0" }} placeholder="Buscar notas…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="cr-grid cr-grid-3">
        {filtered.length === 0 && <p className="cr-empty">Nenhuma nota encontrada.</p>}
        {filtered.map((n) => (
          <div className={`cr-card ${personalizedCardClass(n)}`} key={n.id} style={personalizedCardStyle(n)}>
            {cardFieldShown("notes", "image") && n.image && <CardImage item={n} src={n.image} alt="" style={{ borderRadius: 10, marginBottom: 8 }} />}
            <div className="cr-row cr-card-heading">
              <h3 style={{ margin: 0, fontSize: 15 }} className="cr-serif">{n.title}</h3>
              <div className="cr-card-heading-actions">
                <button className="cr-btn ghost" aria-label="Editar nota" title="Editar" onClick={() => setEditing(n)}><Pencil size={13} /></button>
                <button className="cr-btn ghost danger" aria-label="Excluir nota" title="Excluir" onClick={() => remove(n.id)}><Trash2 size={13} /></button>
              </div>
            </div>
            {cardFieldShown("notes", "content") && <p style={{ fontSize: 13, color: "var(--ink-soft)", margin: "8px 0" }}>{n.content}</p>}
            {cardFieldShown("notes", "note") && <CardExtraText item={n} />}
            <div className="cr-row" style={{ justifyContent: "space-between" }}>
              <div className="cr-row">{cardFieldShown("notes", "area") && <AreaBadge area={n.area} areas={areas} />}{cardFieldShown("notes", "topic") && <CardTopicChip item={n} />}</div>
              {cardFieldShown("notes", "link") && n.link && <button className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={() => openExternalLink(n.link)}><Link2 size={12} /> Abrir link</button>}
            </div>
          </div>
        ))}
      </div>
      {editing && <NoteModal note={editing === "new" ? null : editing} areas={areas} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}

function NoteModal({ note, areas, onSave, onClose }) {
  const [form, setForm] = useState(note || { title: "", content: "", area: areas[0]?.id, link: "", image: "" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={note ? "Editar nota" : "Nova nota"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Título</label>
        <input className="cr-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Conteúdo</label>
        <textarea className="cr-textarea" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Área</label>
        <AreaSelect value={form.area} onChange={(v) => setForm({ ...form, area: v })} areas={areas} /></div>
      <ImagePickerField label="Imagem do card (opcional)" value={form.image || ""} onChange={(image) => setForm({ ...form, image })} />
      <div className="cr-field"><label className="cr-label">Link de referência (opcional)</label>
        <input className="cr-input" value={form.link || ""} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* MY APPS                                                                 */
/* ---------------------------------------------------------------------- */

function iconForApp(name) {
  const n = (name || "").toLowerCase();
  if (n.includes("calendar") || n.includes("agenda")) return CalendarDays;
  if (n.includes("drive")) return HardDrive;
  if (n.includes("gmail") || n.includes("mail")) return Mail;
  if (n.includes("notion")) return FileText;
  if (n.includes("skoob") || n.includes("livro")) return BookOpen;
  if (n.includes("pinterest")) return ImageIcon;
  if (n.includes("amazon")) return ShoppingBag;
  if (n.includes("shopee") || n.includes("shein")) return ShoppingCart;
  if (n.includes("cupla")) return Heart;
  if (n.includes("chatgpt") || n.includes("gemini") || n.includes("claude")) return Bot;
  if (n.includes("canva")) return Palette;
  if (n.includes("tarefas") || n.includes("tasks")) return ListChecks;
  return Link2;
}

function AppsView({ apps, setApps }) {
  const [editing, setEditing] = useState(null);
  const save = (data) => { setApps(upsertById(apps, data)); };
  const remove = (id) => setApps(apps.filter((x) => x.id !== id));

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Meus Apps</h1><p className="cr-sub">Atalhos para o que você mais usa.</p></div>
        <div className="cr-row cr-add-row">
          <CardFieldsTabButton tab="apps" />
          <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo atalho</button>
        </div>
      </div>
      <div className="cr-grid cr-grid-4" style={{ marginTop: 16 }}>
        {apps.map((a) => {
          const AppIcon = iconForApp(a.name);
          return (
          <div className={`cr-card ${personalizedCardClass(a)}`} key={a.id} style={{ textAlign: "center", ...personalizedCardStyle(a) }}>
            {a.image && <CardImage item={a} src={a.image} alt="" style={{ borderRadius: 10, marginBottom: 8 }} />}
            <button style={{
              textDecoration: "none", color: "inherit", border: "none", background: "none",
              padding: 0, cursor: "pointer", width: "100%", font: "inherit",
            }} onClick={() => openExternalLink(a.url)}>
              <div style={{
                width: 44, height: 44, borderRadius: "50%", background: "#F1E4DE",
                display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto",
              }}>
                <AppIcon size={20} style={{ color: "var(--clay)" }} />
              </div>
              <div style={{ fontSize: 13.5, marginTop: 8 }}>{a.name}</div>
            </button>
            {cardFieldShown("apps", "topic") && <CardTopicChip item={a} />}
            {cardFieldShown("apps", "note") && <CardExtraText item={a} />}
            <div className="cr-row" style={{ justifyContent: "center", marginTop: 8 }}>
              <button className="cr-btn ghost" onClick={() => setEditing(a)}><Pencil size={13} /></button>
              <button className="cr-btn ghost danger" onClick={() => remove(a.id)}><Trash2 size={13} /></button>
            </div>
          </div>
          );
        })}
      </div>
      {editing && <AppModal app={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AppModal({ app, onSave, onClose }) {
  const [form, setForm] = useState(app || { name: "", url: "", image: "" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={app ? "Editar atalho" : "Novo atalho"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Link</label>
        <input className="cr-input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
      <ImagePickerField label="Imagem do card (opcional)" value={form.image || ""} onChange={(image) => setForm({ ...form, image })} />
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* SETTINGS                                                                */
/* ---------------------------------------------------------------------- */

function SettingsView({ areas, setAreas, settings, setSettings, allData, deletedPages, pageOf, onRestorePage, restoreBackup, onRefresh, refreshing }) {
  const ctx = useContext(ListsContext);
  const [editingArea, setEditingArea] = useState(null);

  const saveArea = (data) => { setAreas(areas.some((x) => x.id === data.id) ? areas.map((x) => x.id === data.id ? { ...x, ...data } : x) : [...areas, data]); };
  const removeArea = (id) => setAreas(areas.filter((x) => x.id !== id));

  const [showBackupText, setShowBackupText] = useState(false);
  const backupJson = JSON.stringify(allData, null, 2);

  const exportData = async () => {
    try {
      const blob = new Blob([backupJson], { type: "application/json" });
      const result = await shareOrDownloadFile(blob, "central-de-comando-backup.json", "Backup da Central");
      if (result === "shared") notify("Backup compartilhado.");
    } catch (e) {
      notify("Não foi possível exportar o backup. Tente novamente.");
      setShowBackupText(true);
    }
  };

  const importData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        await restoreBackup(parsed);
        notify("Backup importado e salvo no Supabase.");
      } catch (err) {
        notify(err instanceof Error ? `Não foi possível importar o backup: ${err.message}` : "Não foi possível importar o backup.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div>
      <h1 className="cr-h1 cr-serif">Configurações</h1>
      <p className="cr-sub">Personalize áreas da vida, textos do dashboard e seus dados.</p>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <h3 className="cr-serif" style={{ marginTop: 0, fontSize: 16 }}>Listas, categorias e status</h3>
        <p className="cr-sub" style={{ marginTop: 0 }}>Aqui ficam todas as opções que você pode personalizar. Em cada tela também há um botão "Gerenciar" ao lado do campo. Em cada lista dá para adicionar, renomear, excluir e reordenar.</p>
        {[...Object.keys(LIST_REGISTRY).map((key) => ({ key, label: LIST_REGISTRY[key].label, open: () => ctx.openManager(key) })),
          { key: "areas", label: "Áreas da vida", open: () => ctx.openAreas() },
          { key: "prices", label: "Faixas de preço dos procedimentos", open: () => ctx.openPrices() }].map((row) => (
          <div className="cr-list-row" key={row.key}>
            <span className="cr-list-title" style={{ flex: 1 }}>{row.label}</span>
            <button className="cr-btn" onClick={row.open}><SettingsIcon size={13} /> Gerenciar</button>
          </div>
        ))}
        <p className="cr-sub" style={{ marginBottom: 0 }}>Objetivos de investimento ficam em Finanças → Investimentos → "Objetivos e categorias". Os lugares, em Procedimentos → Lugares e profissionais.</p>
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <h3 className="cr-serif" style={{ marginTop: 0, fontSize: 16 }}>Páginas excluídas</h3>
        {(deletedPages || []).length === 0 && <p className="cr-sub" style={{ margin: 0 }}>Nenhuma página excluída. Para excluir uma, use "Editar" no menu lateral.</p>}
        {(deletedPages || []).map((id) => (
          <div className="cr-list-row" key={id}>
            <span className="cr-list-title" style={{ flex: 1 }}>{pageOf(id)}</span>
            <button className="cr-btn" onClick={() => onRestorePage(id)}>Restaurar página</button>
          </div>
        ))}
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <h3 className="cr-serif" style={{ marginTop: 0, fontSize: 16 }}>Textos do dashboard</h3>
        <div className="cr-field"><label className="cr-label">Seu nome (opcional)</label>
          <input className="cr-input" value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} /></div>
        <div className="cr-field"><label className="cr-label">Frase motivacional</label>
          <input className="cr-input" value={settings.quote} onChange={(e) => setSettings({ ...settings, quote: e.target.value })} /></div>
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <h3 className="cr-serif" style={{ marginTop: 0, fontSize: 16 }}>Tema</h3>
        <p className="cr-sub">Ajuste as cores de destaque do sistema.</p>
        <div className="cr-row">
          {["clay", "rose", "sage"].map((k) => (
            <div key={k} style={{ textAlign: "center" }}>
              <input type="color" value={settings.theme?.[k] || DEFAULT_SETTINGS.theme[k]}
                onChange={(e) => setSettings({ ...settings, theme: { ...settings.theme, [k]: e.target.value } })}
                style={{ width: 44, height: 34, border: "1px solid var(--line)", borderRadius: 8, padding: 2 }} />
              <div className="cr-sub" style={{ marginTop: 2 }}>{k}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <h3 className="cr-serif" style={{ marginTop: 0, fontSize: 16 }}>Widgets do dashboard</h3>
        <p className="cr-sub">Escolha o que aparece na tela inicial e em que ordem.</p>
        {(settings.dashboardWidgets || DEFAULT_WIDGETS).map((w, i) => {
          const list = settings.dashboardWidgets || DEFAULT_WIDGETS;
          const move = (dir) => {
            const idx = list.findIndex((x) => x.id === w.id);
            const to = idx + dir;
            if (to < 0 || to >= list.length) return;
            const copy = [...list];
            [copy[idx], copy[to]] = [copy[to], copy[idx]];
            setSettings({ ...settings, dashboardWidgets: copy });
          };
          const toggle = () => setSettings({ ...settings, dashboardWidgets: list.map((x) => x.id === w.id ? { ...x, visible: !x.visible } : x) });
          return (
            <div className="cr-list-row" key={w.id}>
              <div className={`cr-checkbox ${w.visible ? "checked" : ""}`} onClick={toggle}>{w.visible && <Check size={13} />}</div>
              <span className="cr-list-title" style={{ flex: 1 }}>{w.label}</span>
              <button className="cr-btn ghost" disabled={i === 0} onClick={() => move(-1)}>↑</button>
              <button className="cr-btn ghost" disabled={i === list.length - 1} onClick={() => move(1)}>↓</button>
            </div>
          );
        })}
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <div className="cr-row" style={{ justifyContent: "space-between" }}>
          <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>Áreas da vida</h3>
          <button className="cr-btn" onClick={() => setEditingArea("new")}><Plus size={14} /> Nova área</button>
        </div>
        <div className="cr-row" style={{ flexWrap: "wrap", marginTop: 12 }}>
          {areas.map((a) => (
            <div key={a.id} className="cr-chip" style={{ padding: "6px 10px", fontSize: 13 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: a.color || "#B0A594", display: "inline-block", marginRight: 5 }} />
              {a.name}
              <button className="cr-btn ghost" style={{ padding: 2 }} onClick={() => setEditingArea(a)}><Pencil size={12} /></button>
              <button className="cr-btn ghost danger" style={{ padding: 2 }} onClick={() => removeArea(a.id)}><Trash2 size={12} /></button>
            </div>
          ))}
        </div>
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <h3 className="cr-serif" style={{ marginTop: 0, fontSize: 16 }}>Sincronização entre aparelhos</h3>
        <p className="cr-sub">
          Seus dados são salvos na sua conta do Supabase e ficam disponíveis nos aparelhos em que você entrar com o mesmo Google.
          A atualização não é ao vivo: antes de continuar em outro aparelho, use "Atualizar dados agora". Se editar a mesma informação
          simultaneamente em dois aparelhos, a última gravação prevalece.
        </p>
        <button className="cr-btn" onClick={onRefresh} disabled={refreshing}>
          <Download size={14} /> {refreshing ? "Atualizando…" : "Atualizar dados agora"}
        </button>
      </div>

      <div className="cr-card">
        <h3 className="cr-serif" style={{ marginTop: 0, fontSize: 16 }}>Backup e portabilidade</h3>
        <p className="cr-sub">Seus dados são seus — exporte tudo em JSON quando quiser, ou importe um backup.</p>
        <div className="cr-row">
          <button className="cr-btn" onClick={exportData}><Download size={14} /> Exportar backup</button>
          <label className="cr-btn" style={{ cursor: "pointer" }}>
            <Upload size={14} /> Importar backup
            <input type="file" accept="application/json" style={{ display: "none" }} onChange={importData} />
          </label>
          <button className="cr-btn ghost" onClick={() => setShowBackupText(true)}>Ver como texto (se o download não abrir)</button>
        </div>
      </div>

      {showBackupText && (
        <Modal title="Seu backup em texto" onClose={() => setShowBackupText(false)}>
          <p className="cr-sub" style={{ marginBottom: 10 }}>
            Se o botão de exportar não baixou o arquivo, selecione todo o texto abaixo (ou use o botão) e cole num arquivo .json no seu computador.
          </p>
          <button className="cr-btn primary" style={{ marginBottom: 10 }} onClick={() => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(backupJson).then(() => notify("Backup copiado.")).catch(() => notify("Não consegui copiar automaticamente; selecione o texto manualmente."));
            } else {
              notify("Selecione o texto abaixo manualmente e copie.");
            }
          }}>Copiar tudo</button>
          <textarea readOnly value={backupJson} className="cr-textarea" style={{ minHeight: 260, fontSize: 11, fontFamily: "monospace" }} onFocus={(e) => e.target.select()} />
        </Modal>
      )}

      {editingArea && <AreaModal area={editingArea === "new" ? null : editingArea} onSave={saveArea} onClose={() => setEditingArea(null)} />}
    </div>
  );
}

function AreaModal({ area, onSave, onClose }) {
  const [form, setForm] = useState(area || { name: "", color: "#C9A57E" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={area ? "Editar área" : "Nova área da vida"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Cor</label>
        <input type="color" className="cr-input" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} style={{ padding: 2, height: 36, maxWidth: 100 }} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* ESTUDOS                                                                 */
/* ---------------------------------------------------------------------- */

// Cada item antigo de Estudos que era só um assunto (ex: "CRM") vira uma ÁREA;
// itens com link, progresso ou horas viram CURSOS dentro de uma área.
function migrateStudyToAreas(study, studyAreas) {
  let areas = [...studyAreas];
  const courses = [];
  let changed = false;
  const areaByName = (name) => {
    const key = (name || "").trim().toLowerCase();
    let a = areas.find((x) => (x.name || "").trim().toLowerCase() === key);
    if (!a) { a = { id: uid(), name: (name || "").trim(), description: "", image: "" }; areas = [...areas, a]; }
    return a;
  };
  study.forEach((s) => {
    if (s.areaId) { courses.push(s); return; }
    changed = true;
    const bare = !s.link && !(s.links && s.links.length) && !Number(s.progress) && !Number(s.hours) && !s.done && s.status !== "concluido" && !s.notes;
    if (bare) {
      const a = areaByName(s.title || "Sem nome");
      if (s.deadline && !a.description) a.description = "Prazo: " + fmtDateShort(s.deadline);
    } else {
      const a = areaByName(s.subject || "Sem área");
      courses.push({ ...s, areaId: a.id, status: s.status || (s.done ? "concluido" : Number(s.progress) > 0 ? "estudando" : "para estudar") });
    }
  });
  return { study: changed ? courses : study, areas: changed ? areas : studyAreas, changed };
}

// Todos os links de um curso (os novos + o link antigo, se existir)
function studyLinks(s) {
  const list = (s.links || []).filter((l) => l && l.url);
  if (s.link && !list.some((l) => l.url === s.link)) list.unshift({ id: "legacy", label: "Abrir link", url: s.link });
  return list;
}

function linkLabel(l) {
  if (l.label) return l.label;
  try { return new URL(l.url).hostname.replace("www.", ""); } catch (e) { return "Abrir link"; }
}

function courseStatusId(c) {
  if (c.status) return c.status;
  if (c.done) return "concluido";
  return Number(c.progress) > 0 ? "estudando" : "para estudar";
}

function StudyView({ study, setStudy, studyAreas, setStudyAreas }) {
  const ctx = useContext(ListsContext);
  const [editingCourse, setEditingCourse] = useState(null); // { item, areaId }
  const [editingArea, setEditingArea] = useState(null);
  const [confirmArea, setConfirmArea] = useState(null);
  const [fStatus, setFStatus] = useState("todos");
  const [fPriority, setFPriority] = useState("todos");
  const [fTheme, setFTheme] = useState("todos");
  const [sortCourses, setSortCourses] = useState("priority");
  const [query, setQuery] = useState("");
  const [openAreas, setOpenAreas] = useState({});

  const saveCourse = (data) => { setStudy(upsertById(study, data)); };
  const removeCourse = (id) => setStudy(study.filter((x) => x.id !== id));
  const saveArea = (data) => { setStudyAreas(upsertById(studyAreas, data)); };
  const deleteArea = (id) => { setStudy(study.filter((c) => c.areaId !== id)); setStudyAreas(studyAreas.filter((a) => a.id !== id)); setConfirmArea(null); };

  const statusList = getList("courseStatus");
  const priorityList = getList("coursePriority");
  const counts = (id) => study.filter((c) => courseStatusId(c) === id).length;
  const matches = (c) => (fStatus === "todos" || courseStatusId(c) === fStatus)
    && (fPriority === "todos" || c.priority === fPriority)
    && (fTheme === "todos" || c.theme === fTheme)
    && (!query || (c.title + " " + (c.description || "")).toLowerCase().includes(query.toLowerCase()));
  const totalCourses = study.length;

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="cr-h1 cr-serif">Estudos</h1>
          <button type="button" className="cr-btn" style={{ margin: "6px 0 8px", padding: "6px 12px", fontSize: 13 }}
            onClick={() => openExternalLink("https://drive.google.com/drive/folders/1j76t4rnGfeA5KC7YTqALuJyioiClDGmH")} title="Abrir a pasta de estudos no Google Drive">
            <HardDrive size={14} /> Meus estudos
          </button>
          <button type="button" className="cr-btn" style={{ margin: "6px 0 8px 6px", padding: "6px 12px", fontSize: 13 }}
            onClick={() => openExternalLink("https://docs.google.com/spreadsheets/d/1bKbG0Y6nIlbb2Y2mBY9RwVSaCoVoHhmRM6KoRSS3NCw/edit?usp=drivesdk")} title="Abrir a planilha de estudos no Google Planilhas">
            <FileSpreadsheet size={14} /> Planilha de estudos
          </button>
          <p className="cr-sub">{studyAreas.length} áreas e {totalCourses} cursos. Cada área reúne vários cursos.</p>
        </div>
        <button className="cr-btn primary" onClick={() => setEditingArea("new")}><Plus size={14} /> Nova área</button>
      </div>

      <div className="cr-row" style={{ margin: "14px 0 0", flexWrap: "wrap" }}>
        <input className="cr-input" style={{ maxWidth: 260 }} placeholder="Buscar curso…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="cr-select" style={{ maxWidth: 210 }} value={sortCourses} onChange={(e) => setSortCourses(e.target.value)} aria-label="Organizar cursos">
          <option value="priority">Organizar por prioridade</option>
          <option value="status">Organizar por status</option>
          <option value="title">Organizar por nome</option>
          <option value="deadline">Organizar por prazo</option>
        </select>
      </div>
      <FilterGroups groups={[
        {
          key: "status", label: "Status", value: fStatus, onChange: setFStatus, onManage: () => ctx.openManager("courseStatus"),
          options: statusList.map((s) => ({ value: s.id, label: s.name, count: counts(s.id) })),
        },
        {
          key: "priority", label: "Prioridade", value: fPriority, onChange: setFPriority, onManage: () => ctx.openManager("coursePriority"),
          options: priorityList.map((p) => ({ value: p.id, label: p.name, count: study.filter((c) => c.priority === p.id).length })),
        },
        {
          key: "theme", label: "Tema", value: fTheme, onChange: setFTheme, onManage: () => ctx.openManager("courseTheme"),
          options: getList("courseTheme").map((t) => ({ value: t.id, label: t.name, count: study.filter((c) => c.theme === t.id).length })),
        },
      ]} />

      {studyAreas.length === 0 && <p className="cr-empty">Nenhuma área ainda. Clique em "Nova área" para criar a primeira (ex: CRM, Marketing, Dados).</p>}

      {studyAreas.map((area, areaIdx) => {
        const all = study.filter((c) => c.areaId === area.id);
        const shown = all.filter(matches).sort((a, b) => {
          if (sortCourses === "title") return (a.title || "").localeCompare(b.title || "", "pt-BR");
          if (sortCourses === "deadline") return (a.deadline || "9999").localeCompare(b.deadline || "9999");
          if (sortCourses === "status") {
            const aIndex = statusList.findIndex((status) => status.id === courseStatusId(a));
            const bIndex = statusList.findIndex((status) => status.id === courseStatusId(b));
            return (aIndex < 0 ? statusList.length : aIndex) - (bIndex < 0 ? statusList.length : bIndex);
          }
          const aIndex = priorityList.findIndex((priority) => priority.id === a.priority);
          const bIndex = priorityList.findIndex((priority) => priority.id === b.priority);
          return (aIndex < 0 ? priorityList.length : aIndex) - (bIndex < 0 ? priorityList.length : bIndex);
        });
        const hasFilter = fStatus !== "todos" || fPriority !== "todos" || fTheme !== "todos" || query;
        if (hasFilter && shown.length === 0) return null;
        const avg = all.length ? Math.round(all.reduce((s, c) => s + (courseStatusId(c) === "concluido" ? 100 : Number(c.progress) || 0), 0) / all.length) : 0;
        const isOpen = openAreas[area.id] !== undefined ? openAreas[area.id] : all.length > 0;
        return (
          <div className="cr-card" key={area.id} style={{ marginBottom: 14 }}>
            <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ flex: 1, cursor: "pointer", minWidth: 220 }} onClick={() => setOpenAreas({ ...openAreas, [area.id]: !isOpen })}>
                <h2 className="cr-serif" style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: TITLE_INK }}>
                  <span style={{ color: TITLE_WINE }}>{isOpen ? "▾" : "▸"}</span> {area.name} <span style={{ margin: 0, fontSize: 13, letterSpacing: 0, textTransform: "none", fontWeight: 600, color: TITLE_WINE }}>({all.length} {all.length === 1 ? "curso" : "cursos"})</span>
                </h2>
                {area.description && <p className="cr-sub" style={{ margin: "2px 0 0 22px" }}>{area.description}</p>}
              </div>
              <div className="cr-row" style={{ gap: 2 }}>
                <button className="cr-btn ghost" title="Subir área" disabled={areaIdx === 0} onClick={() => setStudyAreas(moveItem(studyAreas, areaIdx, -1))}>↑</button>
                <button className="cr-btn ghost" title="Descer área" disabled={areaIdx === studyAreas.length - 1} onClick={() => setStudyAreas(moveItem(studyAreas, areaIdx, 1))}>↓</button>
                <button className="cr-btn primary" onClick={() => { setOpenAreas({ ...openAreas, [area.id]: true }); setEditingCourse({ item: null, areaId: area.id }); }}><Plus size={13} /> Adicionar curso</button>
                <button className="cr-btn ghost" title="Editar área" onClick={() => setEditingArea(area)}><Pencil size={13} /></button>
                <button className="cr-btn ghost danger" title="Excluir área" onClick={() => setConfirmArea({ area, n: all.length })}><Trash2 size={13} /></button>
              </div>
            </div>
            {all.length > 0 && (
              <div style={{ margin: "8px 0 0 18px", maxWidth: 360 }}>
                <div className="cr-progress-track"><div className="cr-progress-fill" style={{ width: `${avg}%`, background: progressColor(avg) }} /></div>
                <p className="cr-sub" style={{ margin: "3px 0 0", fontSize: 11.5 }}>{avg}% da área concluído</p>
              </div>
            )}
            {isOpen && (
              <div style={{ marginTop: 12 }}>
                {all.length === 0 && <p className="cr-empty" style={{ margin: "4px 0 8px" }}>Nenhum curso nesta área ainda.</p>}
                {shown.map((c) => {
                  const st = courseStatusId(c);
                  const pct = isClosedItem("courseStatus", st) ? 100 : Number(c.progress) || 0;
                  const links = studyLinks(c);
                  return (
                    <div key={c.id} style={{ padding: "12px 0", borderTop: "1px solid var(--line)" }}>
                      <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div style={{ flex: 1 }}>
                          <div className="cr-row" style={{ gap: 8 }}>
                            <strong style={{ fontSize: 15 }}>{c.title}</strong>
                            <span className="cr-chip">{listName("courseStatus", st)}</span>
                            {c.theme && <span className="cr-chip" style={{ background: "#EDE3F1", color: "#5E4A6E" }}>{listName("courseTheme", c.theme)}</span>}
                            {c.priority && <span className="cr-chip">{listName("coursePriority", c.priority)}</span>}
                            {c.paymentMode && <span className="cr-chip">{c.paymentMode === "pago" ? fmtBRL(c.price) : "Gratuito"}</span>}
                            {c.deadline && <span className="cr-chip">até {fmtDateShort(c.deadline)}</span>}
                            {Number(c.hours) > 0 && <span className="cr-chip">{c.hours}h</span>}
                          </div>
                          {c.description && <p className="cr-sub" style={{ margin: "4px 0 0" }}>{c.description}</p>}
                        </div>
                        <div className="cr-row" style={{ gap: 2 }}>
                          <button className="cr-btn ghost" onClick={() => setEditingCourse({ item: c, areaId: area.id })}><Pencil size={13} /></button>
                          <button className="cr-btn ghost danger" onClick={() => removeCourse(c.id)}><Trash2 size={13} /></button>
                        </div>
                      </div>
                      <div className="cr-row" style={{ alignItems: "center", margin: "6px 0" }}>
                        <div className="cr-progress-track" style={{ flex: 1, maxWidth: 360 }}><div className="cr-progress-fill" style={{ width: `${pct}%`, background: progressColor(pct) }} /></div>
                        <span className="cr-sub" style={{ margin: 0 }}>{pct}%</span>
                      </div>
                      <div className="cr-row" style={{ flexWrap: "wrap", gap: 6 }}>
                        {c.certificate && <a className="cr-btn" href={c.certificate} download={c.certificateName || `${c.title}-certificado`}><FileText size={13} /> Certificado</a>}
                        {links.length === 0 && <button className="cr-btn ghost" style={{ border: "1.5px dashed var(--line)" }} onClick={() => setEditingCourse({ item: c, areaId: area.id })}><Link2 size={13} /> Adicionar link</button>}
                        {links.map((l, i) => (
                          <button key={l.id || i} className="cr-btn primary" onClick={() => openExternalLink(l.url)}><Link2 size={14} /> {linkLabel(l)}</button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {editingCourse && <CourseModal item={editingCourse.item} areaId={editingCourse.areaId} areas={studyAreas} onSave={saveCourse} onClose={() => setEditingCourse(null)} />}
      {editingArea && <StudyAreaModal item={editingArea === "new" ? null : editingArea} onSave={saveArea} onClose={() => setEditingArea(null)} />}
      {confirmArea && (
        <ConfirmModal title="Excluir área" message={`Excluir a área "${confirmArea.area.name}"${confirmArea.n ? ` e os ${confirmArea.n} curso(s) dentro dela` : ""}? Isso não pode ser desfeito.`}
          onConfirm={() => deleteArea(confirmArea.area.id)} onCancel={() => setConfirmArea(null)} />
      )}
    </div>
  );
}

function StudyAreaModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { name: "", description: "", image: "" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={item ? "Editar área de estudo" : "Nova área de estudo"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome da área</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ex: CRM, Marketing, Dados, IA" /></div>
      <div className="cr-field"><label className="cr-label">Descrição</label>
        <textarea className="cr-textarea" value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <ImagePickerField label="Imagem (opcional)" value={form.image} onChange={(v) => setForm({ ...form, image: v })} />
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

function CourseModal({ item, areaId, areas, onSave, onClose }) {
  const ctx = useContext(ListsContext);
  const [form, setForm] = useState(item || { areaId, title: "", description: "", status: "para estudar", progress: 0, links: [], hours: "", deadline: "", image: "", notes: "", paymentMode: "gratuito", price: "", priority: "", certificate: "", certificateName: "" });
  const [certificateError, setCertificateError] = useState("");
  const autoStatus = useAutoSave(form, onSave, (f) => ({ ...f, areaId: f.areaId || areaId, hours: Number(f.hours) || 0, price: f.paymentMode === "pago" ? Number(f.price) || 0 : 0 }), undefined,
    (f) => !!f.title?.trim() && (f.paymentMode !== "pago" || Number(f.price) > 0));
  const links = form.links || [];
  const setLink = (id, field, value) => setForm({ ...form, links: links.map((l) => l.id === id ? { ...l, [field]: value } : l) });
  const setProgress = (v) => setForm({
    ...form, progress: v,
    status: v >= 100 ? (getList("courseStatus").find((s) => s.closed)?.id || "concluido") : (v > 0 && courseStatusId(form) === "para estudar" ? "estudando" : form.status),
  });
  const attachCertificate = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      setCertificateError("Anexe um PDF, JPG ou PNG.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCertificateError("O arquivo deve ter no máximo 5 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCertificateError("");
      setForm((current) => ({ ...current, certificate: reader.result, certificateName: file.name }));
    };
    reader.onerror = () => setCertificateError("Não foi possível ler o certificado. Tente outro arquivo.");
    reader.readAsDataURL(file);
  };
  return (
    <Modal title={item ? "Editar curso" : "Novo curso"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Área</label>
        <select className="cr-select" value={form.areaId || areaId} onChange={(e) => setForm({ ...form, areaId: e.target.value })}>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select></div>
      <div className="cr-field"><label className="cr-label">Nome do curso</label>
        <input className="cr-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="ex: CRM Estratégia" /></div>
      <div className="cr-field"><label className="cr-label">Descrição</label>
        <textarea className="cr-textarea" value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Modalidade de pagamento</label>
          <select className="cr-select" value={form.paymentMode || "gratuito"} onChange={(e) => setForm({ ...form, paymentMode: e.target.value, price: e.target.value === "gratuito" ? "" : form.price })}>
            <option value="gratuito">Gratuito</option><option value="pago">Pago</option>
          </select></div>
        {form.paymentMode === "pago" && (
          <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Valor (R$) · obrigatório</label>
            <MoneyInput required aria-required="true" className="cr-input" value={form.price || ""} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
        )}
      </div>
      <div className="cr-field"><label className="cr-label">Tema</label>
        <div className="cr-row">
          <ManagedSelect listKey="courseTheme" value={form.theme || ""} emptyLabel="Selecione um tema" onChange={(value) => setForm({ ...form, theme: value })} />
          <button type="button" className="cr-btn" onClick={() => ctx.openManager("courseTheme")}><Plus size={13} /> Adicionar outro</button>
        </div>
      </div>
      <div className="cr-field"><label className="cr-label">Prioridade</label>
        <div className="cr-row">
          <ManagedSelect listKey="coursePriority" value={form.priority || ""} emptyLabel="Selecione uma prioridade" onChange={(value) => setForm({ ...form, priority: value })} />
          <button type="button" className="cr-btn" onClick={() => ctx.openManager("coursePriority")}><Plus size={13} /> Adicionar outra</button>
        </div>
      </div>
      <div className="cr-field"><label className="cr-label">Certificado (PDF, JPG ou PNG)</label>
        {form.certificate && <div className="cr-row" style={{ marginBottom: 6 }}>
          <a className="cr-btn ghost" href={form.certificate} download={form.certificateName || "certificado"}><FileText size={13} /> {form.certificateName || "Ver certificado"}</a>
          <button type="button" className="cr-btn ghost danger" onClick={() => setForm({ ...form, certificate: "", certificateName: "" })}><Trash2 size={13} /> Remover</button>
        </div>}
        <input type="file" accept="application/pdf,image/jpeg,image/png" className="cr-input" onChange={attachCertificate} />
        {certificateError && <p className="cr-sub" role="alert" style={{ color: "#A1493C", margin: "4px 0 0" }}>{certificateError}</p>}
      </div>

      <div className="cr-field"><label className="cr-label">Links do curso (aulas, plataforma, material…)</label>
        {studyLinks(form).filter((l) => l.id === "legacy").map((l) => (
          <div className="cr-row" key="legacy" style={{ marginBottom: 6 }}>
            <input className="cr-input" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
            <button className="cr-btn ghost danger" onClick={() => setForm({ ...form, link: "" })}><Trash2 size={13} /></button>
          </div>
        ))}
        {links.map((l) => (
          <div className="cr-row" key={l.id} style={{ marginBottom: 6 }}>
            <input className="cr-input" style={{ maxWidth: 170 }} placeholder="Nome (ex: Aula 1)" value={l.label} onChange={(e) => setLink(l.id, "label", e.target.value)} />
            <input className="cr-input" value={l.url} onChange={(e) => setLink(l.id, "url", e.target.value)} />
            <button className="cr-btn ghost danger" onClick={() => setForm({ ...form, links: links.filter((x) => x.id !== l.id) })}><Trash2 size={13} /></button>
          </div>
        ))}
        <button className="cr-btn" onClick={() => setForm({ ...form, links: [...links, { id: uid(), label: "", url: "" }] })}><Plus size={13} /> Adicionar link</button>
      </div>

      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Status</label>
          <ManagedSelect listKey="courseStatus" value={courseStatusId(form)} onChange={(v) => setForm({ ...form, status: v, progress: isClosedItem("courseStatus", v) ? 100 : form.progress })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Prazo</label>
          <input type="date" className="cr-input" value={form.deadline || ""} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Horas</label>
          <input type="number" className="cr-input" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Progresso: {Number(form.progress) || 0}%</label>
        <input type="range" min="0" max="100" value={Number(form.progress) || 0} onChange={(e) => setProgress(Number(e.target.value))} style={{ width: "100%" }} />
        <div className="cr-progress-track" style={{ marginTop: 6 }}><div className="cr-progress-fill" style={{ width: `${Number(form.progress) || 0}%`, background: progressColor(Number(form.progress) || 0) }} /></div></div>
      <ImagePickerField label="Imagem (opcional)" value={form.image} onChange={(v) => setForm({ ...form, image: v })} />
      <div className="cr-field"><label className="cr-label">Anotações</label>
        <textarea className="cr-textarea" value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

// ===== Carreira: planos, oportunidades, checklists de eventos e pasta do currículo =====
const PLAN_LEVEL_LABEL = Object.fromEntries(PLAN_LEVELS);
const PLAN_LEVEL_GROUP = { principal: "Plano principal", segundo: "Segundo plano", b: "Planos B" };

function deadlineChip(deadline, today, status) {
  const d = daysUntil(deadline, today);
  if (d === null) return null;
  if (status === "Encerrada") return { text: fmtDateBR(deadline), tone: "" };
  if (d < 0) return { text: `Prazo passou (${fmtDateBR(deadline)})`, tone: "is-past" };
  if (d === 0) return { text: "Termina hoje", tone: "is-urgent" };
  if (d <= 7) return { text: `Faltam ${d} ${d === 1 ? "dia" : "dias"} · ${fmtDateBR(deadline)}`, tone: "is-urgent" };
  return { text: `Até ${fmtDateBR(deadline)}`, tone: "" };
}

function PlanModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { title: "", level: "b", notes: "", nextSteps: "" });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  return (
    <Modal title={item ? "Editar plano" : "Novo plano"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome do plano</label>
        <input className="cr-input" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: Produção de desfiles" /></div>
      <div className="cr-field"><label className="cr-label">Prioridade</label>
        <select className="cr-select" value={form.level} onChange={(e) => set({ level: e.target.value })}>
          {PLAN_LEVELS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></div>
      <div className="cr-field"><label className="cr-label">Ideias e anotações</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Por que esse caminho, contatos, referências…" /></div>
      <div className="cr-field"><label className="cr-label">Próximos passos</label>
        <textarea className="cr-textarea" value={form.nextSteps} onChange={(e) => set({ nextSteps: e.target.value })} placeholder="Um por linha" /></div>
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button className="cr-btn" onClick={onClose}>Cancelar</button>
        <button className="cr-btn primary" disabled={!form.title.trim()} onClick={() => onSave({ ...form, title: form.title.trim(), id: form.id || uid() })}><Check size={14} /> Salvar</button>
      </div>
    </Modal>
  );
}

function OpportunityModal({ item, plans, defaultPlanId, onSave, onClose }) {
  const [form, setForm] = useState(item || { title: "", planId: defaultPlanId || plans[0]?.id || "", type: "Vaga", org: "", deadline: "", status: "De olho", link: "", notes: "" });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  return (
    <Modal title={item ? "Editar oportunidade" : "Nova oportunidade"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Título</label>
        <input className="cr-input" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: Produtora de eventos pleno" /></div>
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        <div className="cr-field" style={{ flex: "1 1 160px" }}><label className="cr-label">Plano</label>
          <select className="cr-select" value={form.planId} onChange={(e) => set({ planId: e.target.value })}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            <option value="">Sem plano</option>
          </select></div>
        <div className="cr-field" style={{ flex: "1 1 120px" }}><label className="cr-label">Tipo</label>
          <select className="cr-select" value={form.type} onChange={(e) => set({ type: e.target.value })}>
            {OPPORTUNITY_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select></div>
      </div>
      <div className="cr-field"><label className="cr-label">Empresa / órgão</label>
        <input className="cr-input" value={form.org} onChange={(e) => set({ org: e.target.value })} /></div>
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Prazo / inscrições até</label>
          <input type="date" className="cr-input" value={form.deadline} onChange={(e) => set({ deadline: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Status</label>
          <select className="cr-select" value={form.status} onChange={(e) => set({ status: e.target.value })}>
            {OPPORTUNITY_STATUSES.map((st) => <option key={st}>{st}</option>)}
          </select></div>
      </div>
      <div className="cr-field"><label className="cr-label">Link (vaga, edital, busca salva)</label>
        <input className="cr-input" value={form.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://" /></div>
      <div className="cr-field"><label className="cr-label">Notas</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button className="cr-btn" onClick={onClose}>Cancelar</button>
        <button className="cr-btn primary" disabled={!form.title.trim()} onClick={() => onSave({ ...form, title: form.title.trim(), id: form.id || uid() })}><Check size={14} /> Salvar</button>
      </div>
    </Modal>
  );
}

function CareerPlans({ hub, save, onShowOpportunities }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const savePlan = (plan) => { save({ plans: upsertById(hub.plans, plan) }); setEditing(null); };
  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "flex-end", marginBottom: 6 }}>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo plano</button>
      </div>
      {hub.plans.length === 0 && <p className="cr-empty">Nenhum plano ainda.</p>}
      {PLAN_LEVELS.map(([level]) => {
        const plans = hub.plans.filter((p) => (p.level || "b") === level);
        if (!plans.length) return null;
        return (
          <div key={level}>
            <SectionTitle title={PLAN_LEVEL_GROUP[level]} count={plans.length === 1 ? "1 plano" : `${plans.length} planos`} />
            <div className="cr-career-plans">
              {plans.map((p) => {
                const opps = hub.opportunities.filter((o) => o.planId === p.id && o.status !== "Encerrada");
                return (
                  <div className={`cr-card cr-career-plan is-${level}`} key={p.id}>
                    <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ minWidth: 0 }}>
                        <span className="cr-career-level">{PLAN_LEVEL_LABEL[level]}</span>
                        <h3 className="cr-career-plan-title">{p.title}</h3>
                      </div>
                      <div className="cr-row" style={{ gap: 2, flexShrink: 0 }}>
                        <button className="cr-btn ghost" aria-label="Editar plano" onClick={() => setEditing(p)}><Pencil size={14} /></button>
                        <button className="cr-btn ghost danger" aria-label="Excluir plano" onClick={() => setDeleting(p)}><Trash2 size={14} /></button>
                      </div>
                    </div>
                    {p.notes && <p className="cr-career-text">{p.notes}</p>}
                    {p.nextSteps && (
                      <>
                        <p className="cr-label" style={{ margin: "8px 0 4px" }}>Próximos passos</p>
                        <ul className="cr-career-steps">{p.nextSteps.split("\n").filter((l) => l.trim()).map((l, i) => <li key={i}>{l.trim()}</li>)}</ul>
                      </>
                    )}
                    {!p.notes && !p.nextSteps && <p className="cr-sub" style={{ margin: "6px 0 0" }}>Toque no lápis para anotar ideias e próximos passos.</p>}
                    <button className="cr-btn" style={{ marginTop: 10 }} onClick={() => onShowOpportunities(p.id)}>
                      <Target size={13} /> {opps.length === 1 ? "1 oportunidade" : `${opps.length} oportunidades`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {editing && <PlanModal item={editing === "new" ? null : editing} onSave={savePlan} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmModal title="Excluir plano?" message={`"${deleting.title}" sai da lista. As oportunidades ligadas a ele continuam, sem plano.`}
          onCancel={() => setDeleting(null)}
          onConfirm={() => { save({ plans: hub.plans.filter((p) => p.id !== deleting.id), opportunities: hub.opportunities.map((o) => (o.planId === deleting.id ? { ...o, planId: "" } : o)) }); setDeleting(null); }} />
      )}
    </div>
  );
}

function CareerOpportunities({ hub, save, planFilter, setPlanFilter }) {
  const today = useToday();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const planName = (id) => hub.plans.find((p) => p.id === id)?.title || "Sem plano";
  const list = sortOpportunities(hub.opportunities.filter((o) => !planFilter || o.planId === planFilter), today);
  const saveOpp = (o) => { save({ opportunities: upsertById(hub.opportunities, o) }); setEditing(null); };
  const setStatus = (o, status) => save({ opportunities: hub.opportunities.map((x) => (x.id === o.id ? { ...x, status } : x)) });
  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        <div className="cr-ward-chips" role="group" aria-label="Filtrar por plano">
          <button type="button" className={`cr-ward-chip ${!planFilter ? "is-on" : ""}`} onClick={() => setPlanFilter("")}>Todas</button>
          {hub.plans.map((p) => <button key={p.id} type="button" className={`cr-ward-chip ${planFilter === p.id ? "is-on" : ""}`} onClick={() => setPlanFilter(p.id)}>{p.title}</button>)}
        </div>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Nova oportunidade</button>
      </div>
      {list.length === 0 && <p className="cr-empty">Nenhuma oportunidade aqui ainda.</p>}
      {list.length > 0 && (
        <div className="cr-card" style={{ padding: 0 }}>
          {list.map((o) => {
            const chip = deadlineChip(o.deadline, today, o.status);
            return (
              <div className={`cr-career-opp ${o.status === "Encerrada" ? "is-closed" : ""}`} key={o.id}>
                <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                  <div className="cr-career-opp-title">{o.title}</div>
                  <div className="cr-sub" style={{ margin: "2px 0 0" }}>{[o.type, o.org, planName(o.planId)].filter(Boolean).join(" · ")}</div>
                  {chip && <span className={`cr-career-deadline ${chip.tone}`}>{chip.text}</span>}
                  {o.notes && <p className="cr-career-text" style={{ marginTop: 6 }}>{o.notes}</p>}
                </div>
                <div className="cr-row cr-career-opp-actions">
                  <select className="cr-select" aria-label="Status" value={o.status} onChange={(e) => setStatus(o, e.target.value)}>
                    {OPPORTUNITY_STATUSES.map((st) => <option key={st}>{st}</option>)}
                  </select>
                  {o.link && <button className="cr-btn" onClick={() => openExternalLink(o.link)}><ExternalLink size={13} /> Abrir</button>}
                  <button className="cr-btn ghost" aria-label="Editar oportunidade" onClick={() => setEditing(o)}><Pencil size={14} /></button>
                  <button className="cr-btn ghost danger" aria-label="Excluir oportunidade" onClick={() => setDeleting(o)}><Trash2 size={14} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="cr-sub" style={{ marginTop: 10 }}>Concursos e buscas salvas vieram de uma pesquisa feita em 10/12/2026. Confirme datas e requisitos no edital ou no site oficial antes de se inscrever.</p>
      {editing && <OpportunityModal item={editing === "new" ? null : editing} plans={hub.plans} defaultPlanId={planFilter} onSave={saveOpp} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmModal title="Excluir oportunidade?" message={`"${deleting.title}" sai da lista.`} onCancel={() => setDeleting(null)}
        onConfirm={() => { save({ opportunities: hub.opportunities.filter((o) => o.id !== deleting.id) }); setDeleting(null); }} />}
    </div>
  );
}

function ChecklistProgressBar({ checklist }) {
  const { done, total } = checklistProgress(checklist);
  return (
    <div className="cr-row" style={{ gap: 8 }}>
      <div className="cr-progress-track" style={{ flex: 1 }}><div className="cr-progress-fill" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
      <span className="cr-sub" style={{ margin: 0, whiteSpace: "nowrap" }}>{done}/{total}</span>
    </div>
  );
}

// Filtro por formato do evento (fica lembrado neste aparelho).
function ChecklistFormatFilter({ value, onChange }) {
  return (
    <div className="cr-ward-chips" role="group" aria-label="Filtrar por formato do evento" style={{ marginBottom: 14 }}>
      <span className="cr-sub" style={{ margin: "0 4px 0 0", display: "inline-flex", alignItems: "center", gap: 4 }}><Filter size={13} /> Formato</span>
      {EVENT_FORMATS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id} className={`cr-ward-chip ${value === id ? "is-on" : ""}`} onClick={() => onChange(id)}>{label}</button>
      ))}
    </div>
  );
}

// Exporta os checklists (já com o filtro de formato) numa planilha Excel formatada.
function ExportChecklistsButton({ checklists, format, fileLabel }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const { checklistWorkbookBlob } = await import("./src/lib/checklistExcel.js");
      const formatLabel = (EVENT_FORMATS.find(([id]) => id === format) || [])[1] || "Todos";
      const blob = await checklistWorkbookBlob(checklistsForExport(checklists, format), { exportedAt: new Date(), formatLabel });
      const slug = fileLabel.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
      const result = await shareOrDownloadFile(blob, `${slug}${format !== "todos" ? `-${format}` : ""}.xlsx`, fileLabel);
      if (result !== "cancelled") notify("Planilha pronta.");
    } catch (error) {
      console.error(error);
      notify("Não foi possível gerar a planilha. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };
  return <button className="cr-btn" onClick={run} disabled={busy}><FileSpreadsheet size={14} /> {busy ? "Gerando…" : "Exportar Excel"}</button>;
}

function CareerChecklists({ hub, save }) {
  const [format, setFormatState] = useState(() => { try { return localStorage.getItem("central:career-format") || "todos"; } catch { return "todos"; } });
  const setFormat = (id) => { setFormatState(id); try { localStorage.setItem("central:career-format", id); } catch { /* sem armazenamento local */ } };
  const [openId, setOpenId] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [drafts, setDrafts] = useState({});
  const [closed, setClosed] = useState({});
  const openFull = hub.checklists.find((c) => c.id === openId);
  const open = openFull && filterChecklistByFormat(openFull, format);
  if (open) {
    const { done } = checklistProgress(openFull);
    return (
      <div>
        <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <button className="cr-btn" onClick={() => { setOpenId(null); setEditMode(false); }}><ChevronLeft size={14} /> Checklists</button>
          <div className="cr-row" style={{ gap: 6 }}>
            <button className={`cr-btn ${editMode ? "primary" : ""}`} onClick={() => setEditMode(!editMode)}><Pencil size={13} /> {editMode ? "Concluir edição" : "Editar itens"}</button>
            <button className="cr-btn" disabled={!done} onClick={() => setConfirmReset(true)}><RotateCcw size={13} /> Desmarcar tudo</button>
            <ExportChecklistsButton checklists={[openFull]} format={format} fileLabel={`Checklist ${openFull.name}`} />
          </div>
        </div>
        <h2 className="cr-serif" style={{ margin: "14px 0 2px" }}>{open.name}</h2>
        {open.description && <p className="cr-sub" style={{ marginTop: 0 }}>{open.description}</p>}
        <div style={{ margin: "8px 0 12px" }}><ChecklistProgressBar checklist={open} /></div>
        <ChecklistFormatFilter value={format} onChange={setFormat} />
        {open.sections.length === 0 && <p className="cr-empty">Nada deste checklist é para eventos neste formato.</p>}
        {open.sections.map((section) => {
          const sDone = section.items.filter((i) => i.done).length;
          const isClosed = closed[section.id];
          return (
            <div className="cr-card cr-checklist-section" key={section.id}>
              <button type="button" className="cr-checklist-head" aria-expanded={!isClosed} onClick={() => setClosed({ ...closed, [section.id]: !isClosed })}>
                <span>{section.title}</span>
                <span className="cr-sub" style={{ margin: 0 }}>{sDone}/{section.items.length} {isClosed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}</span>
              </button>
              {!isClosed && (
                <>
                  {section.items.map((item) => (
                    <div className="cr-list-row" key={item.id}>
                      <div className={`cr-checkbox ${item.done ? "checked" : ""}`} role="checkbox" aria-checked={item.done} tabIndex={0} aria-label={item.text}
                        onClick={() => save(toggleChecklistItem(hub, open.id, item.id))}
                        onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); save(toggleChecklistItem(hub, open.id, item.id)); } }}>
                        {item.done && <Check size={13} />}
                      </div>
                      <span style={{ flex: 1, fontSize: 14, lineHeight: 1.4, textDecoration: item.done ? "line-through" : "none", color: item.done ? "var(--ink-soft)" : "var(--ink)" }}>{item.text}</span>
                      {editMode && <button className="cr-btn ghost danger" aria-label={`Remover ${item.text}`} onClick={() => save(removeChecklistItem(hub, open.id, item.id))}><X size={14} /></button>}
                    </div>
                  ))}
                  {editMode && (
                    <div className="cr-row" style={{ gap: 6, marginTop: 8 }}>
                      <input className="cr-input" placeholder="Novo item" value={drafts[section.id] || ""} aria-label={`Novo item em ${section.title}`}
                        onChange={(e) => setDrafts({ ...drafts, [section.id]: e.target.value })}
                        onKeyDown={(e) => { if (e.key === "Enter") { save(addChecklistItem(hub, open.id, section.id, drafts[section.id], uid())); setDrafts({ ...drafts, [section.id]: "" }); } }} />
                      <button className="cr-btn primary" onClick={() => { save(addChecklistItem(hub, open.id, section.id, drafts[section.id], uid())); setDrafts({ ...drafts, [section.id]: "" }); }}><Plus size={14} /></button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
        {confirmReset && <ConfirmModal title="Desmarcar tudo?" message="Todos os itens deste checklist voltam a ficar sem marcar, para usar num novo evento." confirmLabel="Desmarcar"
          onCancel={() => setConfirmReset(false)} onConfirm={() => { save(resetChecklist(hub, open.id)); setConfirmReset(false); }} />}
      </div>
    );
  }
  const card = (c) => (
    <button type="button" className="cr-card cr-checklist-card" key={c.id} onClick={() => setOpenId(c.id)}>
      <span className="cr-career-plan-title">{c.name}</span>
      {c.description && <span className="cr-sub" style={{ margin: "2px 0 10px" }}>{c.description}</span>}
      <ChecklistProgressBar checklist={c} />
    </button>
  );
  const visible = hub.checklists.filter((c) => checklistMatchesFormat(c, format)).map((c) => filterChecklistByFormat(c, format));
  const general = visible.filter((c) => c.group === "geral");
  const specific = visible.filter((c) => c.group !== "geral");
  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
        <ChecklistFormatFilter value={format} onChange={setFormat} />
        <ExportChecklistsButton checklists={hub.checklists} format={format} fileLabel="Checklists de eventos" />
      </div>
      {general.length > 0 && <><SectionTitle title="Geral" /><div className="cr-checklist-grid">{general.map(card)}</div></>}
      {specific.length > 0 && <><SectionTitle title="Específicos" /><div className="cr-checklist-grid">{specific.map(card)}</div></>}
    </div>
  );
}

// Botão de link no topo da Carreira (pasta do Drive, Segundo Cérebro): abre o link e deixa trocar pelo lápis.
function CareerLinkButton({ value, onSave, label, icon: Icon, modalTitle, hint, placeholder, style }) {
  const [editing, setEditing] = useState(false);
  const [link, setLink] = useState(value);
  return (
    <>
      <div className="cr-row" style={{ gap: 4, ...style }}>
        <button type="button" className="cr-btn" style={{ padding: "6px 12px", fontSize: 13 }}
          onClick={() => (value ? openExternalLink(siteUrl(value)) : setEditing(true))} title={`Abrir ${label}`}>
          <Icon size={14} /> {label}
        </button>
        {value && <button type="button" className="cr-btn ghost" aria-label={`Trocar link de ${label}`} onClick={() => { setLink(value); setEditing(true); }}><Pencil size={13} /></button>}
      </div>
      {editing && (
        <Modal size="small" title={modalTitle} onClose={() => setEditing(false)}>
          <p className="cr-sub" style={{ marginTop: 0 }}>{hint}</p>
          <input className="cr-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder={placeholder} autoFocus />
          <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
            <button className="cr-btn" onClick={() => setEditing(false)}>Cancelar</button>
            <button className="cr-btn primary" disabled={!link.trim()} onClick={() => { onSave(link.trim()); setEditing(false); }}><Check size={14} /> Salvar</button>
          </div>
        </Modal>
      )}
    </>
  );
}

function CareerDriveButton({ hub, save }) {
  return (
    <div style={{ margin: "6px 0 8px", display: "grid", gap: 6, justifyItems: "start" }}>
      <CareerLinkButton value={hub.driveLink} onSave={(driveLink) => save({ driveLink })} label="Currículo e certificados" icon={HardDrive}
        modalTitle="Pasta do currículo e certificados" hint="Cole o link da pasta do Google Drive onde ficam seu currículo e certificados."
        placeholder="https://drive.google.com/drive/folders/…" />
      <CareerLinkButton value={hub.brainLink} onSave={(brainLink) => save({ brainLink })} label="Segundo Cérebro" icon={Brain}
        modalTitle="Segundo Cérebro" hint="Cole o link do seu Segundo Cérebro." placeholder="https://" />
    </div>
  );
}

// Caderno de comunicação de eventos: tópicos com anotações, para guardar o que você sabe.
function CommsTopicModal({ item, onSave, onClose }) {
  const [title, setTitle] = useState(item?.title || "");
  const [text, setText] = useState((item?.notes || []).join("\n"));
  return (
    <Modal size="small" title={item ? "Editar tópico" : "Novo tópico"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Tópico</label>
        <input className="cr-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Feiras, Webinars, Lançamentos" autoFocus /></div>
      <div className="cr-field"><label className="cr-label">Anotações (uma por linha)</label>
        <textarea className="cr-textarea" style={{ minHeight: 220 }} value={text} onChange={(e) => setText(e.target.value)} /></div>
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button className="cr-btn" onClick={onClose}>Cancelar</button>
        <button className="cr-btn primary" disabled={!title.trim()} onClick={() => onSave({ id: item?.id || uid(), title: title.trim(), notes: text.split("\n").map((l) => l.trim()).filter(Boolean) })}><Check size={14} /> Salvar</button>
      </div>
    </Modal>
  );
}

function CommsNotebook({ hub, save }) {
  const guide = hub.commsGuide;
  const [editing, setEditing] = useState(null); // "new" | tópico
  const [deleting, setDeleting] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [query, setQuery] = useState("");
  const [deletingNote, setDeletingNote] = useState(null); // { topic, index }
  const setGuide = (next) => save({ commsGuide: next });
  const addNote = (topic) => {
    const text = (drafts[topic.id] || "").trim();
    if (!text) return;
    setGuide(guide.map((t) => (t.id === topic.id ? { ...t, notes: [...t.notes, text] } : t)));
    setDrafts({ ...drafts, [topic.id]: "" });
  };
  const removeNote = (topic, index) => setGuide(guide.map((t) => (t.id === topic.id ? { ...t, notes: t.notes.filter((_, i) => i !== index) } : t)));
  const q = query.trim().toLowerCase();
  const shown = guide.map((t) => ({ ...t, hits: t.notes.map((note, i) => [note, i]).filter(([note]) => !q || note.toLowerCase().includes(q) || t.title.toLowerCase().includes(q)) }))
    .filter((t) => !q || t.hits.length);
  return (
    <div>
      <p className="cr-sub" style={{ marginTop: 0 }}>O que você sabe sobre comunicação de eventos. Anote aqui para não perder.</p>
      <div className="cr-row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <input className="cr-input" style={{ flex: "1 1 200px", width: "auto" }} placeholder="Buscar nas anotações" aria-label="Buscar nas anotações" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo tópico</button>
      </div>
      {guide.length === 0 && <p className="cr-empty">Nenhum tópico ainda. Crie o primeiro.</p>}
      {guide.length > 0 && shown.length === 0 && <p className="cr-empty">Nada encontrado com essa busca.</p>}
      <div className="cr-comms-grid">
        {shown.map((topic) => (
          <div className="cr-card cr-comms-topic" key={topic.id}>
            <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <h3 className="cr-career-plan-title" style={{ marginTop: 0 }}>{topic.title}</h3>
              <div className="cr-row" style={{ gap: 2, flexShrink: 0 }}>
                <button className="cr-btn ghost" aria-label={`Editar ${topic.title}`} title="Editar tópico" onClick={() => setEditing(topic)}><Pencil size={14} /></button>
                <button className="cr-btn ghost danger" aria-label={`Excluir ${topic.title}`} title="Excluir tópico" onClick={() => setDeleting(topic)}><Trash2 size={14} /></button>
              </div>
            </div>
            {topic.notes.length === 0 && <p className="cr-sub" style={{ margin: "4px 0 0" }}>Nenhuma anotação ainda.</p>}
            <ul className="cr-comms-notes">
              {topic.hits.map(([note, i]) => (
                <li key={i}>
                  <span>{note}</span>
                  <button type="button" className="cr-btn ghost danger" aria-label="Apagar anotação" title="Apagar anotação" onClick={() => setDeletingNote({ topic, index: i })}><X size={13} /></button>
                </li>
              ))}
            </ul>
            <div className="cr-row" style={{ gap: 6, marginTop: 8 }}>
              <input className="cr-input" style={{ flex: 1, width: "auto", minWidth: 0 }} placeholder="Nova anotação" aria-label={`Nova anotação em ${topic.title}`}
                value={drafts[topic.id] || ""} onChange={(e) => setDrafts({ ...drafts, [topic.id]: e.target.value })}
                onKeyDown={(e) => { if (e.key === "Enter") addNote(topic); }} />
              <button className="cr-btn" aria-label="Adicionar anotação" disabled={!(drafts[topic.id] || "").trim()} onClick={() => addNote(topic)}><Plus size={14} /></button>
            </div>
          </div>
        ))}
      </div>
      {editing && <CommsTopicModal item={editing === "new" ? null : editing}
        onSave={(topic) => { setGuide(guide.some((t) => t.id === topic.id) ? guide.map((t) => (t.id === topic.id ? topic : t)) : [...guide, topic]); setEditing(null); }}
        onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmModal title="Excluir tópico?" message={`"${deleting.title}" e as ${deleting.notes.length} anotações dele saem do caderno.`}
          onCancel={() => setDeleting(null)} onConfirm={() => { setGuide(guide.filter((t) => t.id !== deleting.id)); setDeleting(null); }} />
      )}
      {deletingNote && (
        <ConfirmModal title="Apagar anotação?" message={`"${deletingNote.topic.notes[deletingNote.index]}"`}
          onCancel={() => setDeletingNote(null)} onConfirm={() => { removeNote(deletingNote.topic, deletingNote.index); setDeletingNote(null); }} />
      )}
    </div>
  );
}

// ---------- Comunicação de eventos: réguas (passo a passo), guia de canais e caderno
const CHANNEL_ICONS = { video: Video, youtube: Youtube, facebook: Facebook, at: AtSign, ticket: Ticket, calendar: CalendarDays, messages: MessagesSquare, userplus: UserPlus, presentation: Presentation, podcast: Podcast, radio: Radio, signpost: Signpost, store: Store, qr: QrCode, mail: Mail, message: MessageCircle, bell: Bell, camera: Camera, briefcase: Briefcase, megaphone: Megaphone, globe: Globe, file: FileText, users: Users, handshake: Handshake, star: Star, news: Newspaper, building: Building2, monitor: Monitor, gift: Gift, map: MapPin };
const channelById = (id) => CHANNELS.find((c) => c.id === id);
const STEP_INFO = {
  mensagem: { title: "Objetivo e mensagem central", text: "Por que esse evento existe e o que a pessoa ganha indo. Uma frase que caiba num post e que todas as peças repitam." },
  publico: { title: "Público", text: "Para quem você está falando. Cada público pede um canal e um tom diferentes." },
  tom: { title: "Tom de voz", text: "O jeito de falar: escolha 1 ou 2. O tom pode variar por canal (WhatsApp mais próximo, imprensa mais institucional)." },
  canais: { title: "Canais", text: "Onde a mensagem vai aparecer. Comece pelo público: onde ele já está e de onde aceita receber mensagens." },
  regua: { title: "Régua (cronograma)", text: "O que sai, em que dia e por qual canal: antes, durante e depois do evento." },
  metricas: { title: "Métricas", text: "Como você vai saber se funcionou. Defina antes, para medir certo depois." },
};
const CHANNEL_TIPS = [
  "Comece pelo público: onde ele já está e de onde aceita receber mensagens.",
  "Base própria primeiro (e-mail, WhatsApp, produto, comercial); mídia paga e parceiros servem para alcançar gente nova.",
  "Quanto mais perto da data, mais direto o canal (WhatsApp, SMS) e mais curta a mensagem.",
  "Convite pessoal (comercial, convite físico) para VIPs e clientes estratégicos.",
  "Cada canal com um papel: não repita a mesma mensagem em todos ao mesmo tempo.",
  "Sempre com link UTM, para saber qual canal trouxe resultado.",
];
const PHASES = [["antes", "Antes do evento"], ["durante", "Durante"], ["depois", "Depois"]];
const TOUCH_STATUS_STYLE = { "a fazer": undefined, pronta: { background: "#FBEBD4", color: "#96631C" }, enviada: { background: "#E3EBDF", color: "#4F6B49" } };

function ChannelIcon({ channel, size = 16 }) {
  const Icon = CHANNEL_ICONS[channel?.icon] || Megaphone;
  return <Icon size={size} aria-hidden="true" />;
}

function OptionCards({ options, value, onChange, multiple = false, label, compact = false }) {
  const selected = multiple ? value || [] : value ? [value] : [];
  return (
    <div className={`cr-rg-options ${compact ? "is-compact" : ""}`} role="group" aria-label={label}>
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <button key={o.id} type="button" className={`cr-rg-option ${on ? "is-on" : ""}`} aria-pressed={on}
            onClick={() => onChange(multiple ? toggleInList(selected, o.id) : on ? "" : o.id)}>
            <span className="cr-rg-option-title">{on && <Check size={13} aria-hidden="true" />} {o.label}</span>
            {o.hint && <span className="cr-rg-option-hint">{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

function ChannelCard({ channel, matches, selected, onToggle, compact = false }) {
  const [open, setOpen] = useState(!compact);
  return (
    <div className={`cr-rg-channel ${selected ? "is-on" : ""}`}>
      <div className="cr-rg-channel-head">
        <span className="cr-rg-channel-icon"><ChannelIcon channel={channel} /></span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <p className="cr-rg-channel-name">{channel.name}</p>
          <p className="cr-rg-channel-what">{channel.what}</p>
        </div>
        {onToggle && (
          <button type="button" className={`cr-btn ${selected ? "primary" : ""}`} style={{ flexShrink: 0 }} aria-pressed={selected} aria-label={`${selected ? "Tirar" : "Usar"} ${channel.name}`} onClick={onToggle}>
            {selected ? <><Check size={13} /> Escolhido</> : <><Plus size={13} /> Usar</>}
          </button>
        )}
      </div>
      {matches?.length > 0 && <p className="cr-rg-channel-match">Indicado para: {matches.map((a) => a.label).join(", ")}</p>}
      {!matches?.length && <div className="cr-rg-chips">
        {channel.bestFor.map((id) => <span key={id} className="cr-chip">{AUDIENCES.find((a) => a.id === id)?.label}</span>)}
      </div>}
      {compact && <button type="button" className="cr-rg-more" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "menos detalhes" : "quando usar, prós e cuidados"}</button>}
      {open && (
        <dl className="cr-rg-channel-facts">
          <div><dt>Quando</dt><dd>{channel.when}</dd></div>
          <div><dt>Prós</dt><dd>{channel.pros}</dd></div>
          <div><dt>Cuidados</dt><dd>{channel.cautions}</dd></div>
        </dl>
      )}
    </div>
  );
}

function CommsTip({ children }) {
  return <div className="cr-rule-box cr-rg-tip"><Lightbulb size={15} aria-hidden="true" /><div>{children}</div></div>;
}

function CommsPlanEditor({ plan, onChange, onClose }) {
  const [step, setStep] = useState(0);
  const [confirmSuggest, setConfirmSuggest] = useState(false);
  const [newTouch, setNewTouch] = useState({ when: "", title: "", channel: "" });
  const set = (patch) => onChange({ ...plan, ...patch });
  const progress = planProgress(plan);
  const current = PLAN_STEPS[step];
  const info = STEP_INFO[current.id];
  const recs = recommendChannels(plan.audiences);
  const toggleChannel = (id) => set({ channels: toggleInList(plan.channels, id) });
  const applySuggestion = () => set({ touchpoints: suggestRegua({ porte: plan.porte, days: plan.days, channels: plan.channels }, { newId: uid }) });
  const updateTouch = (id, patch) => set({ touchpoints: plan.touchpoints.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const addTouch = () => {
    if (!newTouch.title.trim() || !newTouch.when.trim()) return;
    set({ touchpoints: sortTouchpoints([...plan.touchpoints, { id: uid(), when: newTouch.when.trim(), title: newTouch.title.trim(), channel: newTouch.channel || plan.channels[0] || "email", audience: "", status: "a fazer", notes: "" }]) });
    setNewTouch({ when: "", title: "", channel: newTouch.channel });
  };
  const channelOptions = [...plan.channels, ...CHANNELS.map((c) => c.id).filter((id) => !plan.channels.includes(id))];
  return (
    <Modal title={plan.name || "Nova régua"} onClose={onClose}>
      <div className="cr-card cr-rg-event">
        <div className="cr-field" style={{ flex: "2 1 220px" }}><label className="cr-label">Evento</label>
          <input className="cr-input" aria-label="Evento" value={plan.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Feira de Contabilidade 2027" /></div>
        <div className="cr-field" style={{ flex: "1 1 140px" }}><label className="cr-label">Data</label>
          <input className="cr-input" aria-label="Data do evento" type="date" value={plan.date} onChange={(e) => set({ date: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: "1 1 240px" }}><label className="cr-label">Porte</label>
          <div className="cr-rg-seg" role="group" aria-label="Porte do evento">
            {PORTES.map(([id, label]) => <button key={id} type="button" className={plan.porte === id ? "is-on" : ""} aria-pressed={plan.porte === id} onClick={() => set({ porte: id })}>{label}</button>)}
          </div></div>
        <div className="cr-field" style={{ flex: "0 1 110px" }}><label className="cr-label">Dias</label>
          <input className="cr-input" aria-label="Dias" type="number" min="1" max="10" value={plan.days} onChange={(e) => set({ days: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} /></div>
      </div>

      <div className="cr-rg-progress"><div style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
      <div className="cr-rg-steps" role="tablist" aria-label="Passos da régua">
        {progress.steps.map((s, i) => (
          <button key={s.id} type="button" role="tab" aria-selected={i === step} className={`cr-rg-step ${i === step ? "is-active" : ""} ${s.done ? "is-done" : ""}`} onClick={() => setStep(i)}>
            <span className="cr-rg-step-num">{s.done ? <Check size={12} /> : i + 1}</span>{s.label}
          </button>
        ))}
      </div>

      <div className="cr-card cr-rg-body">
        <p className="cr-label" style={{ margin: 0 }}>Passo {step + 1} de {PLAN_STEPS.length}</p>
        <h2 className="cr-serif" style={{ margin: "2px 0 8px", fontSize: 22 }}>{info.title}</h2>
        <CommsTip>{info.text}</CommsTip>

        {current.id === "mensagem" && (
          <>
            <p className="cr-ward-label">Objetivo principal</p>
            <OptionCards compact label="Objetivo principal" options={OBJECTIVES} value={plan.objective} onChange={(objective) => set({ objective })} />
            <div className="cr-field"><label className="cr-ward-label">Mensagem central</label>
              <textarea className="cr-textarea" aria-label="Mensagem central" value={plan.message} onChange={(e) => set({ message: e.target.value })} placeholder="Ex.: Em 2 dias, tudo o que o contador precisa saber para 2027." /></div>
            <div className="cr-field"><label className="cr-ward-label">Por que ir? (a promessa)</label>
              <input className="cr-input" aria-label="Por que ir" value={plan.promise} onChange={(e) => set({ promise: e.target.value })} placeholder="Ex.: conteúdo prático, networking e novidades em primeira mão" /></div>
            <div className="cr-field"><label className="cr-ward-label">Chamada para ação (CTA)</label>
              <input className="cr-input" aria-label="Chamada para ação" value={plan.cta} onChange={(e) => set({ cta: e.target.value })} placeholder="Ex.: Garanta sua vaga" /></div>
          </>
        )}

        {current.id === "publico" && (
          <>
            <p className="cr-ward-label">Para quem é (pode escolher vários)</p>
            <WardrobeChips label="Públicos" multiple options={AUDIENCES.map((a) => a.label)} value={plan.audiences.map((id) => AUDIENCES.find((a) => a.id === id)?.label).filter(Boolean)}
              onChange={(labels) => set({ audiences: AUDIENCES.filter((a) => labels.includes(a.label)).map((a) => a.id) })} />
            <div className="cr-field" style={{ marginTop: 12 }}><label className="cr-ward-label">Quem é esse público?</label>
              <textarea className="cr-textarea" aria-label="Quem é esse público" value={plan.audienceNotes} onChange={(e) => set({ audienceNotes: e.target.value })} placeholder="Cargo, o que valoriza, dores, o que faria a pessoa ir" /></div>
          </>
        )}

        {current.id === "tom" && (
          <>
            <OptionCards label="Tom de voz" multiple options={TONES} value={plan.tones} onChange={(tones) => set({ tones })} />
            <div className="cr-rg-two">
              <div className="cr-field"><label className="cr-ward-label">Palavras e expressões que usamos</label>
                <textarea className="cr-textarea" aria-label="Palavras que usamos" value={plan.wordsUse} onChange={(e) => set({ wordsUse: e.target.value })} /></div>
              <div className="cr-field"><label className="cr-ward-label">Palavras que evitamos</label>
                <textarea className="cr-textarea" aria-label="Palavras que evitamos" value={plan.wordsAvoid} onChange={(e) => set({ wordsAvoid: e.target.value })} /></div>
            </div>
          </>
        )}

        {current.id === "canais" && (
          <>
            <details className="cr-rg-details"><summary>Como escolher o melhor canal</summary><ul>{CHANNEL_TIPS.map((t) => <li key={t}>{t}</li>)}</ul></details>
            <p className="cr-ward-label">Recomendados para o seu público</p>
            {recs.length === 0 && <p className="cr-sub" style={{ marginTop: 0 }}>Escolha o público no passo 2 para ver as recomendações.</p>}
            <div className="cr-rg-channels">
              {recs.map(({ channel, matches }) => <ChannelCard key={channel.id} compact channel={channel} matches={matches} selected={plan.channels.includes(channel.id)} onToggle={() => toggleChannel(channel.id)} />)}
            </div>
            {recs.length < CHANNELS.length && <p className="cr-ward-label" style={{ marginTop: 16 }}>{recs.length ? "Outros canais" : "Todos os canais"}</p>}
            <div className="cr-rg-channels">
              {CHANNELS.filter((c) => !recs.some((r) => r.channel.id === c.id)).map((c) => <ChannelCard key={c.id} compact channel={c} selected={plan.channels.includes(c.id)} onToggle={() => toggleChannel(c.id)} />)}
            </div>
          </>
        )}

        {current.id === "regua" && (
          <>
            <div className="cr-row" style={{ flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
              <button type="button" className="cr-btn primary" onClick={() => (plan.touchpoints.length ? setConfirmSuggest(true) : applySuggestion())}><Sparkles size={14} /> Sugerir régua</button>
              <span className="cr-sub" style={{ margin: 0, fontSize: 12.5 }}>Monta pelo porte ({PORTES.find(([id]) => id === plan.porte)?.[1].toLowerCase()}), pelos dias e pelos canais escolhidos. Depois é só ajustar.</span>
            </div>
            {plan.touchpoints.length === 0 && <p className="cr-empty">Nenhuma peça ainda. Toque em "Sugerir régua" ou adicione abaixo.</p>}
            {PHASES.map(([phase, label]) => {
              const list = sortTouchpoints(plan.touchpoints).filter((t) => phaseOf(t.when) === phase);
              if (!list.length) return null;
              return (
                <div key={phase} className="cr-rg-phase">
                  <p className="cr-rg-phase-title">{label}</p>
                  {list.map((t) => (
                    <div key={t.id} className="cr-rg-touch">
                      <span className="cr-rg-when">{t.when}</span>
                      <div className="cr-rg-touch-main">
                        <input className="cr-input" aria-label="Peça" value={t.title} onChange={(e) => updateTouch(t.id, { title: e.target.value })} />
                        <div className="cr-row" style={{ gap: 6, flexWrap: "wrap" }}>
                          <select className="cr-select" aria-label="Canal" value={t.channel} onChange={(e) => updateTouch(t.id, { channel: e.target.value })} style={{ flex: "1 1 160px", width: "auto" }}>
                            {channelOptions.map((id) => <option key={id} value={id}>{channelById(id)?.name || id}</option>)}
                          </select>
                          <button type="button" className="cr-chip cr-chip-btn" style={TOUCH_STATUS_STYLE[t.status]} title="Toque para mudar o status"
                            onClick={() => updateTouch(t.id, { status: TOUCHPOINT_STATUSES[(TOUCHPOINT_STATUSES.indexOf(t.status) + 1) % TOUCHPOINT_STATUSES.length] })}>{t.status}</button>
                          <button type="button" className="cr-btn ghost danger" aria-label="Tirar peça da régua" onClick={() => set({ touchpoints: plan.touchpoints.filter((x) => x.id !== t.id) })}><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
            <div className="cr-rg-add">
              <input className="cr-input" style={{ flex: "0 1 110px" }} aria-label="Quando" placeholder="D-7, Dia 1, D+1" value={newTouch.when} onChange={(e) => setNewTouch({ ...newTouch, when: e.target.value })} />
              <input className="cr-input" style={{ flex: "2 1 200px" }} aria-label="Nova peça" placeholder="Peça (ex.: Lembrete do sorteio)" value={newTouch.title} onChange={(e) => setNewTouch({ ...newTouch, title: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") addTouch(); }} />
              <select className="cr-select" style={{ flex: "1 1 150px", width: "auto" }} aria-label="Canal da nova peça" value={newTouch.channel} onChange={(e) => setNewTouch({ ...newTouch, channel: e.target.value })}>
                <option value="">Canal…</option>
                {channelOptions.map((id) => <option key={id} value={id}>{channelById(id)?.name || id}</option>)}
              </select>
              <button type="button" className="cr-btn" disabled={!newTouch.title.trim() || !newTouch.when.trim()} onClick={addTouch}><Plus size={14} /> Adicionar</button>
            </div>
          </>
        )}

        {current.id === "metricas" && (
          <>
            <OptionCards label="Métricas" multiple options={KPIS} value={plan.kpis} onChange={(kpis) => set({ kpis })} />
            <div className="cr-field" style={{ marginTop: 12 }}><label className="cr-ward-label">Metas</label>
              <textarea className="cr-textarea" aria-label="Metas" value={plan.goals} onChange={(e) => set({ goals: e.target.value })} placeholder="Ex.: 300 inscritos, 60% de presença, 40% de abertura no e-mail" /></div>
          </>
        )}

        <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 18 }}>
          <button type="button" className="cr-btn" disabled={step === 0} onClick={() => setStep(step - 1)}><ChevronLeft size={14} /> Anterior</button>
          {step < PLAN_STEPS.length - 1
            ? <button type="button" className="cr-btn primary" onClick={() => setStep(step + 1)}>Próximo <ChevronRight size={14} /></button>
            : <button type="button" className="cr-btn primary" onClick={onClose}><Check size={14} /> Concluir</button>}
        </div>
      </div>
      {confirmSuggest && <ConfirmModal title="Trocar a régua pela sugestão?" message="As peças que você já colocou saem e entra a régua sugerida."
        confirmLabel="Trocar" onCancel={() => setConfirmSuggest(false)} onConfirm={() => { applySuggestion(); setConfirmSuggest(false); }} />}
    </Modal>
  );
}

function CommsPlans({ hub, save }) {
  const plans = hub.commsPlans;
  const [openId, setOpenId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const open = plans.find((p) => p.id === openId) || null;
  const create = () => { const plan = newCommsPlan({ id: uid() }); save({ commsPlans: [plan, ...plans] }); setOpenId(plan.id); };
  const update = (plan) => save({ commsPlans: plans.map((p) => (p.id === plan.id ? plan : p)) });
  return (
    <div>
      {plans.length === 0 ? (
        <div className="cr-card cr-rg-hero">
          <Route size={26} aria-hidden="true" />
          <h2 className="cr-serif">Monte a régua de comunicação de cada evento</h2>
          <p className="cr-sub">Um passo a passo para decidir o que comunicar, para quem, como e quando.</p>
          <ol className="cr-rg-hero-steps">
            {PLAN_STEPS.map((s, i) => <li key={s.id}><span className="cr-rg-step-num">{i + 1}</span><strong>{STEP_INFO[s.id].title}</strong><span>{STEP_INFO[s.id].text}</span></li>)}
          </ol>
          <button type="button" className="cr-btn primary" onClick={create}><Plus size={14} /> Criar minha primeira régua</button>
        </div>
      ) : (
        <>
          <div className="cr-row" style={{ justifyContent: "flex-end", marginBottom: 10 }}>
            <button type="button" className="cr-btn primary" onClick={create}><Plus size={14} /> Nova régua</button>
          </div>
          <div className="cr-comms-grid">
            {plans.map((p) => {
              const pr = planProgress(p);
              return (
                <div key={p.id} className="cr-card cr-rg-plan">
                  <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ minWidth: 0 }}>
                      <h3 className="cr-career-plan-title" style={{ marginTop: 0 }}>{p.name || "Régua sem nome"}</h3>
                      <div className="cr-rg-chips">
                        {p.date && <span className="cr-chip">{fmtDateBR(p.date)}</span>}
                        <span className="cr-chip">Porte {PORTES.find(([id]) => id === p.porte)?.[1].toLowerCase()}</span>
                        {p.days > 1 && <span className="cr-chip">{p.days} dias</span>}
                        {p.touchpoints.length > 0 && <span className="cr-chip">{p.touchpoints.length} peças · {p.touchpoints.filter((t) => t.status === "enviada").length} enviadas</span>}
                      </div>
                    </div>
                    <button className="cr-btn ghost danger" aria-label={`Excluir ${p.name || "régua"}`} onClick={() => setDeleting(p)}><Trash2 size={14} /></button>
                  </div>
                  <div className="cr-rg-progress" style={{ margin: "12px 0 6px" }}><div style={{ width: `${(pr.done / pr.total) * 100}%` }} /></div>
                  <p className="cr-sub" style={{ margin: "0 0 10px", fontSize: 12.5 }}>{pr.done} de {pr.total} passos · {pr.steps.filter((s) => !s.done).map((s) => s.label).slice(0, 2).join(", ") || "tudo definido"}{pr.done < pr.total ? " pendente" + (pr.total - pr.done > 1 ? "s" : "") : ""}</p>
                  {p.message && <p className="cr-career-text" style={{ marginTop: 0 }}>“{p.message}”</p>}
                  <button type="button" className="cr-btn" onClick={() => setOpenId(p.id)}>Abrir régua <ChevronRight size={14} /></button>
                </div>
              );
            })}
          </div>
        </>
      )}
      {open && <CommsPlanEditor plan={open} onChange={update} onClose={() => setOpenId(null)} />}
      {deleting && <ConfirmModal title="Excluir régua?" message={`"${deleting.name || "Régua sem nome"}" e todas as peças dela saem do app.`}
        onCancel={() => setDeleting(null)} onConfirm={() => { save({ commsPlans: plans.filter((p) => p.id !== deleting.id) }); setDeleting(null); }} />}
    </div>
  );
}

function CommsChannelGuide() {
  const [audiences, setAudiences] = useState([]);
  const recs = recommendChannels(audiences);
  const list = audiences.length ? recs : CHANNELS.map((channel) => ({ channel, matches: [] }));
  return (
    <div>
      <div className="cr-card cr-rg-guide-top">
        <h2 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 20 }}>Como escolher o melhor canal</h2>
        <ol className="cr-rg-tips">{CHANNEL_TIPS.map((t) => <li key={t}>{t}</li>)}</ol>
        <p className="cr-ward-label" style={{ marginTop: 14 }}>Para qual público? (mostra os canais indicados)</p>
        <WardrobeChips label="Filtrar por público" multiple options={AUDIENCES.map((a) => a.label)} value={audiences.map((id) => AUDIENCES.find((a) => a.id === id)?.label)}
          onChange={(labels) => setAudiences(AUDIENCES.filter((a) => labels.includes(a.label)).map((a) => a.id))} />
      </div>
      <p className="cr-sub">{audiences.length ? `${list.length} canais indicados, do mais para o menos indicado` : `Todos os ${CHANNELS.length} canais`}</p>
      <div className="cr-rg-channels is-guide">
        {list.map(({ channel, matches }) => <ChannelCard key={channel.id} channel={channel} matches={matches} />)}
      </div>
    </div>
  );
}

const COMMS_TABS = [["reguas", "Minhas réguas", Route], ["canais", "Guia de canais", Megaphone], ["caderno", "Meu caderno", BookOpen]];
function CareerComms({ hub, save }) {
  const [tab, setTabState] = useState(() => { try { return localStorage.getItem("central:comms-tab") || "reguas"; } catch { return "reguas"; } });
  const setTab = (id) => { setTabState(id); try { localStorage.setItem("central:comms-tab", id); } catch { /* sem armazenamento local */ } };
  return (
    <div>
      <div className="cr-rg-seg is-tabs" role="tablist" aria-label="Comunicação de eventos">
        {COMMS_TABS.map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}><Icon size={14} aria-hidden="true" /> {label}</button>
        ))}
      </div>
      {tab === "reguas" && <CommsPlans hub={hub} save={save} />}
      {tab === "canais" && <CommsChannelGuide />}
      {tab === "caderno" && <CommsNotebook hub={hub} save={save} />}
    </div>
  );
}

const CAREER_TABS = [["planos", "Planos"], ["oportunidades", "Oportunidades"], ["playbook", "Playbook Profissional"]];
const EVENT_PLAYBOOK_TABS = [["checklists", "Checklists de eventos", ListChecks], ["comunicacao", "Comunicação de eventos", Megaphone]];

// Playbook Profissional → Playbook de eventos (checklists e comunicação de eventos).
function CareerPlaybook({ hub, save }) {
  const [tab, setTabState] = useState(() => { try { const v = localStorage.getItem("central:playbook-tab"); return v === "comunicacao" ? v : "checklists"; } catch { return "checklists"; } });
  const setTab = (id) => { setTabState(id); try { localStorage.setItem("central:playbook-tab", id); } catch { /* sem armazenamento local */ } };
  return (
    <div>
      <div className="cr-playbook-head">
        <span className="cr-rg-channel-icon"><Sparkles size={16} aria-hidden="true" /></span>
        <div>
          <h2 className="cr-serif" style={{ margin: 0, fontSize: 22 }}>Playbook de eventos</h2>
          <p className="cr-sub" style={{ margin: "2px 0 0" }}>Tudo o que você sabe para fazer um evento do começo ao fim.</p>
        </div>
      </div>
      <div className="cr-tabbar" role="tablist" aria-label="Playbook de eventos" style={{ margin: "12px 0 16px", flexWrap: "wrap" }}>
        {EVENT_PLAYBOOK_TABS.map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`cr-tabbtn ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>
            <Icon size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
      {tab === "checklists" && <CareerChecklists hub={hub} save={save} />}
      {tab === "comunicacao" && <CareerComms hub={hub} save={save} />}
    </div>
  );
}

// Registros saíram da tela a pedido; os dados antigos (career) continuam guardados.
function CareerView({ careerHub, setCareerHub }) {
  const hub = useMemo(() => normalizeCareerHub(careerHub), [careerHub]);
  const saveHub = (patch) => setCareerHub({ ...hub, ...patch });
  // abas antigas (checklists, comunicação, registros) abrem o Playbook Profissional
  const [section, setSectionState] = useState(() => { try { const v = localStorage.getItem("central:career-tab") || "planos"; return ["planos", "oportunidades"].includes(v) ? v : "playbook"; } catch { return "planos"; } });
  const setSection = (id) => { setSectionState(id); try { localStorage.setItem("central:career-tab", id); } catch { /* sem armazenamento local */ } };
  const [planFilter, setPlanFilter] = useState("");

  return (
    <div>
      <h1 className="cr-h1 cr-serif">Carreira</h1>
      <CareerDriveButton hub={hub} save={saveHub} />
      <p className="cr-sub">Planos, oportunidades e seu Playbook Profissional.</p>
      <div className="cr-tabbar" style={{ margin: "10px 0 16px", flexWrap: "wrap" }}>
        {CAREER_TABS.map(([id, label]) => <button key={id} className={`cr-tabbtn ${section === id ? "active" : ""}`} onClick={() => setSection(id)}>{label}</button>)}
      </div>
      {section === "planos" && <CareerPlans hub={hub} save={saveHub} onShowOpportunities={(id) => { setPlanFilter(id); setSection("oportunidades"); }} />}
      {section === "oportunidades" && <CareerOpportunities hub={hub} save={saveHub} planFilter={planFilter} setPlanFilter={setPlanFilter} />}
      {section === "playbook" && <CareerPlaybook hub={hub} save={saveHub} />}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* ROTINAS                                                                 */
/* ---------------------------------------------------------------------- */

const WEEKDAY_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const WEEKDAY_NAMES = [["segunda", 0], ["terça", 1], ["terca", 1], ["quarta", 2], ["quinta", 3], ["sexta", 4], ["sábado", 5], ["sabado", 5], ["domingo", 6]];

// Em quais dias da semana (0 = segunda ... 6 = domingo) a etapa acontece.
// Usa os dias marcados; se não houver, tenta entender pelo texto ("Segunda: ..." ou "dias úteis").
function stepDays(step) {
  if (Array.isArray(step.days) && step.days.length) return step.days;
  const text = (step.text || "").toLowerCase();
  const hit = WEEKDAY_NAMES.find(([n]) => text.startsWith(n));
  if (hit) return [hit[1]];
  const tm = (step.time || "").toLowerCase();
  if (tm.includes("dias úteis") || tm.includes("dias uteis")) return [0, 1, 2, 3, 4];
  if (tm.includes("alternados")) return [0, 2, 4];
  return [0, 1, 2, 3, 4, 5, 6];
}

function stepLabel(step) {
  const text = step.text || "";
  const hasDayPrefix = WEEKDAY_NAMES.some(([n]) => text.toLowerCase().startsWith(n)) && text.includes(":");
  return hasDayPrefix ? text.replace(/^[^:]+:\s*/, "") : text;
}

/* ---------------------------------------------------------------------- */
/* GOOGLE AGENDA: o que está realmente agendado                            */
/* ---------------------------------------------------------------------- */

const GCAL_BLUE = "#3F6C9E";


function gcalDayOf(s) { return (s || "").slice(0, 10); }
function gcalTimeOf(s) { return (s || "").length > 10 ? s.slice(11, 16) : ""; }
function fmtCalendarDate(dateStr) {
  const year = dateStr.slice(0, 4);
  return year === String(new Date().getFullYear()) ? fmtDateShort(dateStr) : `${fmtDateShort(dateStr)}/${year}`;
}

// eventos que caem num dia (dia inteiro: o fim do Google é exclusivo)
function gcalOnDay(events, day) {
  return events.filter((e) => {
    if (e.ad) return day >= gcalDayOf(e.s) && day < (gcalDayOf(e.e) || addDays(gcalDayOf(e.s), 1));
    return gcalDayOf(e.s) === day;
  }).sort((a, b) => (a.ad === b.ad ? (a.s || "").localeCompare(b.s || "") : a.ad ? -1 : 1));
}

async function callCalendarFunction(payload) {
  const { data, error } = await getSupabase().functions.invoke("google-calendar", { body: payload });
  if (error) {
    let responseBody = null;
    if (error.context instanceof Response) {
      try { responseBody = await error.context.clone().json(); } catch { responseBody = null; }
    }
    const failure = new Error(responseBody?.error || error.message || "Não foi possível acessar sua agenda Google.");
    failure.missing = responseBody?.missing === true;
    throw failure;
  }
  return data;
}

function parseCalendarIcs(ics) {
  const events = parseICS(ics);
  if (ics.includes("BEGIN:VEVENT") && events.length === 0) {
    throw new Error("Não foi possível interpretar os eventos do link .ics.");
  }
  const name = ics.match(/^X-WR-CALNAME:(.+)$/m)?.[1]?.trim() || "";
  return { events, name, updatedAt: new Date().toISOString() };
}

// Salva o link secreto no Supabase (tabela calendar_links, só acessível pela Edge Function)
// e devolve o id do registro e os eventos. O navegador não guarda o link depois disso.
async function saveCalendarLink(icsUrl) {
  const data = await callCalendarFunction({ action: "add-link", icsUrl });
  if (typeof data?.ics !== "string" || typeof data?.id !== "string") {
    throw new Error("A resposta ao salvar o link da agenda está inválida.");
  }
  return { linkId: data.id, existing: data.existing === true, ...parseCalendarIcs(data.ics) };
}

async function fetchCalendarLink(linkId) {
  const data = await callCalendarFunction({ action: "fetch-link", linkId });
  if (typeof data?.ics !== "string") throw new Error("A resposta do link .ics está inválida.");
  return parseCalendarIcs(data.ics);
}

async function removeCalendarLink(linkId) {
  await callCalendarFunction({ action: "remove-link", linkId });
}

const GCAL_COLORS = ["#3F6C9E", "#7A1712", "#3E9A5A", "#B4781F", "#6E4FA3", "#1F8A8A", "#C2477A", "#5C6B73"];
const GCAL_MAX_CALENDARS = 30;
const EMPTY_GCAL = { calendars: [], updatedAt: "" };

function makeCalendar(partial, index) {
  return {
    id: uid(),
    name: "Agenda",
    color: GCAL_COLORS[index % GCAL_COLORS.length],
    linkId: "",
    enabled: true,
    events: [],
    updatedAt: "",
    lastError: "",
    ...partial,
  };
}

// Só existe o fluxo de link secreto. Converte formatos antigos e descarta o que veio de
// conexão OAuth ou arquivo .ics. Agendas com `icsUrl` (link guardado dentro dos dados) são
// migradas para o servidor na próxima atualização.
function normalizeGcal(saved) {
  if (saved && Array.isArray(saved.calendars)) {
    const calendars = saved.calendars
      .filter((c) => c && c.kind !== "google" && c.kind !== "file" && (c.linkId || c.icsUrl))
      .map((c, i) => {
        const { kind: _kind, reconnect: _reconnect, ...rest } = c;
        return makeCalendar(rest, i);
      });
    return { ...saved, calendars };
  }
  if (saved && saved.source === "ics-link" && saved.icsUrl) {
    return {
      calendars: [makeCalendar({
        name: "Agenda principal", icsUrl: saved.icsUrl, events: saved.events || [],
        updatedAt: saved.updatedAt || "", lastError: saved.lastError || "",
      }, 0)],
      updatedAt: saved.updatedAt || "",
    };
  }
  return { ...EMPTY_GCAL, calendars: [] };
}

function canRefreshCalendar(cal) {
  return !!cal.icsUrl || (!!cal.enabled && !!cal.linkId);
}

async function refreshCalendar(cal) {
  try {
    if (cal.linkId) {
      const result = await fetchCalendarLink(cal.linkId);
      return { ...cal, name: cal.name || result.name || "Agenda", events: result.events, updatedAt: result.updatedAt, lastError: "" };
    }
    if (cal.icsUrl) {
      const { icsUrl, ...rest } = cal;
      const result = await saveCalendarLink(icsUrl);
      return { ...rest, linkId: result.linkId, name: cal.name || result.name || "Agenda", events: result.events, updatedAt: result.updatedAt, lastError: "" };
    }
    return cal;
  } catch (error) {
    return {
      ...cal,
      lastError: error?.missing
        ? "Este link não está mais salvo no servidor. Remova a agenda e adicione o link de novo."
        : error instanceof Error ? error.message : "Não foi possível atualizar esta agenda.",
    };
  }
}

function latestStamp(calendars, fallback = "") {
  const stamps = calendars.map((c) => c.updatedAt).filter(Boolean).sort();
  return stamps.length ? stamps[stamps.length - 1] : fallback;
}

// Atualiza todas em paralelo; a falha de uma não impede as outras.
async function refreshAllCalendars(gcal) {
  const calendars = await Promise.all(gcal.calendars.map((c) => (canRefreshCalendar(c) ? refreshCalendar(c) : c)));
  return { ...gcal, calendars, updatedAt: latestStamp(calendars, gcal.updatedAt || "") };
}

// Junta os eventos das agendas ativas, marcando cada um com a agenda de origem.
function gcalMergedEvents(gcal) {
  return (gcal.calendars || []).filter((c) => c.enabled).flatMap((c) =>
    (c.events || []).map((e) => ({ ...e, id: `${c.id}:${e.id}`, calId: c.id, calName: c.name, color: c.color })));
}

function GoogleAgendaView({ gcal, setGcal, dashboardMode = false }) {
  const [mode, setMode] = useState("mes");
  const [offset, setOffset] = useState(0);
  const [showBreaks, setShowBreaks] = useState(false);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(null);
  const [connect, setConnect] = useState(false);
  const [dayOpen, setDayOpen] = useState(null);
  const today = useToday();

  const merged = gcalMergedEvents(gcal);
  const all = merged.filter((e) => (dashboardMode || showBreaks || e.t.trim().toLowerCase() !== "pausa")
    && (!query || e.t.toLowerCase().includes(query.toLowerCase())));

  const evChip = (e) => (
    <div key={e.id} onClick={(ev) => { ev.stopPropagation(); setDetail(e); }} title={e.t}
      style={{ cursor: "pointer", fontSize: 11.5, padding: "2px 6px", borderRadius: 6, marginBottom: 3, background: `${e.color}22`, borderLeft: `3px solid ${e.color}`, color: "#211D1A", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
      {!e.ad && <strong>{gcalTimeOf(e.s)} </strong>}{e.t}
    </div>
  );

  let body;
  let rangeLabel = "";
  if (mode === "mes") {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset);
    const ym = gcalDateStr(d).slice(0, 7);
    rangeLabel = monthLabel(ym);
    const gridStart = startOfWeek(ym + "-01");
    const cells = [];
    for (let i = 0; i < 42; i++) cells.push(addDays(gridStart, i));
    body = (
      <div style={{ overflowX: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(110px, 1fr))", gap: 6, minWidth: 780 }}>
          {WEEKDAY_LABELS.map((l) => <div key={l} className="cr-label" style={{ textAlign: "center", margin: 0 }}>{l}</div>)}
          {cells.map((day) => {
            const evs = gcalOnDay(all, day);
            const inMonth = day.slice(0, 7) === ym;
            const timing = day < today ? "past" : day === today ? "today" : "future";
            return (
              <div key={day} onClick={() => setDayOpen(day)} className={`cr-card cr-cal-day is-${timing} ${inMonth ? "" : "is-outside"}`}
                aria-current={timing === "today" ? "date" : undefined}>
                <div className="cr-cal-daynum">{Number(day.slice(8))}</div>
                {evs.slice(0, 3).map(evChip)}
                {evs.length > 3 && <div className="cr-sub" style={{ margin: 0, fontSize: 11 }}>+{evs.length - 3} mais</div>}
              </div>
            );
          })}
        </div>
      </div>
    );
  } else if (mode === "semana") {
    const start = startOfWeek(addDays(today, offset * 7));
    rangeLabel = `${fmtCalendarDate(start)} a ${fmtCalendarDate(addDays(start, 6))}`;
    body = (
      <div style={{ overflowX: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(120px, 1fr))", gap: 8, minWidth: 840 }}>
          {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((day, i) => (
            <div key={day} className={`cr-card cr-cal-day is-${day < today ? "past" : day === today ? "today" : "future"}`} style={{ padding: 8, minHeight: 220 }}>
              <p className="cr-serif" style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600 }}>{WEEKDAY_LABELS[i]} {fmtDateShort(day)}</p>
              {gcalOnDay(all, day).map(evChip)}
              {gcalOnDay(all, day).length === 0 && <p className="cr-sub" style={{ margin: 0, fontSize: 11.5 }}>livre</p>}
            </div>
          ))}
        </div>
      </div>
    );
  } else {
    const upcoming = all.filter((e) => (
      e.ad ? gcalDayOf(e.e) > today : gcalDayOf(e.s) >= today
    )).sort((a, b) => a.s.localeCompare(b.s));
    rangeLabel = "próximos eventos";
    const months = [];
    upcoming.forEach((e) => {
      const ym = gcalDayOf(e.s).slice(0, 7);
      let g = months.find((m) => m.ym === ym);
      if (!g) { g = { ym, items: [] }; months.push(g); }
      g.items.push(e);
    });
    body = (
      <div>
        {months.length === 0 && <p className="cr-empty">
          {all.length
            ? `A agenda foi carregada com ${all.length} evento(s), mas não há eventos futuros no período consultado.`
            : "Nenhum evento futuro por enquanto. Use \"Gerenciar agendas\" para adicionar seus links."}
        </p>}
        {months.map((m) => (
          <div key={m.ym}>
            <SectionTitle title={monthLabel(m.ym)} count={`${m.items.length} eventos`} />
            <div className="cr-card">
              {m.items.map((e) => (
                <div className="cr-list-row" key={e.id} style={{ cursor: "pointer" }} onClick={() => setDetail(e)}>
                  <span className="cr-chip" style={{ background: `${e.color}22`, borderLeft: `3px solid ${e.color}`, color: "#211D1A", minWidth: 84, justifyContent: "center" }}>{fmtCalendarDate(gcalDayOf(e.s))}</span>
                  <span className="cr-list-title" style={{ flex: 1 }}>{e.t}{gcal.calendars.length > 1 && <span className="cr-sub" style={{ margin: "0 0 0 8px", fontSize: 11.5, color: e.color }}>{e.calName}</span>}</span>
                  <span className="cr-sub" style={{ margin: 0 }}>{e.ad ? "dia inteiro" : gcalTimeOf(e.s) + (gcalTimeOf(e.e) ? " a " + gcalTimeOf(e.e) : "")}</span>
                  {e.meet && <button className="cr-btn primary" style={{ padding: "3px 10px" }} onClick={(ev) => { ev.stopPropagation(); openExternalLink(e.meet); }}>Meet</button>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const updated = gcal.updatedAt ? new Date(gcal.updatedAt) : null;
  const toggleCalendar = (id) => setGcal({ ...gcal, calendars: gcal.calendars.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)) });
  const dayEvents = dayOpen ? gcalOnDay(all, dayOpen) : [];

  return (
    <div>
      {dashboardMode ? (
        <>
          <div style={{ margin: "0 0 8px" }}>
            <button type="button" onClick={() => openExternalLink("https://calendar.google.com")}
              style={{ border: 0, background: "transparent", padding: 0, color: "var(--ink)", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>
              Abrir no Google Agenda
            </button>
          </div>
          <div className="cr-row" style={{ justifyContent: "center", margin: "8px 0 14px" }}>
            <button className="cr-btn ghost" aria-label="Mês anterior" onClick={() => setOffset(offset - 1)}>←</button>
            <span className="cr-serif" style={{ fontSize: 15, minWidth: 140, textAlign: "center" }}>{rangeLabel}</span>
            <button className="cr-btn ghost" aria-label="Próximo mês" onClick={() => setOffset(offset + 1)}>→</button>
          </div>
        </>
      ) : (
        <>
      <div className="cr-card" style={{ borderLeft: `5px solid ${GCAL_BLUE}`, marginTop: 14 }}>
        <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <p className="cr-serif" style={{ margin: 0, fontSize: 17, color: TITLE_INK, fontWeight: 700 }}><span style={{ color: TITLE_WINE }}>GOOGLE AGENDA:</span> o que realmente está agendado</p>
            <p className="cr-sub" style={{ margin: "2px 0 0" }}>
              {gcal.calendars.length === 0
                ? "Nenhuma agenda conectada ainda. Em \"Gerenciar agendas\", cole os links secretos .ics das suas agendas para ver todas aqui. Esta visão não mistura com as Rotinas."
                : `${gcal.calendars.filter((c) => c.enabled).length} de ${gcal.calendars.length} agenda(s) ativa(s), ${merged.length} evento(s)${updated ? `, atualizado em ${updated.toLocaleDateString("pt-BR")} às ${updated.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : ""}. Esta visão não mistura com as Rotinas.`}
            </p>
            {gcal.calendars.filter((c) => c.lastError).map((c) => (
              <p key={c.id} className="cr-sub" role="alert" style={{ color: "#7A1712", margin: "8px 0 0" }}>{c.name}: {c.lastError} Abra "Gerenciar agendas" para tentar de novo.</p>
            ))}
          </div>
          <div className="cr-row">
            <button className="cr-btn primary" onClick={() => setConnect(true)}>Gerenciar agendas</button>
            <button className="cr-btn" onClick={() => openExternalLink("https://calendar.google.com")}>Abrir Google Agenda</button>
          </div>
        </div>
      </div>

      {gcal.calendars.length > 1 && (
        <div className="cr-row" style={{ margin: "12px 0 0", flexWrap: "wrap", gap: 6 }} aria-label="Filtrar por agenda">
          {gcal.calendars.map((c) => (
            <button key={c.id} type="button" className="cr-chip" aria-pressed={c.enabled} onClick={() => toggleCalendar(c.id)}
              title={c.enabled ? "Clique para esconder esta agenda" : "Clique para mostrar esta agenda"}
              style={{ cursor: "pointer", border: `1px solid ${c.color}`, background: c.enabled ? `${c.color}22` : "transparent", color: "#211D1A", opacity: c.enabled ? 1 : 0.55, textDecoration: c.enabled ? "none" : "line-through" }}>
              <span style={{ color: c.color }}>●</span>&nbsp;{c.name}
            </button>
          ))}
        </div>
      )}
      <div className="cr-row" style={{ margin: "14px 0", alignItems: "center", flexWrap: "wrap" }}>
        <button className={`cr-tabbtn ${mode === "mes" ? "active" : ""}`} onClick={() => { setMode("mes"); setOffset(0); }}>Mês</button>
        <button className={`cr-tabbtn ${mode === "semana" ? "active" : ""}`} onClick={() => { setMode("semana"); setOffset(0); }}>Semana</button>
        <button className={`cr-tabbtn ${mode === "lista" ? "active" : ""}`} onClick={() => { setMode("lista"); setOffset(0); }}>Próximos eventos</button>
        {mode !== "lista" && (
          <>
            <button className="cr-btn ghost" onClick={() => setOffset(offset - 1)}>←</button>
            <span className="cr-serif" style={{ fontSize: 15, minWidth: 140, textAlign: "center" }}>{rangeLabel}</span>
            <button className="cr-btn ghost" onClick={() => setOffset(offset + 1)}>→</button>
            {offset !== 0 && <button className="cr-btn ghost" onClick={() => setOffset(0)}>hoje</button>}
          </>
        )}
        <input className="cr-input" style={{ maxWidth: 200 }} placeholder="Buscar evento…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="cr-chip" style={{ cursor: "pointer" }}>
          <input type="checkbox" checked={showBreaks} onChange={() => setShowBreaks(!showBreaks)} style={{ marginRight: 4 }} /> mostrar "Pausa"
        </label>
      </div>
        </>
      )}

      {body}

      {dayOpen && (
        <Modal size="small" title={`${fmtCalendarDate(dayOpen)}`} onClose={() => setDayOpen(null)}>
          {dayEvents.length === 0 && <p className="cr-empty">Nada agendado neste dia.</p>}
          {dayEvents.map((e) => (
            <div className="cr-list-row" key={e.id} style={{ cursor: "pointer" }} onClick={() => { setDayOpen(null); setDetail(e); }}>
              <span className="cr-chip" style={{ background: `${e.color}22`, borderLeft: `3px solid ${e.color}`, color: "#211D1A" }}>{e.ad ? "dia todo" : gcalTimeOf(e.s)}</span>
              <span className="cr-list-title" style={{ flex: 1 }}>{e.t}{gcal.calendars.length > 1 && <span className="cr-sub" style={{ margin: "0 0 0 8px", fontSize: 11.5, color: e.color }}>{e.calName}</span>}</span>
            </div>
          ))}
        </Modal>
      )}
      {detail && (
        <Modal title={detail.t} onClose={() => setDetail(null)}>
          <p style={{ fontSize: 15 }}><strong>Quando:</strong> {fmtCalendarDate(gcalDayOf(detail.s))}{detail.ad ? " (dia inteiro)" : ` das ${gcalTimeOf(detail.s)} às ${gcalTimeOf(detail.e)}`}</p>
          {detail.calName && <p style={{ fontSize: 15 }}><strong>Agenda:</strong> <span style={{ color: detail.color }}>●</span> {detail.calName}</p>}
          {detail.loc && <p style={{ fontSize: 15 }}><strong>Local:</strong> {detail.loc}</p>}
          <div className="cr-row" style={{ gap: 8 }}>
            {detail.meet && <button className="cr-btn primary" onClick={() => openExternalLink(detail.meet)}><Link2 size={14} /> Entrar na reunião (Meet)</button>}
            {detail.url && <button className="cr-btn primary" onClick={() => openExternalLink(detail.url)}>Abrir no Google Agenda</button>}
          </div>
          <p className="cr-sub" style={{ marginTop: 16 }}>Este evento vem do Google Agenda. Para editar ou excluir, use o próprio Google Agenda e depois atualize aqui.</p>
        </Modal>
      )}
      {connect && <GoogleConnectModal gcal={gcal} setGcal={setGcal} onClose={() => setConnect(false)} />}
    </div>
  );
}

function CalendarRow({ cal, busy, onPatch, onRefresh, onRemove }) {
  const [name, setName] = useState(cal.name);
  useEffect(() => { setName(cal.name); }, [cal.name]);
  const commitName = () => {
    const next = name.trim();
    if (!next) { setName(cal.name); return; }
    if (next !== cal.name) onPatch({ name: next });
  };
  return (
    <div className="cr-card" style={{ marginBottom: 10, borderLeft: `5px solid ${cal.color}`, opacity: cal.enabled ? 1 : 0.7 }}>
      <div className="cr-row" style={{ flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <input className="cr-input" style={{ flex: "1 1 180px", minWidth: 140 }} value={name} aria-label="Nome da agenda"
          onChange={(e) => setName(e.target.value)} onBlur={commitName} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
        <label className="cr-chip" style={{ cursor: "pointer" }}>
          <input type="checkbox" checked={cal.enabled} onChange={() => onPatch({ enabled: !cal.enabled })} style={{ marginRight: 4 }} /> mostrar
        </label>
      </div>
      <div className="cr-row" style={{ gap: 6, margin: "8px 0", flexWrap: "wrap" }} aria-label="Cor da agenda">
        {GCAL_COLORS.map((color) => (
          <button key={color} type="button" onClick={() => onPatch({ color })} aria-label={`Cor ${color}`} aria-pressed={cal.color === color}
            style={{ width: 24, height: 24, borderRadius: 12, background: color, cursor: "pointer", border: cal.color === color ? "3px solid #211D1A" : "2px solid transparent", padding: 0 }} />
        ))}
      </div>
      <p className="cr-sub" style={{ margin: "0 0 8px", fontSize: 12 }}>
        {(cal.events || []).length} evento(s)
        {cal.updatedAt ? `, atualizada em ${new Date(cal.updatedAt).toLocaleDateString("pt-BR")}` : ""}
        {cal.linkId ? ", link salvo no servidor" : ", link ainda não migrado para o servidor"}
      </p>
      {cal.lastError && <p className="cr-sub" role="alert" style={{ color: "#7A1712", margin: "0 0 8px", fontSize: 12.5 }}>{cal.lastError}</p>}
      <div className="cr-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className="cr-btn" disabled={busy} onClick={onRefresh}>Atualizar</button>
        <button className="cr-btn ghost danger" disabled={busy} onClick={onRemove}><Trash2 size={13} /> Remover</button>
      </div>
    </div>
  );
}

function GoogleConnectModal({ gcal, setGcal, onClose }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [bulk, setBulk] = useState("");
  const [removing, setRemoving] = useState(null);
  const calendars = gcal.calendars || [];

  const persist = async (next, okMessage) => {
    const saved = await setGcal({ ...next, updatedAt: latestStamp(next.calendars, next.updatedAt) });
    if (saved === false) { setMsg("A alteração foi feita na tela, mas não foi possível salvar. Confira sua conexão e tente novamente."); return false; }
    if (okMessage) setMsg(okMessage);
    return true;
  };
  const patchCalendar = (id, changes) => persist({ ...gcal, calendars: calendars.map((c) => (c.id === id ? { ...c, ...changes } : c)) });

  const addLinks = async () => {
    const links = Array.from(new Set(bulk.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean)));
    if (!links.length) { setMsg("Cole ao menos um link secreto .ics (um por linha)."); return; }
    if (calendars.length + links.length > GCAL_MAX_CALENDARS) {
      setMsg(`O limite é de ${GCAL_MAX_CALENDARS} agendas. Remova alguma antes de adicionar mais.`); return;
    }
    setBusy(true); setMsg("");
    try {
      const results = await Promise.all(links.map(async (url) => {
        try { return { ok: true, url, data: await saveCalendarLink(url) }; }
        catch (err) { return { ok: false, url, message: err instanceof Error ? err.message : "Falha ao salvar o link." }; }
      }));
      const knownIds = new Set(calendars.map((c) => c.linkId).filter(Boolean));
      const okResults = results.filter((r) => r.ok);
      const duplicated = okResults.filter((r) => knownIds.has(r.data.linkId)).length;
      const added = okResults.filter((r) => !knownIds.has(r.data.linkId)).map((r, i) => makeCalendar({
        name: r.data.name || `Agenda ${calendars.length + i + 1}`, linkId: r.data.linkId,
        events: r.data.events, updatedAt: r.data.updatedAt,
      }, calendars.length + i));
      const failed = results.filter((r) => !r.ok);
      if (added.length && !(await persist({ ...gcal, calendars: [...calendars, ...added] }))) return;
      setBulk(failed.map((f) => f.url).join("\n"));
      const parts = [];
      if (added.length) parts.push(`${added.length} agenda(s) adicionada(s)`);
      if (duplicated) parts.push(`${duplicated} já estava(m) na lista`);
      if (failed.length) parts.push(`${failed.length} falhou(aram): ${failed.map((f) => `…${f.url.slice(-10)} (${f.message})`).join("; ")}`);
      setMsg(parts.join(". ") + ".");
    } finally { setBusy(false); }
  };

  const refreshAll = async () => {
    setBusy(true); setMsg("");
    try {
      const next = await refreshAllCalendars(gcal);
      const failed = next.calendars.filter((c) => c.lastError).length;
      await persist(next, failed ? `Atualizado, mas ${failed} agenda(s) com erro. Veja os detalhes em cada uma.` : "Todas as agendas foram atualizadas.");
    } finally { setBusy(false); }
  };

  const refreshOne = async (cal) => {
    setBusy(true); setMsg("");
    try {
      const updated = await refreshCalendar(cal);
      await persist({ ...gcal, calendars: calendars.map((c) => (c.id === cal.id ? updated : c)) },
        updated.lastError ? "" : `${updated.name} atualizada.`);
    } finally { setBusy(false); }
  };

  const removeCalendar = async (target) => {
    setBusy(true); setMsg("");
    try {
      if (target.linkId) {
        try { await removeCalendarLink(target.linkId); }
        catch (err) {
          if (!err?.missing) { setMsg(`Não foi possível remover o link do servidor: ${err instanceof Error ? err.message : "tente de novo."}`); return; }
        }
      }
      await persist({ ...gcal, calendars: calendars.filter((c) => c.id !== target.id) }, "Agenda removida.");
    } finally { setBusy(false); }
  };

  return (
    <Modal title="Agendas do Google" onClose={onClose}>
      {msg && <div className="cr-card" role="status" style={{ borderColor: GCAL_BLUE, marginBottom: 14 }}><strong>{msg}</strong></div>}

      <h3 className="cr-serif" style={{ fontSize: 17 }}>Suas agendas ({calendars.length})</h3>
      {calendars.length === 0 && <p className="cr-sub">Nenhuma agenda ainda. Cole os links abaixo.</p>}
      {calendars.map((cal) => (
        <CalendarRow key={cal.id} cal={cal} busy={busy}
          onPatch={(changes) => patchCalendar(cal.id, changes)}
          onRefresh={() => refreshOne(cal)}
          onRemove={() => setRemoving(cal)} />
      ))}
      {calendars.length > 0 && (
        <button className="cr-btn primary" disabled={busy} onClick={refreshAll}>{busy ? "Atualizando…" : "Atualizar todas"}</button>
      )}

      <h3 className="cr-serif" style={{ fontSize: 17, marginTop: 26 }}>Adicionar agendas por link secreto</h3>
      <p className="cr-sub">
        No Google Agenda (no computador): Configurações → clique na agenda em "Configurações dos meus calendários" → <strong>Integrar agenda</strong> → copie o <strong>Endereço secreto no formato iCal</strong>.
        Cole um link por linha; o nome de cada agenda é preenchido automaticamente. Os links são salvos no seu Supabase, em uma tabela que o navegador não consegue ler, e não entram nos backups.
      </p>
      <textarea className="cr-input" rows={5} style={{ width: "100%", boxSizing: "border-box" }} value={bulk}
        onChange={(e) => setBulk(e.target.value)} />
      <div className="cr-row" style={{ marginTop: 8 }}>
        <button className="cr-btn primary" disabled={busy} onClick={addLinks}>{busy ? "Salvando…" : "Salvar e adicionar"}</button>
      </div>

      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 20 }}>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>

      {removing && (
        <ConfirmModal title="Remover agenda" confirmLabel="Remover"
          message={`Remover "${removing.name}" da Central? O link será apagado do servidor. Isso não apaga nada no Google Agenda.`}
          onCancel={() => setRemoving(null)}
          onConfirm={() => { const target = removing; setRemoving(null); removeCalendar(target); }} />
      )}
    </Modal>
  );
}

const ROUTINE_CATEGORY_KEYWORDS = [
  ["treino", /academia|alongament|treino|gl[uú]teo|perna|costas|cardio|dan[cç]a|yoga|pilates|muscula|abd[oô]m|flexibilidade|caminhada|corrida|gin[aá]stica|calistenia/i],
  ["trabalho", /trabalho|reuni[aã]o|expediente|escrit[oó]rio|home office/i],
  ["estudos", /estud|curso|\bler\b|leitura|ingl[eê]s|\baula\b|livro|faculdade|est[aá]gio|tcc/i],
  ["autocuidado", /skin ?care|cabelo|beber [aá]gua|banho|descanso|massagem|unha|maquiagem|sono|medita/i],
  ["casa", /casa|limpeza|mercado|faxina|lavar|cozinh/i],
];

// Categoria da etapa: a que você escolheu; se não escolheu, tenta entender pelo nome
function stepCategoryId(step) {
  const list = getList("routineCategory");
  if (step.category && list.some((c) => c.id === step.category)) return step.category;
  const hit = ROUTINE_CATEGORY_KEYWORDS.find(([, re]) => re.test(step.text || ""));
  const id = hit ? hit[0] : "outros";
  if (list.some((c) => c.id === id)) return id;
  return list.some((c) => c.id === "outros") ? "outros" : ((list[0] && list[0].id) || "");
}

function itemColor(key, id) {
  const it = getList(key).find((i) => i.id === id);
  if (it && it.color) return it.color;
  const reg = LIST_REGISTRY[key];
  const d = reg && reg.defaults.find((i) => i.id === id);
  return (d && d.color) || "#8C8177";
}

function readableText(hex) {
  const h = (hex || "#888888").replace("#", "");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170 ? "#3A2A12" : "#FFFFFF";
}

function PriorityChip({ id }) {
  if (!id) return null;
  const color = itemColor("priority", id);
  return <span className="cr-chip" style={{ background: color, color: readableText(color), fontWeight: 600 }}>{listName("priority", id)}</span>;
}

function PrioritySelect({ value, onChange }) {
  const color = value ? itemColor("priority", value) : "";
  return (
    <select className="cr-select" value={value || ""} onChange={(e) => onChange(e.target.value)}
      style={{ maxWidth: 118, padding: "4px 6px", fontSize: 12, background: color || undefined, color: color ? readableText(color) : undefined, fontWeight: color ? 600 : 400 }}>
      <option value="">Prioridade</option>
      {getList("priority").map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
    </select>
  );
}

function toMin(hhmm) { const [h, m] = (hhmm || "0:0").split(":").map(Number); return h * 60 + (m || 0); }
function fromMin(min) { const t = Math.max(0, Math.min(24 * 60 - 1, min)); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; }
function fmtDuration(min) { const h = Math.floor(min / 60), m = min % 60; return h ? (m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`) : `${m}min`; }
function toHHMM(h, m) { return `${String(Math.min(23, Number(h))).padStart(2, "0")}:${m || "00"}`; }

// Início e término: usa os horários preenchidos; nas etapas antigas, lê do texto ("8h-9h")
function stepStartEnd(step) {
  if (step.start) return { start: step.start, end: step.end || "" };
  const toks = [];
  const re = /(\d{1,2})\s*(?:[:h]\s*(\d{2}))?/g;
  let m;
  while ((m = re.exec(step.time || "")) && toks.length < 2) toks.push(toHHMM(m[1], m[2]));
  return { start: toks[0] || "", end: toks[1] || "" };
}
function stepStart(step) { return stepStartEnd(step).start; }
function stepRangeLabel(step) {
  const { start, end } = stepStartEnd(step);
  return start ? (end ? `${start} – ${end}` : start) : "";
}

// Lado a lado quando duas atividades acontecem no mesmo horário
// Usa o fim visual (it.vem, que considera a altura mínima do bloco) para que blocos curtos não se sobreponham.
function layoutLanes(items) {
  items.sort((a, b) => a.sm - b.sm || a.em - b.em);
  const endOf = (it) => Math.max(it.em, it.vem || 0);
  let cluster = [], clusterEnd = -1, laneEnds = [];
  const flush = () => { cluster.forEach((it) => { it.lanes = laneEnds.length || 1; }); cluster = []; laneEnds = []; clusterEnd = -1; };
  items.forEach((it) => {
    if (cluster.length && it.sm >= clusterEnd) flush();
    let lane = laneEnds.findIndex((e) => e <= it.sm);
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(endOf(it)); } else laneEnds[lane] = endOf(it);
    it.lane = lane; cluster.push(it); clusterEnd = Math.max(clusterEnd, endOf(it));
  });
  flush();
}

function RoutinesCalendar({ routines, onEdit, onToggle, onRemoveStep, onOpenDay }) {
  const ctx = useContext(ListsContext);
  const [routineFilter, setRoutineFilter] = useState("todas");
  const [openEvent, setOpenEvent] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const today = useToday();
  const todayIdx = (new Date(`${today}T00:00:00`).getDay() + 6) % 7;
  const weekStart = startOfWeek(today);
  const list = routineFilter === "todas" ? routines : routines.filter((r) => r.id === routineFilter);
  const PX = 2; // pixels por minuto: 10 min já cabem numa linha sem encavalar
  const MIN_BLOCK = 18; // altura mínima do bloco (px): 10 min = 18px + 2px de folga

  const columns = WEEKDAY_LABELS.map((label, day) => {
    const date = addDays(weekStart, day);
    const timed = [], untimed = [];
    list.forEach((r) => (r.steps || []).forEach((s) => {
      if (!stepDays(s).includes(day)) return;
      const { start, end } = stepStartEnd(s);
      const cat = s.category ? stepCategoryId(s) : r.category || stepCategoryId(s);
      if (!start) { untimed.push({ routine: r, step: s, cat, date }); return; }
      const sm = toMin(start);
      let em = end ? toMin(end) : sm + 60;
      if (em <= sm) em = sm + 30;
      timed.push({ routine: r, step: s, cat, start, end: end || fromMin(em), sm, em, vem: sm + Math.ceil((MIN_BLOCK + 2) / PX), date });
    }));
    layoutLanes(timed);
    return { label, day, date, timed, untimed };
  });
  const allTimed = columns.flatMap((c) => c.timed);
  const gridStart = allTimed.length ? Math.min(7, Math.floor(Math.min(...allTimed.map((e) => e.sm)) / 60)) : 7;
  const gridEnd = allTimed.length ? Math.max(21, Math.ceil(Math.max(...allTimed.map((e) => Math.max(e.em, e.vem))) / 60)) : 21;
  const gridH = (gridEnd - gridStart) * 60 * PX;
  const hours = Array.from({ length: gridEnd - gridStart + 1 }, (_, i) => gridStart + i);
  const usedCats = new Set(columns.flatMap((c) => [...c.timed, ...c.untimed].map((e) => e.cat)));
  const cols = "52px repeat(7, minmax(104px, 1fr))";
  // o evento aberto é relido das rotinas atuais para refletir marcações feitas no pop-up
  const current = openEvent && (() => {
    const routine = routines.find((r) => r.id === openEvent.routineId);
    const step = routine?.steps?.find((s) => s.id === openEvent.stepId);
    return step ? { ...openEvent, routine, step } : null;
  })();

  return (
    <div>
      <div className="cr-row" style={{ margin: "12px 0", flexWrap: "wrap", alignItems: "center" }}>
        <select className="cr-select" style={{ maxWidth: 240 }} value={routineFilter} onChange={(e) => setRoutineFilter(e.target.value)}>
          <option value="todas">Todas as rotinas</option>
          {routines.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        {getList("routineCategory").filter((c) => usedCats.has(c.id)).map((c) => (
          <span key={c.id} className="cr-chip" style={{ background: itemColor("routineCategory", c.id), color: readableText(itemColor("routineCategory", c.id)), fontWeight: 600 }}>{c.name}</span>
        ))}
        <button className="cr-btn" onClick={() => ctx.openManager("routineCategory")}><SettingsIcon size={13} /> Gerenciar categorias e cores</button>
      </div>

      <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: 880 }}>
          <div style={{ display: "grid", gridTemplateColumns: cols, gap: 4 }}>
            <div />
            {columns.map((c) => (
              <div key={c.day} className="cr-serif" style={{ textAlign: "center", fontSize: 14, fontWeight: 600, padding: "6px 0", borderRadius: 8, background: c.day === todayIdx ? "#F7E9E4" : undefined }}>
                {c.label}{c.day === todayIdx ? " (hoje)" : ""}
              </div>
            ))}
          </div>
          {columns.some((c) => c.untimed.length) && (
            <div style={{ display: "grid", gridTemplateColumns: cols, gap: 4, marginBottom: 6 }}>
              <div className="cr-sub" style={{ margin: 0, fontSize: 10.5, textAlign: "right", paddingRight: 4 }}>sem horário</div>
              {columns.map((c) => (
                <div key={c.day} style={{ minWidth: 0 }}>
                  {c.untimed.map((e, i) => {
                    const done = !!e.step.log?.[e.date];
                    return (
                      <div key={e.step.id + i} role="button" tabIndex={0} title={stepLabel(e.step)}
                        onClick={() => setOpenEvent({ routineId: e.routine.id, stepId: e.step.id, cat: e.cat, date: e.date, start: "", end: "" })}
                        onKeyDown={(ev) => { if (ev.key === "Enter") setOpenEvent({ routineId: e.routine.id, stepId: e.step.id, cat: e.cat, date: e.date, start: "", end: "" }); }}
                        style={{ display: "flex", alignItems: "center", gap: 4, cursor: "pointer", fontSize: 11, padding: "3px 6px", borderRadius: 6, marginBottom: 3, background: itemColor("routineCategory", e.cat), color: readableText(itemColor("routineCategory", e.cat)), opacity: done ? 0.62 : 1, minWidth: 0 }}>
                        {done && <Check size={12} style={{ flexShrink: 0 }} aria-label="feito" />}
                        <span className="cr-ellipsis" style={{ textDecoration: done ? "line-through" : "none" }}>{stepLabel(e.step)}</span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: cols, gap: 4 }}>
            <div style={{ position: "relative", height: gridH }}>
              {hours.map((h) => (
                <div key={h} className="cr-sub" style={{ position: "absolute", top: (h - gridStart) * 60 * PX - 7, right: 4, margin: 0, fontSize: 10.5 }}>{String(h).padStart(2, "0")}:00</div>
              ))}
            </div>
            {columns.map((c) => (
              <div key={c.day} style={{ position: "relative", height: gridH, borderRadius: 8, border: "1px solid var(--line)", background: c.day === todayIdx ? "#FBF1ED" : "#FCFAF6", backgroundImage: `repeating-linear-gradient(to bottom, var(--line) 0, var(--line) 1px, transparent 1px, transparent ${60 * PX}px)` }}>
                {c.timed.map((e, i) => {
                  const color = itemColor("routineCategory", e.cat);
                  const txt = readableText(color);
                  const done = !!e.step.log?.[e.date];
                  const h = Math.max(MIN_BLOCK, (e.em - e.sm) * PX - 2);
                  const narrow = e.lanes > 1;
                  const open = () => setOpenEvent({ routineId: e.routine.id, stepId: e.step.id, cat: e.cat, date: e.date, start: e.start, end: e.end, minutes: e.em - e.sm });
                  return (
                    <div key={e.step.id + "-" + i} role="button" tabIndex={0} onClick={open}
                      onKeyDown={(ev) => { if (ev.key === "Enter") open(); }}
                      title={`${stepLabel(e.step)} · ${e.start} – ${e.end}`}
                      className="cr-routine-block"
                      style={{ top: (e.sm - gridStart * 60) * PX, height: h, left: `calc(${(e.lane * 100) / e.lanes}% + 1px)`, width: `calc(${100 / e.lanes}% - 3px)`,
                        background: color, color: txt, padding: h < 36 ? "2px 5px" : "3px 6px", opacity: done ? 0.55 : 1 }}>
                      {h < 36 ? (
                        <span className="cr-ellipsis" style={{ display: "block", lineHeight: `${h - 4}px`, textDecoration: done ? "line-through" : "none" }}>
                          {done && <Check size={10} style={{ marginRight: 3, verticalAlign: -1 }} />}<strong style={{ fontSize: 10.5 }}>{e.start}</strong> {stepLabel(e.step)}
                        </span>
                      ) : (
                        <>
                          <strong className="cr-ellipsis" style={{ display: "block", fontSize: 10.5 }}>
                            {done && <Check size={10} style={{ marginRight: 3, verticalAlign: -1 }} />}{e.start}{narrow ? "" : ` – ${e.end}`}
                          </strong>
                          <span style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: Math.max(1, Math.floor((h - (h > 70 && !narrow ? 34 : 20)) / 14)), overflow: "hidden", textDecoration: done ? "line-through" : "none" }}>{stepLabel(e.step)}</span>
                          {h > 70 && !narrow && <span className="cr-ellipsis" style={{ display: "block", opacity: 0.85, fontSize: 10 }}>{listName("routineCategory", e.cat)} · {fmtDuration(e.em - e.sm)}</span>}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {current && (
        <Modal size="small" title={stepLabel(current.step) || "Atividade"} onClose={() => setOpenEvent(null)}>
          <div className="cr-routine-detail">
            <p><strong>Horário:</strong> {current.start ? `${current.start} – ${current.end}${current.minutes ? ` (${fmtDuration(current.minutes)})` : ""}` : "sem horário definido"}</p>
            <p><strong>Dia:</strong> {fmtCalendarDate(current.date)}</p>
            <p><strong>Rotina:</strong> {current.routine.name || "Sem nome"}</p>
            <p><strong>Categoria:</strong> <span className="cr-chip" style={{ background: itemColor("routineCategory", current.cat), color: readableText(itemColor("routineCategory", current.cat)) }}>{listName("routineCategory", current.cat)}</span></p>
            <p><strong>Dias da semana:</strong> {stepDays(current.step).map((d) => WEEKDAY_LABELS[d]).join(", ")}</p>
            <p><strong>Descrição:</strong> {current.step.notes?.trim() ? current.step.notes : <span className="cr-sub" style={{ margin: 0 }}>sem descrição (adicione em Editar)</span>}</p>
          </div>
          <button type="button" className={`cr-btn ${current.step.log?.[current.date] ? "" : "primary"}`} style={{ width: "100%", justifyContent: "center", margin: "4px 0 14px" }}
            onClick={() => onToggle(current.routine, current.step.id, current.date)}>
            <Check size={15} /> {current.step.log?.[current.date] ? "Feito neste dia · desmarcar" : "Marcar como feito"}
          </button>
          {onOpenDay && (stepCategoryId(current.step) === "treino" || Object.keys(current.step.sessions || {}).length > 0) && (
            <button type="button" className="cr-btn" style={{ marginBottom: 12 }}
              onClick={() => { setOpenEvent(null); onOpenDay({ routineId: current.routine.id, stepId: current.step.id }); }}>
              <Dumbbell size={14} /> Abrir registro do dia
            </button>
          )}
          <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <button type="button" className="cr-btn ghost danger" onClick={() => setConfirmRemove(current)}><Trash2 size={14} /> Excluir</button>
            <button type="button" className="cr-btn primary" onClick={() => { setOpenEvent(null); onEdit(current.routine); }}><Pencil size={14} /> Editar</button>
          </div>
        </Modal>
      )}
      {confirmRemove && (
        <ConfirmModal title="Excluir atividade" confirmLabel="Excluir"
          message={`Excluir "${stepLabel(confirmRemove.step)}" da rotina "${confirmRemove.routine.name}"? Ela sai de todos os dias da semana.`}
          onConfirm={() => { onRemoveStep(confirmRemove.routine, confirmRemove.step.id); setConfirmRemove(null); setOpenEvent(null); }}
          onCancel={() => setConfirmRemove(null)} />
      )}
    </div>
  );
}

// Card de uma rotina com as etapas do dia (antes ficava na aba "Lista"; agora em Treino semanal).
function RoutineListCard({ r, showDoneSteps, onToggle, onEdit, onDelete, onOpenDay }) {
  return (
    <div className="cr-card">
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>{r.name}</h3>
        <div className="cr-row" style={{ gap: 2 }}>
          <button className="cr-btn ghost" onClick={() => onEdit(r)}><Pencil size={13} /></button>
          <button className="cr-btn ghost danger" onClick={() => onDelete(r)}><Trash2 size={13} /></button>
        </div>
        <span className="cr-chip" style={{ marginTop: 6, background: itemColor("routineCategory", routineCategoryId(r)), color: readableText(itemColor("routineCategory", routineCategoryId(r))) }}>
          {listName("routineCategory", routineCategoryId(r))}
        </span>
      </div>
      <p className="cr-sub" style={{ margin: "2px 0 6px" }}>Marcações valem para hoje e recomeçam amanhã.</p>
      {r.steps.length > 0 && !showDoneSteps && r.steps.every((x) => x.log && x.log[todayStr()]) && <p className="cr-empty">Tudo feito por hoje.</p>}
      {r.steps.filter((x) => showDoneSteps || !(x.log && x.log[todayStr()])).map((s) => {
        const doneToday = !!(s.log && s.log[todayStr()]);
        return (
          <div className="cr-list-row" key={s.id}>
            <div className={`cr-checkbox ${doneToday ? "checked" : ""}`} onClick={() => onToggle(r, s.id)}>
              {doneToday && <Check size={13} />}
            </div>
            <button className="cr-btn ghost" title="Abrir os detalhes deste dia e registrar o que você fez"
              style={{ flex: 1, justifyContent: "flex-start", textAlign: "left", textDecoration: doneToday ? "line-through" : "none", fontWeight: 600 }}
              onClick={() => onOpenDay({ routineId: r.id, stepId: s.id })}>{s.text}</button>
            {Object.values(s.sessions || {}).some((x) => (x.exercises || []).length) && (
              <span className="cr-chip">{Object.values(s.sessions).filter((x) => (x.exercises || []).length).length} treino(s) registrados</span>
            )}
            {stepRangeLabel(s) && <span className="cr-chip">{stepRangeLabel(s)}</span>}
            <span className="cr-chip" style={{ background: itemColor("routineCategory", stepCategoryId(s)), color: readableText(itemColor("routineCategory", stepCategoryId(s))) }}>{listName("routineCategory", stepCategoryId(s))}</span>
          </div>
        );
      })}
    </div>
  );
}

function isWorkoutRoutine(r) {
  const workoutWords = (ROUTINE_CATEGORY_KEYWORDS.find(([id]) => id === "treino") || [])[1];
  return routineCategoryId(r) === "treino" || !!(workoutWords && workoutWords.test(r.name || ""));
}

function RoutinesView({ routines, setRoutines, embedded, gcal, setGcal, fitness, setFitness, fitnessMedia, setFitnessMedia, initialView }) {
  const ctx = useContext(ListsContext);
  const [editing, setEditing] = useState(null);
  const [view, setView] = useState(initialView || "calendario");
  const [filterCategory, setFilterCategory] = useState("todas");
  const [confirmDel, setConfirmDel] = useState(null);
  const [dayOpen, setDayOpen] = useState(null);
  const [showDoneSteps, setShowDoneSteps] = useState(false);
  const save = (data) => { setRoutines(upsertById(routines, data)); };
  const remove = (id) => setRoutines(routines.filter((x) => x.id !== id));
  const filteredRoutines = filterCategory === "todas"
    ? routines
    : routines.filter((routine) => routineCategoryId(routine) === filterCategory);
  const routineCategories = getList("routineCategory");
  // cada dia tem seu próprio "feito", assim dá para acompanhar o que foi realizado
  const toggleStep = (routine, stepId, date = todayStr()) => {
    const steps = routine.steps.map((s) => {
      if (s.id !== stepId) return s;
      const log = { ...(s.log || {}) };
      if (log[date]) delete log[date]; else log[date] = true;
      return { ...s, log };
    });
    setRoutines(routines.map((r) => r.id === routine.id ? { ...r, steps } : r));
  };

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: embedded ? "flex-end" : "space-between", marginTop: embedded ? 12 : 0 }}>
        {!embedded && <div><h1 className="cr-h1 cr-serif">Rotinas</h1><p className="cr-sub">Sequências de etapas para seus momentos do dia.</p></div>}
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Nova rotina</button>
      </div>

      <div className="cr-tabbar" style={{ marginTop: 8 }}>
        <button className={`cr-tabbtn ${view === "calendario" ? "active" : ""}`} onClick={() => setView("calendario")}>Calendário de Rotinas (planejado)</button>
        <button className={`cr-tabbtn ${view === "google" ? "active" : ""}`} onClick={() => setView("google")}>Google Agenda (agendado de verdade)</button>
        <button className={`cr-tabbtn ${view === "treino" ? "active" : ""}`} onClick={() => setView("treino")}>Treino semanal</button>
      </div>
      {view !== "google" && view !== "treino" && (
        <div className="cr-row" style={{ marginTop: 12, flexWrap: "wrap" }}>
          <select className="cr-select" style={{ maxWidth: 240 }} aria-label="Filtrar rotinas por categoria"
            value={filterCategory} onChange={(event) => setFilterCategory(event.target.value)}>
            <option value="todas">Todas as categorias</option>
            <option value="">Sem categoria</option>
            {routineCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <button className="cr-btn" onClick={() => ctx.openManager("routineCategory")}><SettingsIcon size={13} /> Gerenciar categorias</button>
        </div>
      )}

      {view === "google" ? (
        <GoogleAgendaView gcal={gcal} setGcal={setGcal} />
      ) : view === "treino" ? (
        <WeeklyTrainingView routines={routines} fitness={fitness} setFitness={setFitness} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia}
          onOpenDay={setDayOpen} onToggle={toggleStep} onEdit={setEditing} onDelete={setConfirmDel}
          showDoneSteps={showDoneSteps} setShowDoneSteps={setShowDoneSteps} />
      ) : view === "calendario" ? (
        <>
          {filteredRoutines.length === 0 ? <p className="cr-empty">Nenhuma rotina nesta categoria ainda.</p> : <RoutinesCalendar routines={filteredRoutines} onEdit={setEditing} onToggle={toggleStep}
            onOpenDay={setDayOpen}
            onRemoveStep={(routine, stepId) => setRoutines(routines.map((r) => r.id === routine.id ? { ...r, steps: (r.steps || []).filter((s) => s.id !== stepId) } : r))} />}
          {/* Rotinas que não são de treino: editar e excluir a rotina inteira (as de treino ficam em Treino semanal) */}
          {filteredRoutines.some((r) => !isWorkoutRoutine(r)) && (
            <div className="cr-card" style={{ marginTop: 14 }}>
              <h3 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 15 }}>Rotinas cadastradas</h3>
              {filteredRoutines.filter((r) => !isWorkoutRoutine(r)).map((r) => (
                <div className="cr-list-row" key={r.id}>
                  <span className="cr-list-title" style={{ flex: 1, fontWeight: 600 }}>{r.name || "Sem nome"}</span>
                  <span className="cr-chip" style={{ background: itemColor("routineCategory", routineCategoryId(r)), color: readableText(itemColor("routineCategory", routineCategoryId(r))) }}>
                    {listName("routineCategory", routineCategoryId(r))}
                  </span>
                  <span className="cr-chip">{(r.steps || []).length} {(r.steps || []).length === 1 ? "etapa" : "etapas"}</span>
                  <button className="cr-btn ghost" aria-label={`Editar rotina ${r.name}`} title="Editar" onClick={() => setEditing(r)}><Pencil size={14} /></button>
                  <button className="cr-btn ghost danger" aria-label={`Excluir rotina ${r.name}`} title="Excluir" onClick={() => setConfirmDel(r)}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : null}
      {editing && <RoutineModal routine={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
      {dayOpen && (() => {
        const rt = routines.find((x) => x.id === dayOpen.routineId);
        const st = rt && rt.steps.find((x) => x.id === dayOpen.stepId);
        if (!st) return null;
        return <WorkoutDayPage routine={rt} step={st} onClose={() => setDayOpen(null)}
          fitness={fitness} setFitness={setFitness} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia}
          onChange={(updated) => setRoutines(routines.map((x) => x.id === rt.id ? { ...x, steps: x.steps.map((y) => y.id === updated.id ? updated : y) } : x))} />;
      })()}
      {confirmDel && (
        <ConfirmModal title="Excluir rotina" message={`Excluir a rotina "${confirmDel.name}"?`}
          onConfirm={() => { remove(confirmDel.id); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function PlanningTracker({ tasks, setTasks, routines }) {
  const [mode, setMode] = useState("semana");
  const [offset, setOffset] = useState(0);
  const today = todayStr();

  const range = useMemo(() => {
    if (mode === "semana") {
      const start = startOfWeek(addDays(today, offset * 7));
      return { start, end: addDays(start, 6), label: `${fmtDateShort(start)} a ${fmtDateShort(addDays(start, 6))}` };
    }
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset);
    const ym = d.toISOString().slice(0, 7);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return { start: ym + "-01", end: ym + "-" + String(last).padStart(2, "0"), label: monthLabel(ym) };
  }, [mode, offset, today]);

  const days = [];
  for (let d = range.start; d <= range.end; d = addDays(d, 1)) days.push(d);

  const periodTasks = tasks.filter((t) => t.dueDate && t.dueDate >= range.start && t.dueDate <= range.end);
  const tasksDone = periodTasks.filter((t) => t.done).length;
  const overdue = periodTasks.filter((t) => !t.done && t.dueDate < today);
  const pending = periodTasks.filter((t) => !t.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const perDay = days.map((d) => {
    const dayTasks = periodTasks.filter((t) => t.dueDate === d);
    const idx = (new Date(d + "T00:00:00").getDay() + 6) % 7;
    let rPlanned = 0, rDone = 0;
    if (d <= today) {
      routines.forEach((r) => (r.steps || []).forEach((s) => {
        if (stepDays(s).includes(idx)) { rPlanned++; if (s.log && s.log[d]) rDone++; }
      }));
    }
    return { d, idx, tPlanned: dayTasks.length, tDone: dayTasks.filter((t) => t.done).length, rPlanned, rDone };
  });
  const rPlannedTotal = perDay.reduce((s, x) => s + x.rPlanned, 0);
  const rDoneTotal = perDay.reduce((s, x) => s + x.rDone, 0);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const allPlanned = periodTasks.length + rPlannedTotal;
  const allDone = tasksDone + rDoneTotal;

  const SummaryCard = ({ title, done, planned, note }) => (
    <div className="cr-card">
      <p className="cr-label">{title}</p>
      <p className="cr-serif" style={{ fontSize: 26, margin: "2px 0" }}>{pct(done, planned)}%</p>
      <div className="cr-progress-track"><div className="cr-progress-fill" style={{ width: `${pct(done, planned)}%`, background: progressColor(pct(done, planned)) }} /></div>
      <p className="cr-sub" style={{ margin: "6px 0 0" }}>{done} de {planned} {note}</p>
    </div>
  );

  return (
    <div>
      <div className="cr-row" style={{ margin: "14px 0", alignItems: "center", flexWrap: "wrap" }}>
        <button className={`cr-tabbtn ${mode === "semana" ? "active" : ""}`} onClick={() => { setMode("semana"); setOffset(0); }}>Semana</button>
        <button className={`cr-tabbtn ${mode === "mes" ? "active" : ""}`} onClick={() => { setMode("mes"); setOffset(0); }}>Mês</button>
        <button className="cr-btn ghost" onClick={() => setOffset(offset - 1)}>←</button>
        <span className="cr-serif" style={{ fontSize: 15, minWidth: 130, textAlign: "center" }}>{range.label}</span>
        <button className="cr-btn ghost" onClick={() => setOffset(offset + 1)}>→</button>
        {offset !== 0 && <button className="cr-btn ghost" onClick={() => setOffset(0)}>atual</button>}
      </div>

      <div className="cr-grid cr-grid-3" style={{ marginBottom: 16 }}>
        <SummaryCard title="Tarefas realizadas" done={tasksDone} planned={periodTasks.length} note="tarefas planejadas" />
        <SummaryCard title="Rotinas cumpridas" done={rDoneTotal} planned={rPlannedTotal} note="etapas previstas até hoje" />
        <SummaryCard title="Geral do período" done={allDone} planned={allPlanned} note="itens planejados" />
      </div>

      <div className="cr-card" style={{ marginBottom: 16 }}>
        <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 15 }}>Dia a dia: planejado x realizado</h3>
        {perDay.map((x) => {
          const planned = x.tPlanned + x.rPlanned, done = x.tDone + x.rDone;
          const p = pct(done, planned);
          return (
            <div key={x.d} className="cr-row" style={{ marginBottom: 6, alignItems: "center", opacity: x.d > today && planned === 0 ? 0.5 : 1 }}>
              <span style={{ width: 86, fontSize: 12.5, fontWeight: x.d === today ? 700 : 400 }}>{WEEKDAY_LABELS[x.idx]} {fmtDateShort(x.d)}</span>
              <div className="cr-progress-track" style={{ flex: 1 }}>
                <div className="cr-progress-fill" style={{ width: `${planned ? p : 0}%`, background: progressColor(p) }} />
              </div>
              <span className="cr-sub" style={{ margin: 0, width: 150, fontSize: 11.5 }}>
                {x.tPlanned} tarefa(s), {x.d <= today ? `${x.rDone}/${x.rPlanned} rotina` : "rotina a vir"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="cr-card">
        <h3 className="cr-serif" style={{ margin: "0 0 10px", fontSize: 15 }}>Ainda pendente neste período {overdue.length > 0 && <span className="cr-chip" style={{ background: "#F6DEDA", color: "#A1493C" }}>{overdue.length} atrasada(s)</span>}</h3>
        {pending.length === 0 && <p className="cr-empty">Tudo que foi planejado neste período está feito. 🎉</p>}
        {pending.map((t) => (
          <div className="cr-list-row" key={t.id}>
            <div className="cr-checkbox" onClick={() => setTasks(toggleTaskDone(tasks, t.id))} />
            <span className="cr-list-title" style={{ flex: 1 }}>{t.title}</span>
            <PriorityChip id={t.priority} />
            <span className="cr-chip" style={t.dueDate < today ? { background: "#F6DEDA", color: "#A1493C" } : undefined}>{fmtDateShort(t.dueDate)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlanningHub({ tasks, setTasks, routines, setRoutines, areas, initial, gcal, setGcal, fitness, setFitness, fitnessMedia, setFitnessMedia, routinesView }) {
  const [section, setSection] = useState(initial || "tarefas");
  return (
    <div>
      <div>
        <h1 className="cr-h1 cr-serif">Planejamento e Rotinas</h1>
        <p className="cr-sub">Tarefas, períodos, rotinas e o acompanhamento do que você planejou e realizou, tudo no mesmo lugar.</p>
      </div>
      <div className="cr-tabbar" style={{ marginTop: 12 }}>
        <button className={`cr-tabbtn ${section === "tarefas" ? "active" : ""}`} onClick={() => setSection("tarefas")}>Tarefas e períodos</button>
        <button className={`cr-tabbtn ${section === "rotinas" ? "active" : ""}`} onClick={() => setSection("rotinas")}>Rotinas</button>
        <button className={`cr-tabbtn ${section === "acompanhamento" ? "active" : ""}`} onClick={() => setSection("acompanhamento")}>Acompanhamento</button>
      </div>
      {section === "tarefas" && <TasksView embedded tasks={tasks} setTasks={setTasks} areas={areas} />}
      {section === "rotinas" && <RoutinesView key={routinesView || "rotinas"} embedded routines={routines} setRoutines={setRoutines} gcal={gcal} setGcal={setGcal}
        fitness={fitness} setFitness={setFitness} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia} initialView={routinesView} />}
      {section === "acompanhamento" && <PlanningTracker tasks={tasks} setTasks={setTasks} routines={routines} />}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* PÁGINAS CRIADAS POR VOCÊ                                               */
/* ---------------------------------------------------------------------- */

function CustomPageView({ page, setPage }) {
  const [newItem, setNewItem] = useState("");
  const checklist = page.checklist || [];
  const links = page.links || [];
  const done = checklist.filter((c) => c.done).length;
  const pct = checklist.length ? Math.round((done / checklist.length) * 100) : 0;
  const addItem = () => {
    if (!newItem.trim()) return;
    setPage({ ...page, checklist: [...checklist, { id: uid(), text: newItem.trim(), done: false }] });
    setNewItem("");
  };
  return (
    <div>
      <input className="cr-input cr-serif" value={page.name} onChange={(e) => setPage({ ...page, name: e.target.value })}
        style={{ fontSize: 28, fontWeight: 600, border: "none", background: "transparent", padding: 0, width: "100%" }} placeholder="Nome da página" />
      <p className="cr-sub">Página sua: anotações, checklist e links. Tudo é salvo automaticamente.</p>

      <div className="cr-grid cr-grid-2" style={{ marginTop: 14 }}>
        <div className="cr-card">
          <h3 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 15 }}>Anotações</h3>
          <textarea className="cr-textarea" style={{ minHeight: 260 }} value={page.notes || ""} onChange={(e) => setPage({ ...page, notes: e.target.value })} placeholder="Escreva o que quiser aqui…" />
        </div>
        <div>
          <div className="cr-card" style={{ marginBottom: 14 }}>
            <h3 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 15 }}>Checklist {checklist.length > 0 && <span className="cr-sub" style={{ margin: 0 }}>({done}/{checklist.length})</span>}</h3>
            {checklist.length > 0 && <div className="cr-progress-track" style={{ marginBottom: 8 }}><div className="cr-progress-fill" style={{ width: `${pct}%`, background: progressColor(pct) }} /></div>}
            {checklist.map((c) => (
              <div className="cr-list-row" key={c.id}>
                <div className={`cr-checkbox ${c.done ? "checked" : ""}`} onClick={() => setPage({ ...page, checklist: checklist.map((x) => x.id === c.id ? { ...x, done: !x.done } : x) })}>{c.done && <Check size={13} />}</div>
                <input className="cr-input" style={{ border: "none", background: "transparent", textDecoration: c.done ? "line-through" : "none" }} value={c.text}
                  onChange={(e) => setPage({ ...page, checklist: checklist.map((x) => x.id === c.id ? { ...x, text: e.target.value } : x) })} />
                <PrioritySelect value={c.priority} onChange={(v) => setPage({ ...page, checklist: checklist.map((x) => x.id === c.id ? { ...x, priority: v } : x) })} />
                <button className="cr-btn ghost danger" onClick={() => setPage({ ...page, checklist: checklist.filter((x) => x.id !== c.id) })}><Trash2 size={13} /></button>
              </div>
            ))}
            <div className="cr-row" style={{ marginTop: 8 }}>
              <input className="cr-input" placeholder="Novo item…" value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addItem(); }} />
              <button className="cr-btn" onClick={addItem}><Plus size={13} /></button>
            </div>
          </div>
          <div className="cr-card">
            <h3 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 15 }}>Links</h3>
            {links.map((l) => (
              <div key={l.id} style={{ marginBottom: 10 }}>
                <div className="cr-row" style={{ marginBottom: 4 }}>
                  <input className="cr-input" style={{ maxWidth: 140 }} placeholder="Nome" value={l.label} onChange={(e) => setPage({ ...page, links: links.map((x) => x.id === l.id ? { ...x, label: e.target.value } : x) })} />
                  <input className="cr-input" value={l.url} onChange={(e) => setPage({ ...page, links: links.map((x) => x.id === l.id ? { ...x, url: e.target.value } : x) })} />
                  <button className="cr-btn ghost danger" onClick={() => setPage({ ...page, links: links.filter((x) => x.id !== l.id) })}><Trash2 size={13} /></button>
                </div>
                {l.url && <button className="cr-btn primary" style={{ width: "100%", justifyContent: "center" }} onClick={() => openExternalLink(siteUrl(l.url))}><Link2 size={14} /> {l.label || "Abrir link"}</button>}
              </div>
            ))}
            <button className="cr-btn" onClick={() => setPage({ ...page, links: [...links, { id: uid(), label: "", url: "" }] })}><Plus size={13} /> Adicionar link</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const fmtGiftDate = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d.split("-").reverse().join("/") : "");

function GiftsCard({ gifts, onChange }) {
  const [tab, setTab] = useState("dei");
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const list = giftsByStatus(gifts, tab);
  const count = (id) => giftsByStatus(gifts, id).length;
  const save = (g) => {
    const item = normalizeGift({ ...g, id: g.id || uid() });
    onChange(gifts.some((x) => x.id === item.id) ? gifts.map((x) => (x.id === item.id ? item : x)) : [...gifts, item]);
    setEditing(null); setTab(item.status);
  };
  return (
    <div className="cr-card" style={{ marginTop: 14 }}>
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>Presentes</h3>
        <button type="button" className="cr-btn primary" onClick={() => setEditing(emptyGift(tab))}><Plus size={13} /> Adicionar presente</button>
      </div>
      <div className="cr-row" style={{ gap: 6, margin: "10px 0 12px", flexWrap: "wrap" }}>
        {GIFT_STATUSES.map(([id, label]) => (
          <button key={id} type="button" className={`cr-btn ${tab === id ? "primary" : ""}`} aria-pressed={tab === id} onClick={() => setTab(id)}>{label} ({count(id)})</button>
        ))}
      </div>
      {list.length === 0 && <p className="cr-empty">{tab === "dei" ? "Nenhum presente dado anotado ainda." : "Nenhuma ideia de presente ainda. Anote aqui o que quer dar."}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 12 }}>
        {list.map((g) => (
          <div key={g.id} style={{ border: "1px solid var(--line)", borderRadius: 14, overflow: "hidden", background: "#fff", display: "flex", flexDirection: "column" }}>
            <button type="button" onClick={() => setEditing(g)} style={{ border: 0, padding: 0, background: "#F6F2EA", cursor: "pointer" }} aria-label={`Editar ${g.name || "presente"}`}>
              {g.image ? <img src={g.image} alt={g.name} style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "contain", display: "block", background: "#fff" }} />
                : <div style={{ aspectRatio: "1 / 1", display: "grid", placeItems: "center", color: "var(--ink-soft)" }}><Gift size={34} /></div>}
            </button>
            <div style={{ padding: "8px 10px 10px", display: "flex", flexDirection: "column", gap: 3, flex: 1 }}>
              <strong style={{ fontSize: 13.5, lineHeight: 1.3 }}>{g.name || "Presente"}</strong>
              <span className="cr-sub" style={{ margin: 0, fontSize: 12.5 }}>
                {[g.store, g.price && `R$ ${g.price}`, fmtGiftDate(g.date), g.occasion].filter(Boolean).join(" · ")}
              </span>
              {g.notes && <span style={{ fontSize: 12, color: "var(--ink-soft)", whiteSpace: "pre-wrap" }}>{g.notes}</span>}
              <div className="cr-row" style={{ marginTop: "auto", paddingTop: 6, gap: 4, justifyContent: "space-between" }}>
                {g.link ? <button type="button" className="cr-btn" style={{ fontSize: 12 }} onClick={() => openExternalLink(siteUrl(g.link))}><ExternalLink size={12} /> {g.store ? `Ver na ${g.store}` : "Ver o produto"}</button> : <span />}
                <div className="cr-row" style={{ gap: 0 }}>
                  <button type="button" className="cr-btn ghost" aria-label="Editar presente" onClick={() => setEditing(g)}><Pencil size={13} /></button>
                  <button type="button" className="cr-btn ghost danger" aria-label="Excluir presente" onClick={() => setRemoving(g)}><Trash2 size={13} /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {editing && <GiftModal gift={editing} onSave={save} onClose={() => setEditing(null)} />}
      {removing && <ConfirmModal title="Excluir presente" message={`Excluir "${removing.name || "presente"}"?`}
        onCancel={() => setRemoving(null)} onConfirm={() => { onChange(gifts.filter((x) => x.id !== removing.id)); setRemoving(null); }} />}
    </div>
  );
}

function GiftModal({ gift, onSave, onClose }) {
  const [form, setForm] = useState(() => normalizeGift(gift));
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const field = (label, control) => <div className="cr-field"><label className="cr-label">{label}</label>{control}</div>;
  return (
    <Modal title={gift.id ? "Editar presente" : "Novo presente"} onClose={onClose}>
      {field("Situação", (
        <div className="cr-row" style={{ gap: 6 }}>
          {GIFT_STATUSES.map(([id, label]) => <button key={id} type="button" className={`cr-btn ${form.status === id ? "primary" : ""}`} aria-pressed={form.status === id} onClick={() => set({ status: id })}>{label}</button>)}
        </div>
      ))}
      {field("Presente", <input className="cr-input" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: colar, camiseta, livro…" />)}
      <ImagePickerField label="Foto" value={form.image} onChange={(image) => set({ image })} />
      <div className="cr-row" style={{ flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 160px" }}>{field("Onde comprei / onde comprar", <input className="cr-input" value={form.store} onChange={(e) => set({ store: e.target.value })} />)}</div>
        <div style={{ flex: "1 1 120px" }}>{field("Valor (R$)", <input className="cr-input" inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} />)}</div>
      </div>
      {field("Link do produto", <input className="cr-input" type="url" value={form.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://" />)}
      <div className="cr-row" style={{ flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 160px" }}>{field(form.status === "dei" ? "Quando dei" : "Para quando", <input className="cr-input" type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />)}</div>
        <div style={{ flex: "1 1 160px" }}>{field("Ocasião", <input className="cr-input" value={form.occasion} onChange={(e) => set({ occasion: e.target.value })} placeholder="Aniversário, namoro, Natal…" />)}</div>
      </div>
      {field("Anotações", <textarea className="cr-textarea" value={form.notes} onChange={(e) => set({ notes: e.target.value })} />)}
      <button type="button" className="cr-btn primary" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} disabled={!form.name.trim()} onClick={() => onSave({ ...form, name: form.name.trim() })}>
        <Check size={15} /> Salvar presente
      </button>
    </Modal>
  );
}

// Aviso no dia: recebimentos previstos (Finanças > Planejamento) que já chegaram e falta confirmar.
// "Lembrar depois" esconde o aviso até o dia seguinte.
function ReceiptAlert({ settings, finance, setFinance, onOpenPlanning }) {
  const today = todayStr();
  const key = `central:receipt-alert-later:${today}`;
  const [later, setLater] = useState(() => { try { return localStorage.getItem(key) === "1"; } catch { return false; } });
  const pending = pendingReceipts(settings?.financePlan, finance, today);
  if (later || pending.length === 0) return null;
  const remindLater = () => { try { localStorage.setItem(key, "1"); } catch { /* só nesta visita */ } setLater(true); };
  return (
    <Modal size="small" title={pending.length === 1 ? "Seu dinheiro caiu?" : "Recebimentos para confirmar"} onClose={remindLater}>
      <p className="cr-sub" style={{ marginTop: -4 }}>{pending.length === 1 ? "Este recebimento estava previsto e" : "Estes recebimentos estavam previstos e"} ainda não {pending.length === 1 ? "foi confirmado" : "foram confirmados"}. Confirme quando o dinheiro estiver na conta.</p>
      {pending.map((p) => (
        <div key={p.receipt.id} className="cr-list-row" style={{ alignItems: "center" }}>
          <div style={{ flex: 1 }}>
            <strong>{p.receipt.description}</strong>
            <div className="cr-sub" style={{ margin: 0 }}>{fmtBRL(Number(p.receipt.amount) || 0)} · previsto para {fmtDateShort(p.date)}</div>
          </div>
          <button type="button" className="cr-btn primary" onClick={() => { setFinance(confirmReceiptEntry(finance, p)); notify(`${p.receipt.description} confirmado como recebido.`); }}>
            <Check size={14} /> Confirmar
          </button>
        </div>
      ))}
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        <button type="button" className="cr-btn ghost" onClick={() => { remindLater(); onOpenPlanning(pending[0].receipt.id); }}>Ver no Planejamento</button>
        <button type="button" className="cr-btn" onClick={remindLater}>Lembrar amanhã</button>
      </div>
    </Modal>
  );
}

// Pop-up "Você treinou hoje?": aparece depois do horário do treino do dia, enquanto ele não foi marcado.
function TrainingAlert({ routines, setRoutines, onOpenTraining, blocked }) {
  const today = todayStr();
  const key = `central:treino-alert:${today}`;
  const [snooze, setSnooze] = useState(() => { try { return localStorage.getItem(key) || ""; } catch { return ""; } });
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 60000); return () => clearInterval(t); }, []);
  if (blocked || snooze === "hoje") return null;
  if (snooze && Date.now() < Number(snooze)) return null;
  const dayIdx = (new Date(`${today}T00:00:00`).getDay() + 6) % 7;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const pending = [];
  (routines || []).forEach((r) => (r.steps || []).forEach((step) => {
    if (stepCategoryId(step) !== "treino" || !stepDays(step).includes(dayIdx) || step.log?.[today]) return;
    const { start, end } = stepStartEnd(step);
    const due = end || start;
    if (due && toMin(due) > nowMin) return;
    pending.push({ routine: r, step });
  }));
  if (!pending.length) return null;
  const save = (value) => { try { localStorage.setItem(key, value); } catch { /* só nesta visita */ } setSnooze(value); };
  const markDone = () => {
    const ids = new Set(pending.map((p) => p.step.id));
    setRoutines(routines.map((r) => pending.some((p) => p.routine.id === r.id)
      ? { ...r, steps: r.steps.map((st) => ids.has(st.id) ? { ...st, log: { ...(st.log || {}), [today]: true } } : st) }
      : r));
    notify("Treino de hoje marcado como feito. Arrasou!");
  };
  return (
    <Modal size="small" title="Você treinou hoje?" onClose={() => save(String(Date.now() + 2 * 3600 * 1000))}>
      <p className="cr-sub" style={{ marginTop: -4 }}>Para não esquecer de registrar:</p>
      {pending.map(({ step }) => (
        <div key={step.id} className="cr-list-row" style={{ alignItems: "center" }}>
          <Dumbbell size={16} />
          <div style={{ flex: 1 }}>
            <strong>{stepLabel(step)}</strong>
            {stepRangeLabel(step) && <div className="cr-sub" style={{ margin: 0 }}>{stepRangeLabel(step)}</div>}
          </div>
        </div>
      ))}
      <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
        <button type="button" className="cr-btn primary" style={{ justifyContent: "center" }} onClick={() => { markDone(); save("hoje"); }}>
          <Check size={14} /> Sim, treinei
        </button>
        <button type="button" className="cr-btn" style={{ justifyContent: "center" }} onClick={() => { markDone(); save("hoje"); onOpenTraining(); }}>
          Sim, e quero registrar o treino
        </button>
        <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <button type="button" className="cr-btn ghost" onClick={() => save("hoje")}>Não treinei hoje</button>
          <button type="button" className="cr-btn ghost" onClick={() => save(String(Date.now() + 2 * 3600 * 1000))}>Lembrar mais tarde</button>
        </div>
      </div>
    </Modal>
  );
}

// Pop-up "Hora de marcar": procedimentos sem sessão agendada que já estão no prazo de marcar.
function ProcedureBookingAlert({ beauty, settings, onOpenProcedures }) {
  const today = todayStr();
  const key = `central:proc-booking-alert:${today}`;
  const [later, setLater] = useState(() => { try { return localStorage.getItem(key) === "1"; } catch { return false; } });
  if (later) return null;
  const warnDays = Number.isFinite(Number(settings?.procBookingWarnDays)) && settings?.procBookingWarnDays !== ""
    ? Number(settings.procBookingWarnDays) : DEFAULT_BOOKING_WARN_DAYS;
  const { toBook } = buildProcedureAlerts((beauty || []).filter((b) => !b.archived), today, warnDays);
  if (!toBook.length) return null;
  const close = () => { try { localStorage.setItem(key, "1"); } catch { /* só nesta visita */ } setLater(true); };
  return (
    <Modal size="small" title="Hora de marcar" onClose={close}>
      <p className="cr-sub" style={{ marginTop: -4 }}>{toBook.length === 1 ? "Este procedimento está" : "Estes procedimentos estão"} perto da data e ainda sem sessão marcada:</p>
      {toBook.map(({ b, missing, date, days }) => (
        <div key={b.id} className="cr-list-row" style={{ alignItems: "center" }}>
          <Sparkles size={16} />
          <div style={{ flex: 1 }}>
            <strong>{b.name || "Procedimento"}</strong>
            <div className="cr-sub" style={{ margin: 0 }}>
              {date ? (days < 0 ? `passou da data (${fmtDateShort(date)})` : days === 0 ? "a data é hoje" : `próxima em ${fmtDateShort(date)} · faltam ${days} ${days === 1 ? "dia" : "dias"}`)
                : `${missing} ${missing === 1 ? "sessão" : "sessões"} para marcar`}
            </div>
          </div>
        </div>
      ))}
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        <button type="button" className="cr-btn" onClick={close}>Lembrar amanhã</button>
        <button type="button" className="cr-btn primary" onClick={() => { close(); onOpenProcedures(); }}>Ver procedimentos</button>
      </div>
    </Modal>
  );
}

function PageDeleteModal({ name, builtin, onConfirm, onCancel }) {
  const [wipe, setWipe] = useState(false);
  return (
    <Modal size="small" title="Excluir página" onClose={onCancel}>
      <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>
        Excluir a página <strong>{name}</strong>? Ela some da Central e da busca.{builtin ? "" : " Todo o conteúdo dela será apagado."}
      </p>
      {builtin && (
        <label className="cr-row" style={{ cursor: "pointer", alignItems: "flex-start", marginBottom: 6 }}>
          <input type="checkbox" checked={wipe} onChange={() => setWipe(!wipe)} style={{ marginTop: 3 }} />
          <span style={{ fontSize: 13.5 }}>Apagar também tudo que está salvo nela, sem volta</span>
        </label>
      )}
      {builtin && <p className="cr-sub" style={{ marginTop: 0 }}>Se não marcar, os dados ficam guardados e voltam se você restaurar a página em Configurações.</p>}
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
        <button className="cr-btn" onClick={onCancel}>Cancelar</button>
        <button className="cr-btn primary" style={{ background: "#A1493C" }} onClick={() => onConfirm(wipe)}>Excluir página</button>
      </div>
    </Modal>
  );
}

function PageNameModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { name: "" });
  const autoStatus = useAutoSave(form, (data) => { if ((data.name || "").trim()) onSave(data); });
  return (
    <Modal size="small" title={item ? "Renomear página" : "Nova página"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome da página</label>
        <input className="cr-input" autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ex: Viagem, Casa nova, Livros…" /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

// Página de um dia de treino: registre exercícios, séries, repetições, carga, duração e o que mais quiser
function WorkoutDayPage({ routine, step, onChange, onClose, fitness, setFitness, fitnessMedia, setFitnessMedia }) {
  const [date, setDate] = useState(todayStr());
  const sessions = step.sessions || {};
  const day = sessions[date] || { exercises: [], notes: "", extras: [] };
  const setDay = (d) => onChange({ ...step, sessions: { ...sessions, [date]: d } });
  const upd = (id, field, v) => setDay({ ...day, exercises: day.exercises.map((e) => (e.id === id ? { ...e, [field]: v } : e)) });
  const addExercise = () => setDay({ ...day, exercises: [...day.exercises, { id: uid(), name: "", sets: "", reps: "", load: "", duration: "", status: "planejado", notes: "" }] });
  const previousDates = Object.keys(sessions).filter((d) => d < date && (sessions[d].exercises || []).length).sort().reverse();
  const allDates = Object.keys(sessions).filter((d) => (sessions[d].exercises || []).length || sessions[d].notes).sort().reverse();
  const copyLast = () => {
    const last = sessions[previousDates[0]];
    setDay({ ...day, exercises: [...day.exercises, ...last.exercises.map((e) => ({ ...e, id: uid(), status: "planejado" }))] });
  };
  const extras = day.extras || [];
  const doneCount = day.exercises.filter((e) => e.status === "feito").length;

  return (
    <Modal title={`${routine.name}: ${stepLabel(step)}`} onClose={onClose}>
      <div className="cr-row" style={{ alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
        <button className="cr-btn ghost" onClick={() => setDate(addDays(date, -1))}>←</button>
        <input type="date" className="cr-input" style={{ maxWidth: 170 }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button className="cr-btn ghost" onClick={() => setDate(addDays(date, 1))}>→</button>
        {date !== todayStr() && <button className="cr-btn ghost" onClick={() => setDate(todayStr())}>hoje</button>}
        <span className="cr-sub" style={{ margin: 0 }}>{day.exercises.length ? `${doneCount} de ${day.exercises.length} exercícios feitos` : "Nenhum exercício registrado neste dia"}</span>
      </div>

      {day.exercises.map((e, i) => (
        <div key={e.id} className="cr-card" style={{ marginBottom: 10, padding: 14 }}>
          <div className="cr-row" style={{ alignItems: "center" }}>
            <span className="cr-sub" style={{ margin: 0, width: 22 }}>{i + 1}.</span>
            <input className="cr-input" placeholder="Exercício (ex: Agachamento)" value={e.name} onChange={(ev) => upd(e.id, "name", ev.target.value)} />
            <button className="cr-btn ghost danger" onClick={() => setDay({ ...day, exercises: day.exercises.filter((x) => x.id !== e.id) })}><Trash2 size={13} /></button>
          </div>
          <div className="cr-row" style={{ marginTop: 8, flexWrap: "wrap" }}>
            <div className="cr-field" style={{ flex: "1 1 80px", margin: 0 }}><label className="cr-label">Séries</label>
              <input type="number" className="cr-input" value={e.sets} onChange={(ev) => upd(e.id, "sets", ev.target.value)} /></div>
            <div className="cr-field" style={{ flex: "1 1 80px", margin: 0 }}><label className="cr-label">Repetições</label>
              <input className="cr-input" value={e.reps} onChange={(ev) => upd(e.id, "reps", ev.target.value)} placeholder="ex: 12" /></div>
            <div className="cr-field" style={{ flex: "1 1 90px", margin: 0 }}><label className="cr-label">Carga (kg)</label>
              <input className="cr-input" value={e.load} onChange={(ev) => upd(e.id, "load", ev.target.value)} /></div>
            <div className="cr-field" style={{ flex: "1 1 90px", margin: 0 }}><label className="cr-label">Duração (min)</label>
              <input className="cr-input" value={e.duration} onChange={(ev) => upd(e.id, "duration", ev.target.value)} /></div>
            <div className="cr-field" style={{ flex: "1 1 170px", margin: 0 }}><label className="cr-label">Status</label>
              <ManagedSelect listKey="workoutStatus" value={e.status} onChange={(v) => upd(e.id, "status", v)} /></div>
          </div>
          <input className="cr-input" style={{ marginTop: 8 }} placeholder="Observações deste exercício" value={e.notes} onChange={(ev) => upd(e.id, "notes", ev.target.value)} />
        </div>
      ))}
      <div className="cr-row" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <button className="cr-btn primary" onClick={addExercise}><Plus size={14} /> Adicionar exercício</button>
        {previousDates.length > 0 && (
          <button className="cr-btn" onClick={copyLast}>Copiar do último treino ({fmtDateShort(previousDates[0])})</button>
        )}
      </div>

      <div className="cr-field"><label className="cr-label">Outros detalhes do dia (a coluna que você quiser)</label>
        {extras.map((x) => (
          <div className="cr-row" key={x.id} style={{ marginBottom: 6 }}>
            <input className="cr-input" style={{ maxWidth: 180 }} placeholder="ex: Sono, Energia, Peso" value={x.label} onChange={(e) => setDay({ ...day, extras: extras.map((y) => y.id === x.id ? { ...y, label: e.target.value } : y) })} />
            <input className="cr-input" placeholder="valor" value={x.value} onChange={(e) => setDay({ ...day, extras: extras.map((y) => y.id === x.id ? { ...y, value: e.target.value } : y) })} />
            <button className="cr-btn ghost danger" onClick={() => setDay({ ...day, extras: extras.filter((y) => y.id !== x.id) })}><Trash2 size={13} /></button>
          </div>
        ))}
        <button className="cr-btn" onClick={() => setDay({ ...day, extras: [...extras, { id: uid(), label: "", value: "" }] })}><Plus size={13} /> Adicionar detalhe</button>
      </div>
      <div className="cr-field"><label className="cr-label">Observações do treino</label>
        <textarea className="cr-textarea" value={day.notes || ""} onChange={(e) => setDay({ ...day, notes: e.target.value })} placeholder="Como me senti, carga usada, o que melhorar…" /></div>
      {fitnessMedia && setFitnessMedia && (
        <MediaAttachments mediaKey={workoutMediaKey(routine.id, step.id, date)} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia}
          label="Fotos e vídeos do treino" />
      )}
      {fitness && setFitness && date <= todayStr() && (
        <div className="cr-row" style={{ marginBottom: 14, flexWrap: "wrap" }}>
          <button type="button" className={`cr-btn ${fitness.done?.[date] ? "" : "primary"}`} aria-pressed={!!fitness.done?.[date]}
            onClick={() => setFitness((current) => {
              const done = { ...(current.done || {}) };
              if (done[date]) delete done[date]; else done[date] = true;
              return { ...current, done };
            })}>
            <Check size={14} /> {fitness.done?.[date] ? "Treino feito neste dia (desmarcar)" : "Marcar treino deste dia como feito"}
          </button>
          <span className="cr-sub" style={{ margin: 0 }}>Conta para a meta semanal em Treino semanal.</span>
        </div>
      )}

      {allDates.length > 0 && (
        <div className="cr-field"><label className="cr-label">Histórico deste dia da semana</label>
          <div className="cr-row" style={{ flexWrap: "wrap", gap: 6 }}>
            {allDates.map((d) => (
              <button key={d} className={`cr-tabbtn ${d === date ? "active" : ""}`} onClick={() => setDate(d)}>
                {fmtDateShort(d)} ({(sessions[d].exercises || []).length})
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="cr-sub" style={{ marginTop: 14 }}>✓ Tudo é salvo automaticamente.</p>
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* TREINO SEMANAL: registro com fotos/vídeos, medidas, objetivos e streak  */
/* ---------------------------------------------------------------------- */

const DEFAULT_MEASURE_TYPES = [
  { id: "peso", name: "Peso", unit: "kg" },
  { id: "cintura", name: "Cintura", unit: "cm" },
  { id: "quadril", name: "Quadril", unit: "cm" },
  { id: "coxa", name: "Coxa", unit: "cm" },
  { id: "braco", name: "Braço", unit: "cm" },
];

// Dados leves (toques, medidas, objetivos) ficam em central:fitness;
// fotos e vídeos ficam à parte em central:fitness-media para não reenviar arquivos a cada toque.
function normalizeFitness(raw) {
  const v = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    weeklyTarget: normalizeTarget(v.weeklyTarget),
    done: v.done && typeof v.done === "object" ? v.done : {},
    measureTypes: Array.isArray(v.measureTypes) ? v.measureTypes : DEFAULT_MEASURE_TYPES,
    measures: Array.isArray(v.measures) ? v.measures : [],
    goals: Array.isArray(v.goals) ? v.goals : [],
  };
}

function normalizeFitnessMedia(raw) {
  const v = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return { items: v.items && typeof v.items === "object" ? v.items : {} };
}

const workoutMediaKey = (routineId, stepId, date) => `workout:${routineId}:${stepId}:${date}`;
const measureMediaKey = (measureId) => `measure:${measureId}`;

// Reduz a foto (lado maior até 1280px, JPEG) para caber bem no armazenamento.
function compressImageFile(file, maxSide = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não consegui ler esse arquivo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result); // formato que o navegador não desenha: guarda como veio
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const c2d = canvas.getContext("2d");
        if (!c2d) { resolve(reader.result); return; }
        c2d.drawImage(img, 0, 0, canvas.width, canvas.height);
        const out = canvas.toDataURL("image/jpeg", quality);
        resolve(out.length < String(reader.result).length ? out : reader.result);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const fmtDateBR = (d) => (d ? d.split("-").reverse().join("/") : "");
const MAX_VIDEO_MB = 4;
function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Não consegui ler esse arquivo."));
    reader.readAsDataURL(file);
  });
}

function linkHost(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "link"; }
}

function youTubeThumb(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : "";
}

// Visualizador em tamanho maior (foto ou vídeo), com navegação entre os anexos.
function MediaLightbox({ items, index, onClose, onIndex }) {
  const item = items[index];
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && index < items.length - 1) onIndex(index + 1);
      if (event.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onClose, onIndex]);
  if (!item) return null;
  return (
    <div className="cr-lightbox" role="dialog" aria-modal="true" aria-label="Anexo em tamanho maior" onClick={onClose}>
      <button type="button" className="cr-btn ghost cr-lightbox-close" aria-label="Fechar" title="Fechar" onClick={onClose}><X size={18} /></button>
      <div className="cr-lightbox-body" onClick={(event) => event.stopPropagation()}>
        {item.kind === "video"
          ? <video src={item.src} controls autoPlay playsInline />
          : <img src={item.src} alt={item.caption || "Foto do treino"} />}
        {item.caption && <p className="cr-lightbox-caption">{item.caption}</p>}
        {items.length > 1 && (
          <div className="cr-row" style={{ justifyContent: "center", gap: 8 }}>
            <button type="button" className="cr-btn" disabled={index === 0} aria-label="Anterior" onClick={() => onIndex(index - 1)}><ChevronLeft size={16} /></button>
            <span style={{ color: "#FFFDF8", fontSize: 13 }}>{index + 1} de {items.length}</span>
            <button type="button" className="cr-btn" disabled={index === items.length - 1} aria-label="Próximo" onClick={() => onIndex(index + 1)}><ChevronRight size={16} /></button>
          </div>
        )}
      </div>
    </div>
  );
}

// Galeria pequena com anexos (fotos, vídeos curtos e links) + observação por anexo.
function MediaAttachments({ mediaKey, fitnessMedia, setFitnessMedia, allowVideo = true, allowLinks = true, label = "Fotos e vídeos" }) {
  const items = fitnessMedia?.items?.[mediaKey] || [];
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [viewing, setViewing] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const setItems = (update) => setFitnessMedia((current) => {
    const list = current.items?.[mediaKey] || [];
    const next = update(list);
    const all = { ...(current.items || {}) };
    if (next.length) all[mediaKey] = next; else delete all[mediaKey];
    return { ...current, items: all };
  });
  const addFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    setError(""); setBusy(true);
    const added = [];
    for (const file of files) {
      try {
        if (file.type.startsWith("video/")) {
          if (!allowVideo) { setError("Aqui só cabem fotos."); continue; }
          if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
            setError(`O vídeo "${file.name}" passa de ${MAX_VIDEO_MB}MB. Envie para o YouTube, Instagram ou Drive e cole o link abaixo.`);
            continue;
          }
          added.push({ id: uid(), kind: "video", src: await readFileAsDataURL(file), caption: "", createdAt: new Date().toISOString() });
        } else if (!file.type || file.type.startsWith("image/")) {
          if (file.size > 15 * 1024 * 1024) { setError(`A foto "${file.name}" é grande demais (máx. 15MB).`); continue; }
          added.push({ id: uid(), kind: "image", src: await compressImageFile(file), caption: "", createdAt: new Date().toISOString() });
        } else {
          setError("Escolha uma foto ou um vídeo.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Não consegui ler esse arquivo.");
      }
    }
    if (added.length) setItems((list) => [...list, ...added]);
    setBusy(false);
  };
  const addLink = () => {
    const url = link.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) { setError("Cole um link completo, começando com https://"); return; }
    setError("");
    setItems((list) => [...list, { id: uid(), kind: "link", src: url, caption: "", createdAt: new Date().toISOString() }]);
    setLink("");
  };
  const viewable = items.filter((x) => x.kind !== "link");
  return (
    <div className="cr-field">
      <label className="cr-label">{label}</label>
      {items.length > 0 && (
        <div className="cr-media-grid">
          {items.map((item) => (
            <div key={item.id} className="cr-media-item">
              {item.kind === "link" ? (
                <a className="cr-media-thumb cr-media-link" href={item.src} target="_blank" rel="noopener noreferrer" title={item.src}>
                  {youTubeThumb(item.src) ? <img src={youTubeThumb(item.src)} alt="" /> : <ExternalLink size={20} />}
                  <span>{linkHost(item.src)}</span>
                </a>
              ) : (
                <button type="button" className="cr-media-thumb" aria-label="Abrir em tamanho maior"
                  onClick={() => setViewing(viewable.findIndex((x) => x.id === item.id))}>
                  {item.kind === "video"
                    ? <><video src={item.src} muted playsInline preload="metadata" /><span className="cr-media-play"><Play size={16} /></span></>
                    : <img src={item.src} alt={item.caption || ""} />}
                </button>
              )}
              <input className="cr-input cr-media-caption" placeholder="Observação" aria-label="Observação do anexo" value={item.caption || ""}
                onChange={(event) => setItems((list) => list.map((x) => x.id === item.id ? { ...x, caption: event.target.value } : x))} />
              <button type="button" className="cr-btn ghost danger cr-media-remove" aria-label="Excluir anexo" title="Excluir"
                onClick={() => setConfirmRemove(item)}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      )}
      <div className="cr-row" style={{ flexWrap: "wrap", marginTop: items.length ? 8 : 0 }}>
        <label className="cr-btn" style={{ cursor: "pointer" }}>
          <Camera size={14} /> {busy ? "Carregando…" : allowVideo ? "Adicionar fotos ou vídeos" : "Adicionar foto"}
          <input type="file" accept={allowVideo ? "image/*,video/*" : "image/*"} multiple style={{ display: "none" }} onChange={addFiles} disabled={busy} />
        </label>
      </div>
      {allowLinks && (
        <div className="cr-row" style={{ marginTop: 8, flexWrap: "wrap" }}>
          <input className="cr-input" style={{ flex: "1 1 220px" }} placeholder="Link do vídeo (YouTube, Instagram, Drive)" value={link}
            onChange={(event) => setLink(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addLink(); } }} />
          <button type="button" className="cr-btn" onClick={addLink}><Link2 size={14} /> Adicionar link</button>
        </div>
      )}
      {allowVideo && <p className="cr-sub" style={{ margin: "6px 0 0", fontSize: 12 }}>Vídeos até {MAX_VIDEO_MB}MB; para vídeos maiores, use o link.</p>}
      {error && <p className="cr-sub" style={{ color: "#A1493C", margin: "6px 0 0" }}>{error}</p>}
      {viewing !== null && viewing >= 0 && <MediaLightbox items={viewable} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />}
      {confirmRemove && (
        <ConfirmModal title="Excluir anexo" message="Excluir este anexo do treino?"
          onConfirm={() => { setItems((list) => list.filter((x) => x.id !== confirmRemove.id)); setConfirmRemove(null); }}
          onCancel={() => setConfirmRemove(null)} />
      )}
    </div>
  );
}

// Contador da semana, streak e mensagem motivacional.
function WeeklyStreakCard({ fitness, setFitness }) {
  const today = useToday();
  const target = normalizeTarget(fitness.weeklyTarget);
  const weekStart = weekStartOf(today);
  const count = countInWeek(fitness.done, today);
  const streak = weeklyStreak(fitness.done, target, today);
  const met = count >= target;
  const toggle = (date) => setFitness((current) => {
    const done = { ...(current.done || {}) };
    if (done[date]) delete done[date]; else done[date] = true;
    return { ...current, done };
  });
  const setTarget = (value) => setFitness((current) => ({ ...current, weeklyTarget: normalizeTarget(value) }));
  return (
    <div className={`cr-card cr-streak-card ${met ? "is-met" : ""}`}>
      <div className="cr-streak-top">
        <div>
          <p className="cr-label" style={{ margin: 0 }}>Treinos desta semana</p>
          <p className="cr-serif cr-streak-count">{count} <span>de {target}</span></p>
        </div>
        <div className="cr-streak-badge" title="Semanas seguidas cumprindo a meta">
          <Flame size={18} /> <strong>{streak}</strong> <span>{streak === 1 ? "semana seguida" : "semanas seguidas"}</span>
        </div>
      </div>
      <div className="cr-progress-track" style={{ marginTop: 10 }}>
        <div className="cr-progress-fill" style={{ width: `${Math.min(100, (count / target) * 100)}%`, background: progressColor((count / target) * 100) }} />
      </div>
      <p className="cr-streak-message" role="status">{met && <Trophy size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />}{weeklyMessage(count, target, streak)}</p>
      <div className="cr-streak-days" role="group" aria-label="Marque os dias em que treinou">
        {WEEKDAY_LABELS.map((label, i) => {
          const date = shiftDays(weekStart, i);
          const done = !!fitness.done?.[date];
          const future = date > today;
          return (
            <button key={date} type="button" className={`cr-streak-day ${done ? "done" : ""} ${date === today ? "today" : ""}`}
              aria-pressed={done} disabled={future} title={future ? "Dia ainda não chegou" : done ? "Desmarcar treino" : "Marcar treino como feito"}
              onClick={() => toggle(date)}>
              <span>{label}</span>
              {done ? <Check size={15} /> : <span className="cr-streak-day-num">{date.slice(8)}</span>}
            </button>
          );
        })}
      </div>
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", marginTop: 12 }}>
        <button type="button" className={`cr-btn ${fitness.done?.[today] ? "" : "primary"}`} onClick={() => toggle(today)}>
          <Check size={14} /> {fitness.done?.[today] ? "Treino de hoje feito (desmarcar)" : "Treinei hoje"}
        </button>
        <div className="cr-row" style={{ gap: 6 }}>
          <span className="cr-sub" style={{ margin: 0 }}>Meta semanal:</span>
          <button type="button" className="cr-btn ghost" aria-label="Diminuir meta semanal" disabled={target <= 1} onClick={() => setTarget(target - 1)}>−</button>
          <strong aria-live="polite">{target}x</strong>
          <button type="button" className="cr-btn ghost" aria-label="Aumentar meta semanal" disabled={target >= 7} onClick={() => setTarget(target + 1)}>+</button>
        </div>
      </div>
    </div>
  );
}

// Gráfico de linha simples com a evolução de uma medida.
function MeasureLineChart({ points, unit }) {
  if (points.length === 0) return <p className="cr-empty">Nenhum registro desta medida ainda.</p>;
  const W = 520, H = 190, P = { l: 40, r: 14, t: 26, b: 28 };
  const values = points.map((p) => p.value);
  let min = Math.min(...values), max = Math.max(...values);
  if (min === max) { min -= 1; max += 1; }
  const x = (i) => points.length === 1 ? (W + P.l - P.r) / 2 : P.l + (i * (W - P.l - P.r)) / (points.length - 1);
  const y = (v) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b);
  const line = points.map((p, i) => `${i ? "L" : "M"} ${x(i)} ${y(p.value)}`).join(" ");
  const fmtV = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const step = Math.max(1, Math.ceil(points.length / 6));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Evolução da medida" style={{ width: "100%", height: "auto", display: "block" }}>
      <line x1={P.l} x2={W - P.r} y1={H - P.b} y2={H - P.b} stroke="var(--line)" />
      <text x={P.l - 6} y={y(max)} textAnchor="end" dominantBaseline="middle" style={{ fontSize: 10, fill: "var(--ink-soft)" }}>{fmtV(max)}</text>
      <text x={P.l - 6} y={y(min)} textAnchor="end" dominantBaseline="middle" style={{ fontSize: 10, fill: "var(--ink-soft)" }}>{fmtV(min)}</text>
      <path d={line} fill="none" stroke="#8F1111" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={p.date + i}>
          <circle cx={x(i)} cy={y(p.value)} r={4} fill="#FFFDF8" stroke="#8F1111" strokeWidth={2}>
            <title>{`${fmtDateShort(p.date)}: ${fmtV(p.value)} ${unit || ""}`}</title>
          </circle>
          {(i % step === 0 || i === points.length - 1) && (
            <text x={x(i)} y={H - 10} textAnchor="middle" style={{ fontSize: 10, fill: "var(--ink-soft)" }}>{fmtDateShort(p.date)}</text>
          )}
        </g>
      ))}
      <text x={x(points.length - 1)} y={y(points[points.length - 1].value) - 10} textAnchor={points.length > 1 ? "end" : "middle"} style={{ fontSize: 11, fontWeight: 700, fill: "var(--ink)" }}>
        {fmtV(points[points.length - 1].value)} {unit}
      </text>
    </svg>
  );
}

function MeasureTypesModal({ types, onSave, onClose }) {
  const [list, setList] = useState(types);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const update = (id, field, value) => setList(list.map((t) => t.id === id ? { ...t, [field]: value } : t));
  const save = () => { onSave(list.filter((t) => t.name.trim()).map((t) => ({ ...t, name: t.name.trim(), unit: (t.unit || "").trim() }))); onClose(); };
  return (
    <Modal size="small" title="Tipos de medida" onClose={onClose}>
      {list.map((t) => (
        <div key={t.id} className="cr-row" style={{ marginBottom: 6 }}>
          <input className="cr-input" aria-label="Nome da medida" placeholder="Nome (ex: Panturrilha)" value={t.name} onChange={(e) => update(t.id, "name", e.target.value)} />
          <input className="cr-input" aria-label="Unidade" placeholder="cm" style={{ maxWidth: 80 }} value={t.unit || ""} onChange={(e) => update(t.id, "unit", e.target.value)} />
          <button type="button" className="cr-btn ghost danger" aria-label={`Excluir ${t.name || "medida"}`} title="Excluir" onClick={() => setConfirmRemove(t)}><Trash2 size={14} /></button>
        </div>
      ))}
      <button type="button" className="cr-btn" onClick={() => setList([...list, { id: uid(), name: "", unit: "cm" }])}><Plus size={14} /> Novo tipo de medida</button>
      <p className="cr-sub" style={{ fontSize: 12 }}>Excluir um tipo só o tira da tela; os valores já registrados continuam guardados nos registros.</p>
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="cr-btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="cr-btn primary" onClick={save}>Salvar</button>
      </div>
      {confirmRemove && (
        <ConfirmModal title="Excluir tipo de medida" message={`Excluir "${confirmRemove.name || "sem nome"}"?`}
          onConfirm={() => { setList(list.filter((t) => t.id !== confirmRemove.id)); setConfirmRemove(null); }} onCancel={() => setConfirmRemove(null)} />
      )}
    </Modal>
  );
}

function MeasureEntryModal({ entry, types, fitnessMedia, setFitnessMedia, onSave, onClose }) {
  const [form, setForm] = useState(() => entry || { id: uid(), date: todayStr(), values: {}, notes: "" });
  const save = () => { onSave({ ...form, values: Object.fromEntries(Object.entries(form.values || {}).filter(([, v]) => v !== "" && v !== null && v !== undefined)) }); onClose(); };
  return (
    <Modal size="small" title={entry ? "Editar medidas" : "Registrar medidas"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Data</label>
        <input type="date" className="cr-input" value={form.date} onChange={(e) => e.target.value && setForm({ ...form, date: e.target.value })} /></div>
      <div className="cr-measure-fields">
        {types.map((t) => (
          <div className="cr-field" key={t.id} style={{ margin: 0 }}>
            <label className="cr-label">{t.name}{t.unit ? ` (${t.unit})` : ""}</label>
            <input type="number" inputMode="decimal" step="0.1" className="cr-input" value={form.values?.[t.id] ?? ""}
              onChange={(e) => setForm({ ...form, values: { ...(form.values || {}), [t.id]: e.target.value === "" ? "" : Number(e.target.value) } })} />
          </div>
        ))}
      </div>
      <div className="cr-field" style={{ marginTop: 10 }}><label className="cr-label">Observação</label>
        <textarea className="cr-textarea" value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Como estou me sentindo, ciclo, horário da medição…" /></div>
      <MediaAttachments mediaKey={measureMediaKey(form.id)} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia}
        allowVideo={false} allowLinks={false} label="Foto de progresso" />
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="cr-btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="cr-btn primary" onClick={save}>Salvar</button>
      </div>
    </Modal>
  );
}

function MeasuresSection({ fitness, setFitness, fitnessMedia, setFitnessMedia }) {
  const types = fitness.measureTypes;
  const [chartType, setChartType] = useState(types[0]?.id || "");
  const [editing, setEditing] = useState(null);
  const [managing, setManaging] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [viewing, setViewing] = useState(null);
  const activeType = types.find((t) => t.id === chartType) || types[0];
  const sorted = [...fitness.measures].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const points = activeType ? [...sorted].reverse()
    .filter((m) => Number.isFinite(Number(m.values?.[activeType.id])) && m.values?.[activeType.id] !== "")
    .map((m) => ({ date: m.date, value: Number(m.values[activeType.id]) })) : [];
  const saveEntry = (entry) => setFitness((current) => ({
    ...current,
    measures: current.measures.some((m) => m.id === entry.id) ? current.measures.map((m) => m.id === entry.id ? entry : m) : [...current.measures, entry],
  }));
  const removeEntry = (entry) => {
    setFitness((current) => ({ ...current, measures: current.measures.filter((m) => m.id !== entry.id) }));
    setFitnessMedia((current) => { const items = { ...(current.items || {}) }; delete items[measureMediaKey(entry.id)]; return { ...current, items }; });
  };
  return (
    <div className="cr-card">
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}><Ruler size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />Medidas</h3>
        <div className="cr-row" style={{ gap: 6, flexWrap: "wrap" }}>
          <button type="button" className="cr-btn" onClick={() => setManaging(true)}><SettingsIcon size={13} /> Tipos de medida</button>
          <button type="button" className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Registrar medidas</button>
        </div>
      </div>
      {types.length > 0 && (
        <>
          <div className="cr-catchart-types" role="group" aria-label="Medida no gráfico" style={{ marginTop: 12 }}>
            {types.map((t) => (
              <button key={t.id} type="button" className={`cr-tabbtn ${activeType?.id === t.id ? "active" : ""}`} aria-pressed={activeType?.id === t.id}
                onClick={() => setChartType(t.id)}>{t.name}</button>
            ))}
          </div>
          <div style={{ marginTop: 10 }}><MeasureLineChart points={points} unit={activeType?.unit} /></div>
        </>
      )}
      <p className="cr-label" style={{ margin: "14px 0 6px" }}>Histórico</p>
      {sorted.length === 0 && <p className="cr-empty">Nenhuma medida registrada ainda.</p>}
      {sorted.map((m) => {
        const photos = (fitnessMedia.items?.[measureMediaKey(m.id)] || []).filter((x) => x.kind === "image");
        return (
          <div key={m.id} className="cr-measure-row">
            {photos[0]
              ? <button type="button" className="cr-media-thumb cr-measure-photo" aria-label="Ver foto de progresso" onClick={() => setViewing({ items: photos, index: 0 })}><img src={photos[0].src} alt="" /></button>
              : null}
            <div style={{ minWidth: 0, flex: 1 }}>
              <strong style={{ fontSize: 13.5 }}>{fmtDateBR(m.date)}</strong>
              <div className="cr-row" style={{ flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                {types.filter((t) => m.values?.[t.id] !== undefined && m.values?.[t.id] !== "").map((t) => (
                  <span key={t.id} className="cr-chip">{t.name}: {Number(m.values[t.id]).toLocaleString("pt-BR")} {t.unit}</span>
                ))}
              </div>
              {m.notes && <p className="cr-sub" style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>{m.notes}</p>}
            </div>
            <div className="cr-row" style={{ gap: 2, flex: "0 0 auto" }}>
              <button type="button" className="cr-btn ghost" aria-label="Editar registro" title="Editar" onClick={() => setEditing(m)}><Pencil size={14} /></button>
              <button type="button" className="cr-btn ghost danger" aria-label="Excluir registro" title="Excluir" onClick={() => setConfirmRemove(m)}><Trash2 size={14} /></button>
            </div>
          </div>
        );
      })}
      {editing && <MeasureEntryModal entry={editing === "new" ? null : editing} types={types} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia}
        onSave={saveEntry} onClose={() => setEditing(null)} />}
      {managing && <MeasureTypesModal types={types} onSave={(list) => setFitness((current) => ({ ...current, measureTypes: list }))} onClose={() => setManaging(false)} />}
      {confirmRemove && (
        <ConfirmModal title="Excluir registro" message={`Excluir as medidas de ${fmtDateBR(confirmRemove.date)} (e a foto de progresso)?`}
          onConfirm={() => { removeEntry(confirmRemove); setConfirmRemove(null); }} onCancel={() => setConfirmRemove(null)} />
      )}
      {viewing && <MediaLightbox items={viewing.items} index={viewing.index} onIndex={(i) => setViewing({ ...viewing, index: i })} onClose={() => setViewing(null)} />}
    </div>
  );
}

function FitnessGoalModal({ goal, types, onSave, onClose }) {
  const [form, setForm] = useState(() => goal || { id: uid(), name: "", deadline: "", status: "andamento", numeric: false, unit: "", start: "", current: "", target: "", measureTypeId: "" });
  const num = (v) => (v === "" ? "" : Number(v));
  const save = () => { if (!form.name.trim()) return; onSave({ ...form, name: form.name.trim() }); onClose(); };
  return (
    <Modal size="small" title={goal ? "Editar objetivo" : "Novo objetivo"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Objetivo</label>
        <input className="cr-input" autoFocus placeholder="ex: treinar 4x por semana, fazer o heel stretch" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Prazo (opcional)</label>
          <input type="date" className="cr-input" value={form.deadline || ""} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Status</label>
          <select className="cr-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="andamento">Em andamento</option><option value="concluido">Concluído</option>
          </select></div>
      </div>
      <label className="cr-row" style={{ gap: 8, fontSize: 13.5, cursor: "pointer", margin: "4px 0 10px" }}>
        <input type="checkbox" checked={!!form.numeric} onChange={(e) => setForm({ ...form, numeric: e.target.checked })} style={{ minHeight: 0 }} />
        Meta numérica (mostra barra de progresso)
      </label>
      {form.numeric && (
        <>
          <div className="cr-field"><label className="cr-label">Usar uma medida como valor atual (opcional)</label>
            <select className="cr-select" value={form.measureTypeId || ""} onChange={(e) => {
              const t = types.find((x) => x.id === e.target.value);
              setForm({ ...form, measureTypeId: e.target.value, unit: t ? t.unit : form.unit });
            }}>
              <option value="">Não, vou atualizar à mão</option>
              {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select></div>
          <div className="cr-measure-fields">
            <div className="cr-field" style={{ margin: 0 }}><label className="cr-label">Valor inicial</label>
              <input type="number" inputMode="decimal" className="cr-input" value={form.start} onChange={(e) => setForm({ ...form, start: num(e.target.value) })} /></div>
            {!form.measureTypeId && (
              <div className="cr-field" style={{ margin: 0 }}><label className="cr-label">Valor atual</label>
                <input type="number" inputMode="decimal" className="cr-input" value={form.current} onChange={(e) => setForm({ ...form, current: num(e.target.value) })} /></div>
            )}
            <div className="cr-field" style={{ margin: 0 }}><label className="cr-label">Meta</label>
              <input type="number" inputMode="decimal" className="cr-input" value={form.target} onChange={(e) => setForm({ ...form, target: num(e.target.value) })} /></div>
            <div className="cr-field" style={{ margin: 0 }}><label className="cr-label">Unidade</label>
              <input className="cr-input" placeholder="cm, kg, vezes…" value={form.unit || ""} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></div>
          </div>
        </>
      )}
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 12 }}>
        <button type="button" className="cr-btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="cr-btn primary" disabled={!form.name.trim()} onClick={save}>Salvar</button>
      </div>
    </Modal>
  );
}

function FitnessGoalsSection({ fitness, setFitness }) {
  const [editing, setEditing] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const latestMeasure = (typeId) => {
    const found = [...fitness.measures].sort((a, b) => (a.date < b.date ? 1 : -1)).find((m) => m.values?.[typeId] !== undefined && m.values?.[typeId] !== "");
    return found ? Number(found.values[typeId]) : "";
  };
  const save = (goal) => setFitness((current) => ({
    ...current,
    goals: current.goals.some((g) => g.id === goal.id) ? current.goals.map((g) => g.id === goal.id ? goal : g) : [...current.goals, goal],
  }));
  const toggleStatus = (goal) => save({ ...goal, status: goal.status === "concluido" ? "andamento" : "concluido" });
  const goals = [...fitness.goals].sort((a, b) => (a.status === "concluido") - (b.status === "concluido"));
  return (
    <div className="cr-card">
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}><Target size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />Objetivos</h3>
        <button type="button" className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo objetivo</button>
      </div>
      {goals.length === 0 && <p className="cr-empty" style={{ marginTop: 10 }}>Nenhum objetivo ainda. Ex.: "treinar 4x por semana", "fazer o heel stretch".</p>}
      <div style={{ marginTop: 8 }}>
        {goals.map((g) => {
          const current = g.numeric && g.measureTypeId ? latestMeasure(g.measureTypeId) : g.current;
          const pct = g.numeric ? numericGoalProgress(g.start, current, g.target) : null;
          const doneStatus = g.status === "concluido";
          return (
            <div key={g.id} className="cr-list-row" style={{ alignItems: "flex-start" }}>
              <div className={`cr-checkbox ${doneStatus ? "checked" : ""}`} role="checkbox" aria-checked={doneStatus} tabIndex={0}
                aria-label={doneStatus ? "Marcar como em andamento" : "Marcar como concluído"}
                onClick={() => toggleStatus(g)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleStatus(g); } }}>
                {doneStatus && <Check size={13} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, textDecoration: doneStatus ? "line-through" : "none", overflowWrap: "anywhere" }}>{g.name}</div>
                <div className="cr-row" style={{ flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                  <span className="cr-chip">{doneStatus ? "Concluído" : "Em andamento"}</span>
                  {g.deadline && <span className="cr-chip">até {fmtDateShort(g.deadline)}</span>}
                  {g.numeric && current !== "" && <span className="cr-chip">{Number(current).toLocaleString("pt-BR")} → {Number(g.target).toLocaleString("pt-BR")} {g.unit}</span>}
                </div>
                {pct !== null && (
                  <div style={{ marginTop: 6 }}>
                    <div className="cr-progress-track"><div className="cr-progress-fill" style={{ width: `${pct}%`, background: progressColor(pct) }} /></div>
                    <p className="cr-sub" style={{ margin: "4px 0 0", fontSize: 12 }}>{pct}% do caminho</p>
                  </div>
                )}
              </div>
              <div className="cr-row" style={{ gap: 2, flex: "0 0 auto" }}>
                <button type="button" className="cr-btn ghost" aria-label="Editar objetivo" title="Editar" onClick={() => setEditing(g)}><Pencil size={14} /></button>
                <button type="button" className="cr-btn ghost danger" aria-label="Excluir objetivo" title="Excluir" onClick={() => setConfirmRemove(g)}><Trash2 size={14} /></button>
              </div>
            </div>
          );
        })}
      </div>
      {editing && <FitnessGoalModal goal={editing === "new" ? null : editing} types={fitness.measureTypes} onSave={save} onClose={() => setEditing(null)} />}
      {confirmRemove && (
        <ConfirmModal title="Excluir objetivo" message={`Excluir o objetivo "${confirmRemove.name}"?`}
          onConfirm={() => { setFitness((current) => ({ ...current, goals: current.goals.filter((g) => g.id !== confirmRemove.id) })); setConfirmRemove(null); }}
          onCancel={() => setConfirmRemove(null)} />
      )}
    </div>
  );
}

// Card do Dashboard: o mesmo contador/mensagem do Treino semanal e os treinos planejados da semana.
function TrainingWeekWidget({ routines, setRoutines, fitness, setFitness, onOpen }) {
  const today = useToday();
  const weekStart = weekStartOf(today);
  const workoutSteps = [];
  routines.forEach((r) => (r.steps || []).forEach((step) => {
    if (isWorkoutRoutine(r) || stepCategoryId(step) === "treino") workoutSteps.push({ routine: r, step });
  }));
  const days = WEEKDAY_LABELS.map((label, i) => {
    const date = shiftDays(weekStart, i);
    return { label, date, items: workoutSteps.filter(({ step }) => stepDays(step).includes(i)) };
  }).filter((day) => day.items.length);
  // mesmo "feito" da rotina: marcar aqui aparece no Treino semanal e no calendário
  const toggle = (routine, stepId, date) => setRoutines && setRoutines(routines.map((r) => {
    if (r.id !== routine.id) return r;
    return { ...r, steps: r.steps.map((s) => {
      if (s.id !== stepId) return s;
      const log = { ...(s.log || {}) };
      if (log[date]) delete log[date]; else log[date] = true;
      return { ...s, log };
    }) };
  }));
  const openFromCard = (event) => {
    if (event.target.closest("button, input, label, .cr-checkbox, a")) return;
    if (onOpen) onOpen();
  };
  return (
    <div className="cr-training-widget" onClick={openFromCard} role="group" aria-label="Treino da semana">
      <div className="cr-row" style={{ justifyContent: "space-between", margin: "0 0 8px" }}>
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}><Dumbbell size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />Treino da semana</h3>
        <button type="button" className="cr-btn ghost" onClick={() => onOpen && onOpen()}>ver tudo</button>
      </div>
      <WeeklyStreakCard fitness={fitness} setFitness={setFitness} />
      <div className="cr-card" style={{ marginTop: 10 }}>
        <p className="cr-label" style={{ marginTop: 0 }}>Treinos planejados da semana</p>
        {days.length === 0 && <p className="cr-empty" style={{ margin: 0 }}>Nenhum treino planejado. Crie uma rotina com a categoria Treino.</p>}
        {days.map((day) => (
          <div key={day.date} className="cr-training-day">
            <span className={`cr-training-day-label ${day.date === today ? "is-today" : ""}`}>{day.label} {day.date.slice(8)}</span>
            <div style={{ display: "grid", gap: 2, flex: 1, minWidth: 0 }}>
              {day.items.map(({ routine, step }) => {
                const done = !!step.log?.[day.date];
                return (
                  <div key={routine.id + step.id} className="cr-row" style={{ gap: 8, flexWrap: "nowrap", minWidth: 0 }}>
                    <div className={`cr-checkbox ${done ? "checked" : ""}`} role="checkbox" aria-checked={done} tabIndex={0}
                      aria-label={`${stepLabel(step)}: ${done ? "feito" : "marcar como feito"}`}
                      onClick={() => toggle(routine, step.id, day.date)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(routine, step.id, day.date); } }}>
                      {done && <Check size={13} />}
                    </div>
                    <span style={{ fontSize: 13.5, textDecoration: done ? "line-through" : "none", opacity: done ? 0.7 : 1, overflowWrap: "anywhere" }}>
                      {stepLabel(step)}{stepRangeLabel(step) ? <span className="cr-sub" style={{ margin: 0 }}> · {stepRangeLabel(step)}</span> : null}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Aba "Treino semanal" dentro de Planejamento > Rotinas.
function WeeklyTrainingView({ routines, fitness, setFitness, fitnessMedia, setFitnessMedia, onOpenDay, onToggle, onEdit, onDelete, showDoneSteps, setShowDoneSteps }) {
  const workoutRoutines = routines.filter(isWorkoutRoutine);
  // etapas de treino que estão dentro de outras rotinas (ex.: "Academia" na rotina da manhã)
  const otherWorkoutSteps = [];
  routines.filter((r) => !isWorkoutRoutine(r)).forEach((r) => (r.steps || []).forEach((s) => {
    if (stepCategoryId(s) === "treino") otherWorkoutSteps.push({ routine: r, step: s });
  }));
  return (
    <div className="cr-training">
      <WeeklyStreakCard fitness={fitness} setFitness={setFitness} />
      <div>
        <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <div>
            <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}><Dumbbell size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />Registro dos treinos</h3>
            <p className="cr-sub" style={{ margin: "4px 0 0" }}>Abra um treino para registrar exercícios, observações, fotos e vídeos do dia.</p>
          </div>
          {workoutRoutines.length > 0 && (
            <button className="cr-btn ghost" onClick={() => setShowDoneSteps(!showDoneSteps)}>{showDoneSteps ? "Ocultar o que já fiz hoje" : "Mostrar o que já fiz hoje"}</button>
          )}
        </div>
        {workoutRoutines.length === 0 && otherWorkoutSteps.length === 0 && (
          <p className="cr-empty">Nenhuma rotina de treino ainda. Crie uma rotina e escolha a categoria Treino.</p>
        )}
        {workoutRoutines.length > 0 && (
          <div className="cr-grid cr-grid-2" style={{ marginTop: 10 }}>
            {workoutRoutines.map((r) => (
              <RoutineListCard key={r.id} r={r} showDoneSteps={showDoneSteps} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} onOpenDay={onOpenDay} />
            ))}
          </div>
        )}
        {otherWorkoutSteps.length > 0 && (
          <div className="cr-card" style={{ marginTop: 10 }}>
            <p className="cr-label" style={{ marginTop: 0 }}>Treinos em outras rotinas</p>
            <div className="cr-row" style={{ flexWrap: "wrap", gap: 6 }}>
              {otherWorkoutSteps.map(({ routine, step }) => (
                <button key={routine.id + step.id} type="button" className="cr-btn" onClick={() => onOpenDay({ routineId: routine.id, stepId: step.id })}>
                  {step.text || routine.name}{stepRangeLabel(step) ? ` · ${stepRangeLabel(step)}` : ""} <span className="cr-sub" style={{ margin: 0 }}>({routine.name})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="cr-training-grid">
        <FitnessGoalsSection fitness={fitness} setFitness={setFitness} />
        <MeasuresSection fitness={fitness} setFitness={setFitness} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia} />
      </div>
    </div>
  );
}

function RoutineModal({ routine, onSave, onClose }) {
  const [form, setForm] = useState(routine
    ? { ...routine, steps: routine.steps.map((st) => (st.start ? st : { ...st, ...stepStartEnd(st) })) }
    : { name: "", category: "", steps: [] });
  const autoStatus = useAutoSave(form, onSave, undefined);
  const addStep = () => setForm({ ...form, steps: [...form.steps, { id: uid(), text: "", time: "", start: "", end: "", category: "", days: [0, 1, 2, 3, 4, 5, 6], done: false }] });
  const setTimes = (id, patch) => setForm({ ...form, steps: form.steps.map((st) => {
    if (st.id !== id) return st;
    const n = { ...st, ...patch };
    n.time = n.start ? (n.end ? `${n.start} – ${n.end}` : n.start) : "";
    return n;
  }) });
  const updateStep = (id, field, value) => setForm({ ...form, steps: form.steps.map((s) => s.id === id ? { ...s, [field]: value } : s) });
  const removeStep = (id) => setForm({ ...form, steps: form.steps.filter((s) => s.id !== id) });
  const toggleDay = (step, day) => {
    const current = stepDays(step);
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort((a, b) => a - b);
    updateStep(step.id, "days", next.length ? next : current);
  };

  return (
    <Modal title={routine ? "Editar rotina" : "Nova rotina"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome da rotina</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ex: Rotina da manhã" /></div>
      <div className="cr-field"><label className="cr-label">Categoria</label>
        <ManagedSelect listKey="routineCategory" value={form.category || ""} emptyLabel="Sem categoria"
          onChange={(value) => setForm({ ...form, category: value })} /></div>
      <label className="cr-label">Etapas (marque os dias da semana em que cada uma acontece)</label>
      {form.steps.map((s) => {
        const days = stepDays(s);
        return (
          <div key={s.id} style={{ marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid var(--line)" }}>
            <div className="cr-row" style={{ marginBottom: 6 }}>
              <button className="cr-btn ghost" style={{ padding: "4px 6px" }} title="Subir etapa" disabled={form.steps.indexOf(s) === 0} onClick={() => setForm({ ...form, steps: moveItem(form.steps, form.steps.indexOf(s), -1) })}>↑</button>
              <button className="cr-btn ghost" style={{ padding: "4px 6px" }} title="Descer etapa" disabled={form.steps.indexOf(s) === form.steps.length - 1} onClick={() => setForm({ ...form, steps: moveItem(form.steps, form.steps.indexOf(s), 1) })}>↓</button>
              <input className="cr-input" placeholder="Etapa" value={s.text} onChange={(e) => updateStep(s.id, "text", e.target.value)} />
              <button className="cr-btn ghost danger" onClick={() => removeStep(s.id)}><Trash2 size={13} /></button>
            </div>
            <div className="cr-row" style={{ marginBottom: 6, flexWrap: "wrap", alignItems: "center" }}>
              <label className="cr-sub" style={{ margin: 0 }}>Início</label>
              <input type="time" className="cr-input" style={{ maxWidth: 120 }} value={s.start || ""} onChange={(e) => setTimes(s.id, { start: e.target.value })} />
              <label className="cr-sub" style={{ margin: 0 }}>Término</label>
              <input type="time" className="cr-input" style={{ maxWidth: 120 }} value={s.end || ""} onChange={(e) => setTimes(s.id, { end: e.target.value })} />
              <div style={{ minWidth: 220, flex: 1 }}>
                <ManagedSelect listKey="routineCategory" value={s.category || stepCategoryId(s)} onChange={(v) => updateStep(s.id, "category", v)} />
              </div>
            </div>
            <input className="cr-input" style={{ marginBottom: 6 }} placeholder="Descrição (opcional)" value={s.notes || ""}
              onChange={(e) => updateStep(s.id, "notes", e.target.value)} />
            <div className="cr-row" style={{ flexWrap: "wrap", gap: 4 }}>
              {WEEKDAY_LABELS.map((l, d) => (
                <button key={d} type="button" onClick={() => toggleDay(s, d)} className="cr-chip"
                  style={{ cursor: "pointer", border: "none", background: days.includes(d) ? "var(--clay)" : undefined, color: days.includes(d) ? "#fff" : undefined }}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <button className="cr-btn" style={{ marginBottom: 12 }} onClick={addStep}><Plus size={13} /> Adicionar etapa</button>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* BELEZA & AUTOCUIDADO                                                    */
/* ---------------------------------------------------------------------- */

function inferBeautyKind(b) {
  if (b.kind) return b.kind;
  const cat = (b.category || "").toLowerCase();
  if (cat.includes("procedimento") || cat.includes("tratamento")) return "procedimento";
  if (["cabelo", "vida organizada", "estilo e imagem pessoal", "olhos e sobrancelhas", "rosto", "corpo e confiança"].includes(cat)) return "objetivo";
  return "produto";
}

const PROC_STATUS_META = [
  { key: "quero", label: "Quero fazer" },
  { key: "vou", label: "Vou fazer" },
  { key: "avaliacao", label: "Comentei / estou avaliando" },
  { key: "jafiz", label: "Já fiz" },
  { key: "novamente", label: "Quero fazer novamente" },
  { key: "pausado", label: "Avaliação pausada" },
  { key: "nunca", label: "Nunca mais vou fazer" },
  { key: "talvez", label: "Talvez mais para frente" },
];

function inferProcStatus(b) {
  if (b.procStatus && b.procStatus !== "recorrente") return b.procStatus;
  if (b.procStatus === "recorrente") return "jafiz";
  const n = ((b.notes || "") + " " + (b.status || "")).toLowerCase();
  if (n.includes("faria de novo")) return "novamente";
  if (n.includes("interrompido")) return "pausado";
  if (n.includes("em andamento") || n.includes("manutenção") || n.includes("feito") || n.includes("comprei")) return "jafiz";
  return "quero";
}

// "Recorrentes" deixou de ser um status (agora é o botão "Procedimento recorrente?").
// Quem estava nele vira "Já fiz" e, se a frequência estava escrita nas observações, ela é aproveitada.
function normalizeProcedureStatuses(beauty) {
  let changed = false;
  const out = beauty.map((b) => {
    if (b.procStatus !== "recorrente") return b;
    changed = true;
    const text = ((b.notes || "") + " " + (b.frequency || "")).toLowerCase();
    const m = text.match(/a cada (\d+)\s*(?:meses|mes|mês)/);
    const next = { ...b, procStatus: "jafiz" };
    if (m && !b.recurring) { next.recurring = true; next.frequencyUnit = "meses"; next.frequencyValue = Number(m[1]); }
    return next;
  });
  return changed ? out : beauty;
}

// Move os itens de "produto/rotina" de Procedimentos Estéticos para a Wishlist
// (rodou uma vez, aditivo — não duplica nem apaga nada)
function migrateBeautyToWishlist(beauty, shopping) {
  const remaining = [];
  const moved = [];
  beauty.forEach((b) => {
    const kind = inferBeautyKind(b);
    if (kind === "produto") {
      moved.push({
        id: uid(), name: b.name, category: b.category || "", store: "", price: Number(b.cost) || 0,
        priority: "media", link: b.link || "", status: "desejado", desiredDate: "", notes: b.notes || "",
      });
    } else {
      remaining.push({ ...b, kind, procStatus: kind === "procedimento" ? inferProcStatus(b) : undefined });
    }
  });
  return { beauty: remaining, shopping: [...moved, ...shopping] };
}

// Move os "objetivos" de Procedimentos Estéticos para Self-Care & Bem-estar —
// Procedimentos Estéticos passa a ser só sobre procedimentos de verdade.
function migrateBeautyObjectivesToSelfcare(beauty, selfcare) {
  const remaining = [];
  const moved = [];
  beauty.forEach((b) => {
    const kind = inferBeautyKind(b);
    if (kind === "objetivo") {
      const content = [b.goal, b.notes].filter(Boolean).join(" — ") || b.name;
      moved.push({ id: uid(), title: b.name, category: b.category || "objetivo estético", content, image: b.image || "" });
    } else {
      remaining.push(b);
    }
  });
  return { beauty: remaining, selfcare: [...moved, ...selfcare] };
}

// Nomes específicos que são produtos, não procedimentos — some pra Wishlist
// mesmo que já estivessem marcados como procedimento (dados antigos importados errado).
const KNOWN_PRODUCT_NAMES = [
  "blush", "mousse de limpeza", "protetor solar neides", "creme ácido glicólico",
  "gel definidor", "creme de cabelo", "tratamento noturno", "leave-in", "leave in",
  "creme de definição",
];
// Palavras que, aparecendo no nome, indicam produto (não procedimento) — usado só
// pra identificar itens antigos/importados sem marcação, nunca bloqueia o que a
// usuária cadastra manualmente daqui pra frente.
const PRODUCT_NAME_HINTS = ["creme", "gel ", "protetor solar", "leave-in", "leave in", "mousse", "blush", "shampoo", "condicionador", "hidratante", "sérum", "serum"];

function looksLikeProductName(name) {
  const n = (name || "").toLowerCase();
  if (KNOWN_PRODUCT_NAMES.includes(n)) return true;
  return PRODUCT_NAME_HINTS.some((hint) => n.includes(hint));
}

function migrateNamedProductsToWishlist(beauty, shopping) {
  const remaining = [];
  const moved = [];
  beauty.forEach((b) => {
    if (looksLikeProductName(b.name)) {
      moved.push({
        id: uid(), name: b.name, category: b.category || "", store: "", price: Number(b.cost) || 0,
        priority: "media", link: b.link || "", status: "desejado", desiredDate: "", notes: b.notes || "",
      });
    } else {
      remaining.push(b);
    }
  });
  return { beauty: remaining, shopping: [...moved, ...shopping] };
}

// Converte procedimentos do formato antigo (frequencyMonths, campos soltos) pro
// novo formato com histórico de realizações e frequência em unidade+valor.
function migrateBeautyToHistoryFormat(beauty) {
  return beauty.map((b) => {
    if (b.history) return b; // já está no formato novo
    const hasOldFrequency = !!b.frequencyMonths;
    const history = b.dateDone
      ? [{ id: uid(), date: b.dateDone, professional: b.professional || "", clinic: "", cost: Number(b.cost) || 0, notes: b.notes || "", result: b.result || "" }]
      : [];
    return {
      ...b,
      recurring: hasOldFrequency,
      frequencyUnit: "meses",
      frequencyValue: hasOldFrequency ? Number(b.frequencyMonths) : "",
      alertDays: DEFAULT_ALERT_DAYS,
      history,
    };
  });
}

// Classificação automática: o que é produto/objetivo (e não procedimento) sai de
// Procedimentos Estéticos. Só mexe em itens vindos do Notion ou sem status de procedimento,
// então nada que você cadastrou como procedimento é movido por engano.
const PRODUCT_CATEGORIES = ["skin care", "hair care", "skincare", "haircare", "maquiagem", "makeup", "produto", "produtos"];
const STRONG_PRODUCT_HINTS = ["protetor solar", "leave-in", "leave in", "mousse", "blush", "balm", "gel definidor", "creme ", "creme(", "creamy", "shampoo", "condicionador", "hidratante", "sérum", "serum", "batom", "tratamento noturno"];

function isProductItem(b) {
  if (!(b.notionImported || !b.procStatus)) return false;
  const name = (b.name || "").trim().toLowerCase();
  const cat = (b.category || "").trim().toLowerCase();
  if (KNOWN_PRODUCT_NAMES.includes(name)) return true;
  if (PRODUCT_CATEGORIES.includes(cat)) return true;
  const procCategory = cat.includes("procedimento") || cat.includes("tratamento est");
  return !procCategory && STRONG_PRODUCT_HINTS.some((h) => (name + " ").includes(h));
}

function rerouteBeautyItems(beauty, shopping, selfcare) {
  const keep = [];
  const toShop = [];
  const toSelf = [];
  beauty.forEach((b) => {
    if (isProductItem(b)) toShop.push(b);
    else if ((b.notionImported || !b.procStatus) && inferBeautyKind(b) === "objetivo") toSelf.push(b);
    else keep.push(b);
  });
  const shopNames = new Set(shopping.map((s) => (s.name || "").trim().toLowerCase()));
  const selfTitles = new Set(selfcare.map((s) => (s.title || "").trim().toLowerCase()));
  const newShop = [];
  toShop.forEach((b) => {
    const key = (b.name || "").trim().toLowerCase();
    if (shopNames.has(key)) return;
    shopNames.add(key);
    newShop.push({
      id: uid(), name: b.name, category: b.category || "", store: "", price: Number(b.cost) || 0,
      priority: "media", link: b.link || "", kind: "rotina", status: parseProductStatus(b.notes) || "ainda tem",
      desiredDate: "", notes: b.notes || "",
    });
  });
  const newSelf = [];
  toSelf.forEach((b) => {
    const key = (b.name || "").trim().toLowerCase();
    if (selfTitles.has(key)) return;
    selfTitles.add(key);
    newSelf.push({
      id: uid(), title: b.name, category: b.category || "objetivo estético",
      content: [b.goal, b.notes].filter(Boolean).join(" · ") || b.name, image: b.image || "",
    });
  });
  return {
    beauty: keep,
    shopping: newShop.length ? [...newShop, ...shopping] : shopping,
    selfcare: newSelf.length ? [...newSelf, ...selfcare] : selfcare,
    changed: toShop.length > 0 || toSelf.length > 0,
  };
}

function addDaysStr(dateStr, days) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + Number(days));
  return localDateStr(d);
}

const FREQUENCY_PRESETS = [
  { key: "semanal", label: "Semanal", unit: "dias", value: 7 },
  { key: "quinzenal", label: "Quinzenal", unit: "dias", value: 14 },
  { key: "mensal", label: "Mensal", unit: "meses", value: 1 },
  { key: "2meses", label: "A cada 2 meses", unit: "meses", value: 2 },
  { key: "3meses", label: "A cada 3 meses", unit: "meses", value: 3 },
  { key: "6meses", label: "A cada 6 meses", unit: "meses", value: 6 },
  { key: "anual", label: "Anual", unit: "meses", value: 12 },
  { key: "custom", label: "Personalizada (em dias)", unit: "dias", value: null },
];

const ALERT_DAYS_OPTIONS = [30, 14, 7, 3, 0];
const DEFAULT_ALERT_DAYS = [14, 7, 0];

function nextMaintenanceDate(dateDone, frequencyUnit, frequencyValue) {
  if (!dateDone || !frequencyValue) return null;
  return frequencyUnit === "meses" ? addMonths(dateDone, Number(frequencyValue)) : addDaysStr(dateDone, Number(frequencyValue));
}

// Calcula o status de manutenção com base nos dias de antecedência configurados
// pela usuária (ex: avisar 30/14/7/3/0 dias antes).
function rawMaintenanceStatus(b) {
  if (!b.recurring) return null;
  const next = nextMaintenanceDate(b.dateDone, b.frequencyUnit, b.frequencyValue);
  if (!next) return null;
  const today = todayStr();
  const daysUntil = Math.round((new Date(next + "T00:00:00") - new Date(today + "T00:00:00")) / 86400000);
  if (daysUntil < 0) return { level: "atrasado", date: next, daysUntil };
  const sortedAlerts = (b.alertDays && b.alertDays.length ? b.alertDays : DEFAULT_ALERT_DAYS).slice().sort((x, y) => x - y);
  if (daysUntil === 0) return { level: "hoje", date: next, daysUntil: 0 };
  const closest = sortedAlerts.filter((n) => daysUntil <= n).sort((x, y) => x - y)[0];
  if (closest !== undefined) return { level: "proxima", date: next, daysUntil, threshold: closest };
  return { level: "em dia", date: next, daysUntil };
}

// Bolinha do card: com sessão futura (app ou Google Agenda) não há alerta; "nunca mais"/pausado também não.
function maintenanceStatus(b, today = todayStr()) {
  const m = rawMaintenanceStatus(b);
  if (!m) return null;
  const booked = procedureNextSession(b, today);
  if (booked) return { level: "agendado", date: booked.date, maintenanceDate: m.date };
  if (!procedureMaintenanceDate(b) && m.level !== "em dia") return null;
  return m;
}

// Cards que mostravam alerta (bolinha vermelha/amarela) mesmo com sessão marcada ou status "nunca mais"/pausado.
function procedureHadImproperAlert(b, today = todayStr()) {
  const raw = rawMaintenanceStatus(b);
  if (!raw || raw.level === "em dia") return false;
  const now = maintenanceStatus(b, today);
  return !now || now.level === "agendado" || now.level === "em dia";
}

function statusMessage(m, name) {
  if (!m) return "";
  if (m.level === "atrasado") return `⚠️ Manutenção atrasada: seu(a) ${name} está atrasado(a) desde ${fmtDateShort(m.date)}.`;
  if (m.level === "hoje") return `✨ Está na hora de fazer seu(a) ${name} novamente!`;
  if (m.level === "proxima") return `Seu(a) ${name} está chegando na data de manutenção (${fmtDateShort(m.date)}, faltam ${m.daysUntil}d).`;
  return `Em dia, próxima manutenção em ${fmtDateShort(m.date)}.`;
}

// Gera e baixa um arquivo .ics (compatível com Google Calendar, Apple Calendar etc.)
// pra usuária importar manualmente. Nunca cria evento sozinho, é sempre uma ação dela.
async function downloadICS(title, dateStr, notes) {
  const dt = dateStr.replace(/-/g, "");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Central//Procedimentos//PT",
    "BEGIN:VEVENT",
    `UID:${uid()}@central`,
    `DTSTART;VALUE=DATE:${dt}`,
    `DTEND;VALUE=DATE:${dt}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${(notes || "").replace(/\n/g, "\\n")}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  try {
    const blob = new Blob([ics], { type: "text/calendar" });
    await shareOrDownloadFile(blob, `${title.replace(/[^a-z0-9]+/gi, "-")}.ics`, title);
  } catch (e) {
    notify("Não consegui gerar o arquivo do calendário. Copie a data manualmente: " + fmtDateShort(dateStr));
  }
}

const REGION_OPTIONS = ["Facial", "Corporal"];
const DEGREE_OPTIONS = ["Invasivo", "Minimamente invasivo", "Não invasivo"];
const PRICE_BANDS = ["Sem valor", "Até R$ 150", "R$ 151 a 400", "R$ 401 a 800", "R$ 801 a 1.500", "Acima de R$ 1.500"];

function priceBand(cost) {
  const c = Number(cost) || 0;
  if (c <= 0) return "Sem valor";
  const bands = getPriceBands();
  const hit = bands.find((b) => b.max !== null && b.max !== undefined && b.max !== "" && c <= Number(b.max)) || bands.find((b) => b.max === null || b.max === undefined || b.max === "");
  return hit ? hit.name : "Sem faixa";
}

// Facial ou corporal: usa o que você marcou; se não marcou, tenta entender pelo nome/área.
function inferRegion(b) {
  if (b.region) return b.region;
  const t = ((b.name || "") + " " + (b.bodyArea || "") + " " + (b.category || "") + " " + (b.goal || "")).toLowerCase();
  const body = ["glúte", "glute", "abdôm", "abdom", "criolip", "drenagem", "depila", "lipo", "coxa", "perna", "braço", "corporal", "celulite", "barriga", "bumbum", "costas", "modelagem", "volumizador"];
  const face = ["facial", "rosto", "lash", "cílio", "cilio", "sobrancelh", "labial", "lábio", "labio", "nariz", "olho", "olheira", "botox", "skinbooster", "testa", "dental", "dente", "nanoblading", "micropigment", "pálpebra", "face", "liplase", "bigode", "ácido hialurônico", "acido hialuronico"];
  if (body.some((k) => t.includes(k))) return "Corporal";
  if (face.some((k) => t.includes(k))) return "Facial";
  return "";
}

function instagramUrl(v) {
  if (!v) return "";
  const t = v.trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (/^(?:www\.)?instagram\.com(?:\/|$)/i.test(t)) return "https://" + t;
  return "https://instagram.com/" + t.replace(/^@/, "").replace(/\/$/, "");
}
function siteUrl(v) {
  if (!v) return "";
  const t = v.trim();
  return /^https?:\/\//i.test(t) ? t : "https://" + t;
}
function mapsUrl(addr) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addr || ""); }

function placeOf(b, places) {
  return (places || []).find((p) => p.id === b.placeId) || null;
}

// Faixa do topo de Procedimentos: sessões já agendadas e o que está na hora de marcar.
const DEFAULT_BOOKING_WARN_DAYS = 15;
const daysBetween = (from, to) => Math.round((new Date(to + "T00:00:00") - new Date(from + "T00:00:00")) / 86400000);

// Sessões feitas: sessões da agenda com data passada (ou o histórico de realizações, sem agenda).
function procedureDoneSessions(b, today = todayStr()) {
  const gcal = (b.gcalSessions || []).filter((session) => (session.start || "").slice(0, 10) < today).length;
  return (b.gcalSessions || []).length ? gcal : (b.history || []).length;
}

// Próxima manutenção de um procedimento recorrente (última realização + intervalo entre sessões).
function procedureMaintenanceDate(b) {
  const status = String(inferProcStatus(b) || "").toLowerCase();
  if (status === "nunca" || status.startsWith("paus") || !b.recurring) return "";
  const due = nextMaintenanceDate(b.dateDone, b.frequencyUnit, b.frequencyValue) || "";
  return due && !(b.dateDone && b.dateDone >= due) ? due : "";
}

// Faltam sessões (número de sessões maior que as feitas) e nenhuma está agendada.
function procedureMissingSessions(b, today) {
  const status = String(inferProcStatus(b) || "").toLowerCase();
  if (status === "nunca" || status.startsWith("paus")) return 0;
  const planned = Number(b.plannedSessions) || 0;
  if (planned <= 1) return 0;
  return Math.max(0, planned - procedureDoneSessions(b, today));
}

// Sessões do Google Agenda ainda por vir (de hoje em diante)
function upcomingGcalSessions(b, today = todayStr()) {
  return (b.gcalSessions || []).filter((session) => (session.start || "").slice(0, 10) >= today)
    .sort((x, y) => x.start.localeCompare(y.start));
}

function buildProcedureAlerts(procedures, today, warnDays) {
  const upcoming = [
    ...procedures
      .filter((b) => b.scheduledDate && b.scheduledDate >= today)
      .map((b) => ({ key: `app:${b.id}`, b, date: b.scheduledDate, time: b.scheduledTime || "", days: daysBetween(today, b.scheduledDate), place: b._place || b.clinic || "" })),
    ...procedures.flatMap((b) => upcomingGcalSessions(b, today).map((session) => {
      const date = session.start.slice(0, 10);
      return { key: `gcal:${session.key}`, b, date, time: session.allDay ? "" : gcalTimeOf(session.start), days: daysBetween(today, date),
        place: session.loc || b._place || b.clinic || "", fromGoogle: true, title: cleanSelfCareTitle(session.title) };
    })),
  ]
    // a mesma sessão marcada no app e no Google (mesmo dia) aparece uma vez só
    .filter((item, index, all) => !(item.fromGoogle === undefined && all.some((other) => other.fromGoogle && other.b.id === item.b.id && other.date === item.date)))
    .sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
  // "Para marcar em breve": sem nenhuma sessão agendada (no app ou na agenda) e
  // (a) com sessões restantes, ou (b) recorrente com a manutenção chegando (prazo de aviso configurável).
  const toBook = procedures
    .filter((b) => !procedureHasFutureSession(b, today))
    .map((b) => {
      const missing = procedureMissingSessions(b, today);
      const date = procedureMaintenanceDate(b);
      const days = date ? daysBetween(today, date) : null;
      return { b, missing, date: date && days <= warnDays ? date : "", days };
    })
    .filter((x) => x.missing > 0 || x.date)
    .sort((x, y) => (x.date || "9999").localeCompare(y.date || "9999"));
  return { upcoming, toBook };
}

function ProcedureAlertsStrip({ procedures, warnDays, onWarnDays, onOpen, onSchedule, onRegister }) {
  const today = useToday();
  const { upcoming, toBook } = buildProcedureAlerts(procedures, today, warnDays);
  const when = (days) => (days === 0 ? "hoje" : days === 1 ? "amanhã" : "");
  const warnControl = (
    <label className="cr-proc-alerts-warn">
      Avisar
      <input type="number" min="0" max="365" className="cr-input" aria-label="Dias de antecedência para avisar" value={warnDays}
        onChange={(event) => onWarnDays(Math.max(0, Math.min(365, Math.round(Number(event.target.value) || 0))))} />
      dias antes
    </label>
  );
  if (upcoming.length === 0 && toBook.length === 0) {
    return (
      <div className="cr-proc-alerts is-empty">
        <span className="cr-sub" style={{ margin: 0 }}><CalendarDays size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />Nenhuma sessão agendada e nada para marcar por enquanto.</span>
        {warnControl}
      </div>
    );
  }
  return (
    <div className="cr-proc-alerts">
      <section className="cr-proc-alerts-col" aria-label="Próximas sessões">
        <h3 className="cr-serif"><CalendarDays size={15} /> Próximas sessões</h3>
        {upcoming.length === 0 && <p className="cr-sub" style={{ margin: 0 }}>Nenhuma sessão agendada.</p>}
        {upcoming.map(({ key, b, date, time, days, place, fromGoogle }) => (
          <button key={key} type="button" className={`cr-proc-alert-item ${days <= 7 ? "is-soon" : ""}`} onClick={() => onOpen(b)}>
            <span className="cr-proc-alert-name">
              {b.name || "Procedimento"}
              {fromGoogle && <span className="cr-gcal-badge" title="Sessão vinda do Google Agenda" aria-label="Do Google Agenda"><CalendarDays size={12} /></span>}
            </span>
            <span className="cr-proc-alert-meta">
              {when(days) && <strong className="cr-proc-alert-badge">{when(days)}</strong>}
              {fmtDateBR(date)}{time ? ` às ${time}` : ""}{place ? ` · ${place}` : ""}
            </span>
          </button>
        ))}
      </section>
      <section className="cr-proc-alerts-col is-attention" aria-label="Para marcar em breve">
        <h3 className="cr-serif"><Bell size={15} /> Para marcar em breve</h3>
        {toBook.length === 0 && <p className="cr-sub" style={{ margin: 0 }}>Nada para marcar agora.</p>}
        {toBook.map(({ b, date, days, missing }) => (
          <div key={b.id} className={`cr-proc-alert-item is-book ${date && days < 0 ? "is-late" : ""}`} role="button" tabIndex={0}
            onClick={() => onOpen(b)} onKeyDown={(event) => { if (event.target === event.currentTarget && event.key === "Enter") onOpen(b); }}>
            <span className="cr-proc-alert-name">{b.name || "Procedimento"}</span>
            <span className="cr-proc-alert-meta">
              {date
                ? (days < 0 ? `manutenção prevista para ${fmtDateBR(date)} · passou há ${-days} ${-days === 1 ? "dia" : "dias"}`
                  : days === 0 ? "manutenção prevista para hoje" : `manutenção prevista para ${fmtDateBR(date)} · faltam ${days} ${days === 1 ? "dia" : "dias"}`)
                : `${procedureDoneSessions(b, today)} de ${Number(b.plannedSessions)} sessões feitas · ${missing === 1 ? "falta 1" : `faltam ${missing}`}, nenhuma agendada`}
            </span>
            <span className="cr-row" style={{ gap: 4, flexWrap: "wrap" }}>
              <button type="button" className="cr-btn primary cr-proc-alert-action" title="Informe a data da sessão que você já marcou" onClick={(event) => { event.stopPropagation(); onSchedule(b, date); }}>
                <CalendarDays size={13} /> Já marquei
              </button>
              <button type="button" className="cr-btn ghost cr-proc-alert-action" onClick={(event) => { event.stopPropagation(); onRegister(b); }}>Já fiz</button>
            </span>
          </div>
        ))}
        {warnControl}
      </section>
    </div>
  );
}

function ScheduleSessionModal({ item, suggestedDate, onSave, onClose }) {
  const today = todayStr();
  const [date, setDate] = useState(item.scheduledDate || (suggestedDate && suggestedDate >= today ? suggestedDate : today));
  const [time, setTime] = useState(item.scheduledTime || "");
  return (
    <Modal size="small" title={`Já marquei: ${item.name || "procedimento"}`} onClose={onClose}>
      <p className="cr-sub" style={{ marginTop: 0 }}>Informe a data da sessão. Ela entra em "Próximas sessões" e o aviso de marcar some.</p>
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Data da sessão</label>
          <input type="date" className="cr-input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="cr-field" style={{ flex: "1 1 110px" }}><label className="cr-label">Horário (opcional)</label>
          <input type="time" className="cr-input" value={time} onChange={(e) => setTime(e.target.value)} /></div>
      </div>
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button type="button" className="cr-btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="cr-btn primary" disabled={!date} onClick={() => { onSave(date, time); onClose(); }}>Salvar agendamento</button>
      </div>
    </Modal>
  );
}

function BeautyRemoveModal({ item, linkedCount, onConfirm, onCancel }) {
  const [removeFinance, setRemoveFinance] = useState(false);
  return (
    <Modal size="small" title="Excluir procedimento" onClose={onCancel}>
      <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>Excluir "{item.name || "procedimento"}"?</p>
      {linkedCount > 0 && (
        <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap", marginBottom: 10 }}>
          <input type="checkbox" checked={removeFinance} onChange={(event) => setRemoveFinance(event.target.checked)} style={{ minHeight: 0 }} />
          <span style={{ fontSize: 14 }}>Excluir também o lançamento vinculado em Finanças{linkedCount > 1 ? ` (${linkedCount} parcelas)` : ""}</span>
        </label>
      )}
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button type="button" className="cr-btn" onClick={onCancel}>Cancelar</button>
        <button type="button" className="cr-btn primary" style={{ background: "#A1493C" }} onClick={() => onConfirm(removeFinance)}>Excluir</button>
      </div>
    </Modal>
  );
}

// Gastos realizados de um procedimento: histórico de realizações ou, sem histórico, a última realização.
// Realizações (valores já pagos) de um procedimento. Com vínculo em Finanças, vêm dos lançamentos pagos
// (o dado financeiro é sempre o lançamento); sem vínculo, do histórico ou da última realização.
function procedureSpendRecords(b, finance = []) {
  if (b.financeLink?.key) {
    const linked = (finance || []).filter((entry) => financeLinkKey(entry) === b.financeLink.key);
    if (linked.length) {
      return linked.filter((entry) => entry.status === "pago" && entry.date)
        .map((entry) => ({ date: entry.date, amount: Number(entry.amount) || 0 }));
    }
  }
  const history = Array.isArray(b.history) ? b.history : [];
  if (history.length) return history.filter((entry) => entry.date).map((entry) => ({ date: entry.date, amount: Number(entry.cost) || 0 }));
  return b.dateDone ? [{ date: b.dateDone, amount: Number(b.cost) || 0 }] : [];
}

// Datas de sessões feitas (histórico, última realização e sessões passadas da agenda).
function procedureDoneDates(b, today) {
  return Array.from(new Set([
    ...(b.history || []).map((entry) => entry.date),
    b.dateDone,
    ...(b.gcalSessions || []).map((session) => (session.start || "").slice(0, 10)).filter((date) => date < today),
  ].filter(Boolean))).sort();
}

const ANALYSIS_PERIODS = [
  { id: "mes", label: "Este mês" }, { id: "3m", label: "3 meses" }, { id: "ano", label: "Este ano" }, { id: "tudo", label: "Tudo" },
];

function RankingBars({ items, format }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  if (!items.length) return <p className="cr-empty" style={{ margin: "6px 0" }}>Sem dados.</p>;
  return (
    <div className="cr-catchart-hbars">
      {items.map((item) => (
        <button key={item.id} type="button" className="cr-catchart-hbar cr-analysis-bar" onClick={item.onClick} title="Abrir o procedimento">
          <span className="cr-catchart-hbar-label">{item.label}</span>
          <div className="cr-catchart-hbar-track"><div className="cr-catchart-hbar-fill" style={{ width: `${Math.max(3, (item.value / max) * 100)}%`, background: "#C77B6C" }} /></div>
          <span className="cr-catchart-hbar-value">{format(item.value)}</span>
        </button>
      ))}
    </div>
  );
}

function ProcedureAnalysis({ procedures, onOpen, finance = [] }) {
  const today = useToday();
  const [period, setPeriod] = useState("ano");
  const [category, setCategory] = useState("todas");
  const [priceMetric, setPriceMetric] = useState("total");
  const [priceOrder, setPriceOrder] = useState("desc");
  const start = period === "mes" ? `${today.slice(0, 7)}-01`
    : period === "3m" ? addDays(today, -90)
    : period === "ano" ? `${today.slice(0, 4)}-01-01` : "0000-00-00";
  const inPeriod = (date) => !!date && date >= start && date <= today;
  const categories = getList("procCategory");
  const list = procedures.filter((b) => category === "todas" || (category === "" ? !b.category : b.category === category));
  const open = (b) => () => onOpen(b);

  const priced = list
    .map((b) => ({ id: b.id, label: b.name || "Sem nome", value: priceMetric === "total" ? procedureTotal(b) : Number(b.cost) || 0, onClick: open(b) }))
    .filter((item) => item.value > 0)
    .sort((a, b) => (priceOrder === "desc" ? b.value - a.value : a.value - b.value));
  const sessionsInPeriod = (b) => procedureDoneDates(b, today).filter(inPeriod).length;
  const mostDone = list.map((b) => ({ id: b.id, label: b.name || "Sem nome", value: sessionsInPeriod(b), onClick: open(b) }))
    .filter((item) => item.value > 0).sort((a, b) => b.value - a.value).slice(0, 8);
  const onlyOnce = list.filter((b) => procedureDoneDates(b, today).length === 1);

  const records = list.flatMap((b) => procedureSpendRecords(b, finance).map((r) => ({ ...r, b })));
  const sumIn = (pred) => records.filter((r) => pred(r.date)).reduce((t, r) => t + r.amount, 0);
  const monthTotal = sumIn((d) => d.slice(0, 7) === today.slice(0, 7));
  const yearTotal = sumIn((d) => d.slice(0, 4) === today.slice(0, 4));
  const periodRecords = records.filter((r) => inPeriod(r.date));
  const periodTotal = periodRecords.reduce((t, r) => t + r.amount, 0);
  const paidSessions = periodRecords.filter((r) => r.amount > 0);
  const average = paidSessions.length ? paidSessions.reduce((t, r) => t + r.amount, 0) / paidSessions.length : 0;
  const byCategory = new Map();
  periodRecords.forEach((r) => {
    const key = r.b.category || "Sem categoria";
    byCategory.set(key, (byCategory.get(key) || 0) + r.amount);
  });
  const categoryBars = [...byCategory].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ id: key, label: listName("procCategory", key) || key, value, onClick: () => setCategory(key === "Sem categoria" ? "" : key) }));

  const latest = list.map((b) => ({ b, date: procedureDoneDates(b, today).at(-1) })).filter((x) => x.date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const next = list.flatMap((b) => [
    ...(b.scheduledDate && b.scheduledDate >= today ? [{ b, date: b.scheduledDate, time: b.scheduledTime || "" }] : []),
    ...upcomingGcalSessions(b, today).map((session) => ({ b, date: session.start.slice(0, 10), time: session.allDay ? "" : gcalTimeOf(session.start) })),
  ]).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];

  return (
    <div className="cr-analysis">
      <div className="cr-row" style={{ flexWrap: "wrap", gap: 8, margin: "14px 0" }}>
        <div className="cr-catchart-types" role="group" aria-label="Período">
          {ANALYSIS_PERIODS.map((option) => (
            <button key={option.id} type="button" className={`cr-tabbtn ${period === option.id ? "active" : ""}`} aria-pressed={period === option.id} onClick={() => setPeriod(option.id)}>{option.label}</button>
          ))}
        </div>
        <select className="cr-select" style={{ maxWidth: 220 }} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filtrar por categoria">
          <option value="todas">Todas as categorias</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          <option value="">Sem categoria</option>
        </select>
      </div>
      <div className="cr-grid cr-grid-3" style={{ marginBottom: 16 }}>
        <div className="cr-card"><p className="cr-label">Gasto este mês</p><p className="cr-serif" style={{ fontSize: 22, margin: 0 }}>{fmtBRL(monthTotal)}</p></div>
        <div className="cr-card"><p className="cr-label">Gasto este ano</p><p className="cr-serif" style={{ fontSize: 22, margin: 0 }}>{fmtBRL(yearTotal)}</p></div>
        <div className="cr-card"><p className="cr-label">Valor médio por sessão (período)</p><p className="cr-serif" style={{ fontSize: 22, margin: 0 }}>{average > 0 ? fmtBRL(average) : "—"}</p></div>
        <button type="button" className="cr-card cr-summary-block" disabled={!latest} onClick={() => latest && onOpen(latest.b)}>
          <span className="cr-label">Procedimento mais recente</span>
          <span className="cr-summary-value is-compact">{latest ? `${latest.b.name} · ${fmtDateBR(latest.date)}` : "—"}</span>
        </button>
        <button type="button" className="cr-card cr-summary-block" disabled={!next} onClick={() => next && onOpen(next.b)}>
          <span className="cr-label">Próximo agendado</span>
          <span className="cr-summary-value is-compact">{next ? `${next.b.name} · ${fmtDateBR(next.date)}${next.time ? ` ${next.time}` : ""}` : "—"}</span>
        </button>
        <div className="cr-card"><p className="cr-label">Gasto no período</p><p className="cr-serif" style={{ fontSize: 22, margin: 0 }}>{fmtBRL(periodTotal)}</p></div>
      </div>
      <div className="cr-training-grid">
        <div className="cr-card">
          <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
            <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>{priceOrder === "desc" ? "Mais caros" : "Mais baratos"}</h3>
            <div className="cr-row" style={{ gap: 6, flexWrap: "wrap" }}>
              <select className="cr-select" style={{ width: "auto" }} value={priceMetric} onChange={(e) => setPriceMetric(e.target.value)} aria-label="Valor usado no ranking">
                <option value="total">Valor total</option><option value="sessao">Valor por sessão</option>
              </select>
              <select className="cr-select" style={{ width: "auto" }} value={priceOrder} onChange={(e) => setPriceOrder(e.target.value)} aria-label="Ordem">
                <option value="desc">Mais caros primeiro</option><option value="asc">Mais baratos primeiro</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop: 10 }}><RankingBars items={priced.slice(0, 8)} format={fmtBRL} /></div>
        </div>
        <div className="cr-card">
          <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>Os que você mais faz (sessões no período)</h3>
          <div style={{ marginTop: 10 }}><RankingBars items={mostDone} format={(v) => `${v} ${v === 1 ? "sessão" : "sessões"}`} /></div>
          <p className="cr-label" style={{ margin: "14px 0 6px" }}>Feitos uma vez só</p>
          {onlyOnce.length === 0 ? <p className="cr-sub" style={{ margin: 0 }}>Nenhum.</p> : (
            <div className="cr-row" style={{ flexWrap: "wrap", gap: 4 }}>
              {onlyOnce.map((b) => <button key={b.id} type="button" className="cr-chip cr-chip-btn" onClick={() => onOpen(b)}>{b.name}</button>)}
            </div>
          )}
        </div>
        <div className="cr-card">
          <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>Gasto por categoria (período)</h3>
          <div style={{ marginTop: 10 }}><RankingBars items={categoryBars} format={fmtBRL} /></div>
        </div>
      </div>
    </div>
  );
}

function BeautyView({ beauty, setBeauty, places, setPlaces, settings, setSettings, originTarget, clearOriginTarget, finance, setFinance, cards, setCards, accounts, onOpenFinanceEntry }) {
  const ctx = useContext(ListsContext);
  const [section, setSection] = useState("procedimentos");
  const [editing, setEditing] = useState(null);
  const [registering, setRegistering] = useState(null);
  const [financeMonth, setFinanceMonth] = useState("todos");
  const [financeYear, setFinanceYear] = useState(String(new Date().getFullYear()));
  const [f, setF] = useState({ status: "todos", area: "todos", tipo: "todos", preco: "todos", local: "todos", categoria: "todos" });
  const [financeCategory, setFinanceCategory] = useState("todas");
  const setFilter = (k) => (v) => setF((cur) => ({ ...cur, [k]: v }));
  const [customize, setCustomize] = useState(false);
  const on = (k) => cardFieldOn(settings || {}, k);
  const liveEditing = editing && editing !== "new" ? (beauty.find((x) => x.id === editing.id) || editing) : null;

  useEffect(() => {
    if (f.status !== "todos" && f.status !== "nd" && !getList("procStatus").some((status) => status.id === f.status)) {
      setF((current) => ({ ...current, status: "todos" }));
    }
  }, [settings?.lists?.procStatus, f.status]);

  useEffect(() => {
    if (originTarget?.type !== "beauty") return;
    const item = beauty.find((entry) => entry.id === originTarget.sourceId);
    if (item) setEditing(item);
    clearOriginTarget();
  }, [originTarget, beauty, clearOriginTarget]);

  // Procedimento ↔ Finanças: o dado financeiro do procedimento é sempre o lançamento (Beleza · Procedimento).
  const save = (data) => {
    // o formulário pode não ter o vínculo criado num salvamento anterior: junta com o card salvo
    const existing = beauty.find((entry) => entry.id === data.id);
    const { _financeEdited, ...clean } = data;
    let card = { ...(existing || {}), ...clean, userEdited: true };
    if (currentFinanceLink(existing, clean)) card.financeLink = currentFinanceLink(existing, clean);
    let nextFinance = finance || [];
    let nextCards = cards || [];
    const link = card.financeLink;
    const today = todayStr();
    const mode = Number(card.plannedSessions) > 1 && card.financeMode === "sessions" ? "sessions" : "total";
    const settings = card.financeSettings || {};
    const linked = link ? nextFinance.filter((entry) => financeLinkKey(entry) === link.key) : [];
    const linkedIds = linked.map((entry) => entry.id);
    if (link && financeUnregisterRequested(clean)) {
      // desmarcou "Registrar em Finanças": o lançamento sai (e os pagamentos automáticos das parcelas)
      nextFinance = nextFinance.filter((entry) => !linkedIds.includes(entry.id));
      nextCards = applyCardInvoiceChanges(nextCards, { removedIds: linkedIds, today });
      const { financeLink: _drop, financeAuto: _auto, ...rest } = card;
      card = rest;
    } else if (link) {
      const currentSignature = financeSettingsSignature(financeSettingsFromEntries(linked) || {},
        link.mode === "sessions" ? `sessions:${linked.length}` : "total");
      const wantedSignature = financeSettingsSignature(settings, procedureSignatureExtra(card, mode));
      if ((_financeEdited && wantedSignature !== currentSignature) || !linked.length) {
        // mudou forma de pagamento, cartão, parcelas, fatura ou "como pago": refaz os lançamentos
        const generated = financeEntriesForProcedure(card, { mode, settings, creditCards: nextCards, today, newId: uid, origin: link.origin || "beauty" });
        if (procedureTotal(card) > 0) {
          nextFinance = [...generated.entries, ...nextFinance.filter((entry) => !linkedIds.includes(entry.id))];
          nextCards = applyCardInvoiceChanges(nextCards, { entries: generated.entries, payments: generated.payments, removedIds: linkedIds, today });
          card.financeLink = generated.link;
        }
      } else {
        // valor e data voltam para Finanças
        nextFinance = syncFinanceFromCard(nextFinance, card);
      }
    } else if (card.financeRegister && procedureTotal(card) > 0 && setFinance) {
      const generated = financeEntriesForProcedure(card, { mode, settings, creditCards: nextCards, today, newId: uid });
      nextFinance = [...generated.entries, ...nextFinance];
      nextCards = applyCardInvoiceChanges(nextCards, { entries: generated.entries, payments: generated.payments, today });
      card.financeLink = generated.link;
    }
    setBeauty(upsertById(beauty, card, { history: card.history || [] }));
    if (setFinance && nextFinance !== (finance || [])) setFinance(nextFinance);
    if (setCards && nextCards !== (cards || [])) setCards(nextCards);
  };
  const financeTools = {
    finance: finance || [], cards: cards || [], accounts: accounts || [],
    cardById: (id) => beauty.find((b) => b.id === id),
    paymentMethods: settings?.paymentMethods || DEFAULT_SETTINGS.paymentMethods,
    categories: settings?.financeCategories || DEFAULT_SETTINGS.financeCategories,
    onOpenEntry: (entry) => { setEditing(null); if (onOpenFinanceEntry) onOpenFinanceEntry(entry); },
  };
  // Revisão: procedimentos com valor que não têm lançamento em Finanças. Os com sessão futura ganham o
  // previsto automaticamente (8ª rodada); os que sobram aqui (sem sessão futura) não são criados sozinhos.
  const withoutFinance = beauty.filter((b) => !b.archived && !b.financeLink && (Number(b.cost) > 0 || procedureTotal(b) > 0));
  const [showMissing, setShowMissing] = useState(false);
  // Mescla um procedimento em outro (sessões da agenda, histórico e vínculo com Finanças vão para o destino).
  const mergeCards = (sourceId, targetId) => {
    const source = beauty.find((b) => b.id === sourceId);
    const target = beauty.find((b) => b.id === targetId);
    if (!source || !target) return;
    const sessions = [...(target.gcalSessions || [])];
    (source.gcalSessions || []).forEach((session) => { if (!sessions.some((x) => x.key === session.key)) sessions.push(session); });
    sessions.sort((a, b) => a.start.localeCompare(b.start));
    const history = [...(target.history || []), ...(source.history || [])].sort((x, y) => String(y.date).localeCompare(String(x.date)));
    const merged = {
      ...target,
      gcalSessions: sessions,
      history,
      dateDone: [target.dateDone, source.dateDone].filter(Boolean).sort().at(-1) || "",
      scheduledDate: target.scheduledDate || source.scheduledDate || "",
      scheduledTime: target.scheduledDate ? target.scheduledTime || "" : source.scheduledTime || "",
      financeLink: target.financeLink || source.financeLink,
      ...(target.plannedSessionsAuto !== false && sessions.length ? { plannedSessions: sessions.length, plannedSessionsAuto: true } : {}),
      userEdited: true,
    };
    setBeauty(beauty.filter((b) => b.id !== sourceId).map((b) => (b.id === targetId ? merged : b)));
    setEditing(merged);
    notify(`"${source.name}" foi mesclado em "${target.name}".`);
  };
  const placeTools = {
    usage: (id) => beauty.filter((b) => !b.archived && placeIdsOf(b).includes(id)),
    add: (name) => {
      const place = { id: uid(), name, address: "", instagram: "", site: "", booking: "", professional: "", notes: "", rating: 0 };
      setPlaces([...places, place]);
      return place.id;
    },
    rename: (id, name) => setPlaces(places.map((p) => (p.id === id ? { ...p, name } : p))),
    remove: (id, mode) => {
      const next = removePlaceFrom(places, beauty, id, mode);
      setPlaces(next.places);
      if (next.beauty.some((b, i) => b !== beauty[i])) setBeauty(next.beauty);
    },
  };
  const [scheduling, setScheduling] = useState(null);
  const [confirmRemoveCard, setConfirmRemoveCard] = useState(null);
  const linkedFinanceOf = (item) => (item?.financeLink?.key ? (finance || []).filter((entry) => financeLinkKey(entry) === item.financeLink.key) : []);
  const removeNow = (id) => setBeauty(beauty.flatMap((item) => {
    if (item.id !== id) return [item];
    // com sessões do Google Agenda o card fica arquivado (oculto), para a sincronização não recriá-lo
    if ((item.history || []).length > 0 || (item.gcalSessions || []).length > 0) return [{ ...item, archived: true, recurring: false }];
    return [];
  }));
  const remove = (id) => {
    const item = beauty.find((entry) => entry.id === id);
    if (item && linkedFinanceOf(item).length) { setConfirmRemoveCard(item); return; }
    removeNow(id);
  };
  const confirmCardRemoval = (removeFinance) => {
    const item = confirmRemoveCard;
    setConfirmRemoveCard(null);
    if (!item) return;
    removeNow(item.id);
    if (removeFinance && setFinance) {
      const ids = new Set(linkedFinanceOf(item).map((entry) => entry.id));
      setFinance((finance || []).filter((entry) => !ids.has(entry.id)));
      // pagamentos automáticos das parcelas já pagas saem junto
      if (setCards && (cards || []).some((card) => (card.payments || []).some((payment) => ids.has(payment.installmentEntryId)))) {
        setCards(cards.map((card) => ({ ...card, payments: (card.payments || []).filter((payment) => !ids.has(payment.installmentEntryId)) })));
      }
    }
  };
  const saveSchedule = (item, date, time) => setBeauty(beauty.map((entry) => entry.id === item.id ? { ...entry, scheduledDate: date, scheduledTime: time, userEdited: true } : entry));
  const bookingWarnDays = Number.isFinite(Number(settings?.procBookingWarnDays)) && settings?.procBookingWarnDays !== ""
    ? Number(settings.procBookingWarnDays) : DEFAULT_BOOKING_WARN_DAYS;
  const originalOf = (b) => beauty.find((x) => x.id === b.id);

  const saveRealization = (procedureId, entry) => {
    setBeauty(beauty.map((b) => {
      if (b.id !== procedureId) return b;
      // card vindo de um lançamento: o pagamento já está em Finanças, a realização não conta de novo
      const history = [{ ...entry, id: uid(), ...(b.financeLink ? { financeLinked: true } : {}) }, ...(b.history || [])].sort((x, y) => y.date.localeCompare(x.date));
      const latest = history[0];
      return {
        ...b, userEdited: true, history, dateDone: latest.date, professional: latest.professional,
        ...(b.scheduledDate && b.scheduledDate <= entry.date ? { scheduledDate: "", scheduledTime: "" } : {}),
        clinic: latest.clinic, cost: latest.cost, notes: latest.notes, result: latest.result,
        nextExpenseDate: b.recurring
          ? nextFinanceDate(latest.date, b.frequencyUnit === "dias" ? "" : `a cada ${b.frequencyValue} meses`, b.frequencyUnit === "dias" ? b.frequencyValue : 0)
          : "",
      };
    }));
    setRegistering(null);
  };

  const statusList = getList("procStatus");
  const procedures = beauty.filter((b) => !b.archived).map((b) => {
    const pl = placeOf(b, places);
    const st = inferProcStatus(b);
    return { ...b, _status: statusList.some((x) => x.id === st) ? st : "", _region: inferRegion(b), _band: priceBand(b.cost), _place: pl ? pl.name : (b.clinic || ""), _placeObj: pl };
  });
  const yearOptions = Array.from(new Set([
    String(new Date().getFullYear()),
    ...procedures.flatMap((procedure) => [
      ...(procedure.history || []).map((entry) => entry.date?.slice(0, 4)),
      procedure.plannedDate?.slice(0, 4), procedure.nextExpenseDate?.slice(0, 4),
    ]),
  ].filter(Boolean))).sort((a, b) => b.localeCompare(a));
  const inPeriod = (date) => !!date && date.slice(0, 4) === financeYear && (financeMonth === "todos" || date.slice(5, 7) === financeMonth);
  const allRealizedRecords = procedures.flatMap((procedure) => {
    const meta = { name: procedure.name, category: procedure.category || "", id: procedure.id };
    return procedureSpendRecords(procedure, finance).filter((entry) => inPeriod(entry.date)).map((entry) => ({ ...entry, ...meta }));
  });
  // Procedimentos com valor que não aparecem em nenhuma realização (nada é alterado sozinho)
  const withoutRealization = procedures.filter((procedure) => procedureTotal(procedure) > 0
    && procedureSpendRecords(procedure, finance).length === 0 && inferProcStatus(procedure) === "jafiz");
  const inFinanceCategory = (cat) => financeCategory === "todas" || (financeCategory === "" ? !cat : cat === financeCategory);
  const realizedRecords = section === "financeiro" ? allRealizedRecords.filter((entry) => inFinanceCategory(entry.category)) : allRealizedRecords;
  const realizedTotal = realizedRecords.reduce((sum, entry) => sum + entry.amount, 0);
  const realizedByCategory = [...allRealizedRecords.reduce((map, entry) => {
    const key = entry.category || "";
    map.set(key, (map.get(key) || 0) + entry.amount);
    return map;
  }, new Map())].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  const plannedProcedures = procedures.filter((procedure) => {
    const status = inferProcStatus(procedure);
    const hasPlannedWork = status !== "nunca" && !status.startsWith("paus")
      && (status !== "jafiz" || procedure.recurring || procedure.nextExpenseDate || procedure.plannedDate);
    const remaining = Number(procedure.plannedSessions) > 0
      ? Number(procedure.plannedSessions) - (procedure.history || []).length
      : 1;
    return hasPlannedWork && remaining > 0 && Number(procedure.cost) > 0;
  });
  const plannedRecords = plannedProcedures.filter((procedure) =>
    inPeriod(procedure.plannedDate || procedure.nextExpenseDate)
    && (section !== "financeiro" || inFinanceCategory(procedure.category || "")));
  const plannedTotal = plannedRecords.reduce((sum, procedure) => {
    const remaining = Number(procedure.plannedSessions) > 0
      ? Number(procedure.plannedSessions) - (procedure.history || []).length
      : 1;
    return sum + Number(procedure.cost || 0) * Math.max(1, remaining);
  }, 0);
  const plannedUndated = plannedProcedures.filter((procedure) => !(procedure.plannedDate || procedure.nextExpenseDate)).length;
  const placeNames = Array.from(new Set(procedures.map((p) => p._place).filter(Boolean)));

  const matches = (p, except) =>
    (except === "status" || f.status === "todos" || (f.status === "nd" ? !p._status : p._status === f.status)) &&
    (except === "area" || f.area === "todos" || (f.area === "nd" ? !p._region : p._region === f.area)) &&
    (except === "tipo" || f.tipo === "todos" || (f.tipo === "nd" ? !p.degree : p.degree === f.tipo)) &&
    (except === "preco" || f.preco === "todos" || p._band === f.preco) &&
    (except === "local" || f.local === "todos" || p._place === f.local) &&
    (except === "categoria" || f.categoria === "todos" || (f.categoria === "nd" ? !p.category : p.category === f.categoria));
  const count = (key, pred) => procedures.filter((p) => matches(p, key) && pred(p)).length;
  const filtered = procedures.filter((p) => matches(p));

  const withNd = (opts, key, label, pred) => (count(key, pred) > 0 ? [...opts, { value: "nd", label, count: count(key, pred) }] : opts);
  const groups = [
    { key: "status", label: "Status", value: f.status, onChange: setFilter("status"), onManage: () => ctx.openManager("procStatus"),
      options: withNd(statusList.map((s) => ({ value: s.id, label: s.name, count: count("status", (p) => p._status === s.id) })), "status", "Sem status", (p) => !p._status) },
    { key: "area", label: "Área", value: f.area, onChange: setFilter("area"), onManage: () => ctx.openManager("procRegion"),
      options: withNd(getList("procRegion").map((r) => ({ value: r.id, label: r.name, count: count("area", (p) => p._region === r.id) })), "area", "Não definida", (p) => !p._region) },
    { key: "tipo", label: "Tipo", value: f.tipo, onChange: setFilter("tipo"), onManage: () => ctx.openManager("procDegree"),
      options: withNd(getList("procDegree").map((r) => ({ value: r.id, label: r.name, count: count("tipo", (p) => p.degree === r.id) })), "tipo", "Não definido", (p) => !p.degree) },
    { key: "preco", label: "Preço", value: f.preco, onChange: setFilter("preco"), onManage: () => ctx.openPrices(),
      options: [...getPriceBands().map((b) => ({ value: b.name, label: b.name, count: count("preco", (p) => p._band === b.name) })), { value: "Sem valor", label: "Sem valor", count: count("preco", (p) => p._band === "Sem valor") }] },
    { key: "local", label: "Local", value: f.local, onChange: setFilter("local"), onManage: () => setSection("lugares"),
      options: placeNames.map((n) => ({ value: n, label: n, count: count("local", (p) => p._place === n) })) },
    { key: "categoria", label: "Categoria", value: f.categoria, onChange: setFilter("categoria"), onManage: () => ctx.openManager("procCategory"),
      options: withNd(getList("procCategory").map((c) => ({ value: c.id, label: c.name, count: count("categoria", (p) => p.category === c.id) })), "categoria", "Sem categoria", (p) => !p.category) },
  ];

  const sections = [...statusList.map((s) => ({ id: s.id, label: s.name })), { id: "", label: "Sem status" }];

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Procedimentos Estéticos</h1><p className="cr-sub">{fmtBRL(realizedTotal)} realizados · {fmtBRL(plannedTotal)} planejados no período selecionado.</p></div>
        {section === "procedimentos" && (
          <div className="cr-row" style={{ flexWrap: "wrap" }}>
            <button className="cr-btn" onClick={() => ctx.openManager("procStatus")}><Plus size={14} /> Novo título</button>
            <div className="cr-row cr-add-row">
              <CardFieldsButton onClick={() => setCustomize(true)} />
              <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo procedimento</button>
            </div>
          </div>
        )}
      </div>

      {settings.procAlertReview && !settings.procAlertReview.dismissed && ((settings.procAlertReview.fixed || []).length > 0 || (settings.procAlertReview.relinked || []).length > 0) && (
        <div className="cr-card cr-planned-report" style={{ marginBottom: 16 }}>
          <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "nowrap", alignItems: "flex-start" }}>
            <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>Alertas de procedimentos revisados</h3>
            <button type="button" className="cr-btn ghost" aria-label="Fechar aviso" title="Fechar"
              onClick={() => setSettings({ ...settings, procAlertReview: { ...settings.procAlertReview, dismissed: true } })}><X size={15} /></button>
          </div>
          {(settings.procAlertReview.fixed || []).map((item, index) => (
            <p key={`f${index}`} className="cr-sub" style={{ margin: "4px 0 0" }}><strong>{item.name}</strong>: alerta removido ({item.reason}).</p>
          ))}
          {(settings.procAlertReview.relinked || []).map((item, index) => (
            <p key={`r${index}`} className="cr-sub" style={{ margin: "4px 0 0" }}><strong>{item.name}</strong>: sessão do Google Agenda de {fmtDateBR(item.date)} ligada ao card (estava em "{item.from}").</p>
          ))}
        </div>
      )}

      <ProcedureAlertsStrip procedures={procedures} warnDays={bookingWarnDays}
        onWarnDays={(days) => setSettings({ ...settings, procBookingWarnDays: days })}
        onOpen={(b) => setEditing(originalOf(b))}
        onSchedule={(b, date) => setScheduling({ item: originalOf(b), date })}
        onRegister={(b) => setRegistering(originalOf(b))} />

      {withoutFinance.length > 0 && (
        <div className="cr-missing-finance">
          <button type="button" className="cr-btn ghost" onClick={() => setShowMissing(!showMissing)} aria-expanded={showMissing}>
            <Info size={14} /> {withoutFinance.length === 1 ? "1 procedimento tem valor e não está em Finanças" : `${withoutFinance.length} procedimentos têm valor e não estão em Finanças`}
            <ChevronRight size={14} style={{ transform: showMissing ? "rotate(90deg)" : "none", transition: "transform 0.15s" }} />
          </button>
          {showMissing && (
            <div style={{ display: "grid", gap: 2, marginTop: 6 }}>
              <p className="cr-sub" style={{ margin: "0 0 4px", fontSize: 12.5 }}>Nada foi criado automaticamente. Abra o procedimento e marque "Registrar em Finanças" para criar o lançamento (com forma de pagamento e cartão).</p>
              {withoutFinance.map((b) => (
                <button key={b.id} type="button" className="cr-detail-row" onClick={() => setEditing(originalOf(b) || b)}>
                  <span className="cr-detail-desc"><strong>{b.name || "Sem nome"}</strong>
                    <span>{(b.history || []).length ? `${b.history.length} realização(ões) já aparece(m) em Finanças como integrada(s)` : "sem nenhum registro em Finanças"}</span></span>
                  <span className="cr-detail-amount">{fmtBRL(procedureTotal(b))}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="cr-tabbar" style={{ marginTop: 14 }}>
        <button className={`cr-tabbtn ${section === "procedimentos" ? "active" : ""}`} onClick={() => setSection("procedimentos")}>Procedimentos</button>
        <button className={`cr-tabbtn ${section === "lugares" ? "active" : ""}`} onClick={() => setSection("lugares")}>Lugares e profissionais ({places.length})</button>
        <button className={`cr-tabbtn ${section === "financeiro" ? "active" : ""}`} onClick={() => setSection("financeiro")}>Financeiro</button>
        <button className={`cr-tabbtn ${section === "analises" ? "active" : ""}`} onClick={() => setSection("analises")}>Análises</button>
      </div>
      {section === "analises" && <ProcedureAnalysis procedures={procedures} finance={finance || []} onOpen={(b) => setEditing(originalOf(b))} />}

      {section === "lugares" && <PlacesPanel places={places} setPlaces={setPlaces} beauty={beauty} setBeauty={setBeauty} />}
      {section === "financeiro" && (
        <div>
          <div className="cr-row" style={{ margin: "14px 0", flexWrap: "wrap" }}>
            <select className="cr-select" style={{ maxWidth: 180 }} value={financeMonth} onChange={(event) => setFinanceMonth(event.target.value)} aria-label="Filtrar por mês">
              <option value="todos">Todos os meses</option>
              {["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"].map((name, index) => <option key={index} value={String(index + 1).padStart(2, "0")}>{name}</option>)}
            </select>
            <select className="cr-select" style={{ maxWidth: 140 }} value={financeYear} onChange={(event) => setFinanceYear(event.target.value)} aria-label="Filtrar por ano">
              {yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            <select className="cr-select" style={{ maxWidth: 220 }} value={financeCategory} onChange={(event) => setFinanceCategory(event.target.value)} aria-label="Filtrar por categoria">
              <option value="todas">Todas as categorias</option>
              {getList("procCategory").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="">Sem categoria</option>
            </select>
            <button type="button" className="cr-btn" onClick={() => ctx.openManager("procCategory")}><SettingsIcon size={13} /> Categorias</button>
          </div>
          {realizedByCategory.length > 0 && (
            <div className="cr-card" style={{ marginBottom: 12 }}>
              <h3 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 15 }}>Total gasto por categoria no período</h3>
              {realizedByCategory.map(([key, value]) => (
                <button key={key || "sem"} type="button" className={`cr-detail-row ${financeCategory === key ? "is-active" : ""}`}
                  onClick={() => setFinanceCategory(financeCategory === key ? "todas" : key)} title="Filtrar por esta categoria">
                  <span className="cr-detail-desc"><strong>{key ? listName("procCategory", key) : "Sem categoria"}</strong></span>
                  <span className="cr-detail-amount">{fmtBRL(value)}</span>
                </button>
              ))}
            </div>
          )}
          <div className="cr-grid cr-grid-2">
            <div className="cr-card"><p className="cr-label">Procedimentos realizados no período</p><p className="cr-serif" style={{ fontSize: 24 }}>{fmtBRL(realizedTotal)}</p></div>
            <div className="cr-card"><p className="cr-label">Procedimentos planejados no período</p><p className="cr-serif" style={{ fontSize: 24 }}>{fmtBRL(plannedTotal)}</p></div>
          </div>
          {plannedUndated > 0 && <p className="cr-sub">{plannedUndated} procedimento(s) desejado(s) sem data prevista não foram incluídos no total do período. Defina uma data no cadastro para incluí-los.</p>}
          <div className="cr-card">
            <h3 className="cr-serif" style={{ marginTop: 0 }}>Realizações</h3>
            {realizedRecords.length === 0 && <p className="cr-empty">Nenhuma realização cadastrada nesse período.</p>}
            {withoutRealization.length > 0 && (
              <div className="cr-missing-finance" style={{ marginTop: 10 }}>
                <p className="cr-sub" style={{ margin: "0 0 4px", fontSize: 12.5, color: "#96631C" }}>
                  {withoutRealization.length === 1 ? "1 procedimento marcado como \"Já fiz\" tem valor, mas nenhuma realização registrada" : `${withoutRealization.length} procedimentos marcados como "Já fiz" têm valor, mas nenhuma realização registrada`} (sem lançamento pago em Finanças, sem histórico e sem data da última realização). Nada foi alterado:
                </p>
                {withoutRealization.map((b) => (
                  <button key={b.id} type="button" className="cr-detail-row" onClick={() => setEditing(originalOf(b) || b)}>
                    <span className="cr-detail-desc"><strong>{b.name || "Sem nome"}</strong>
                      <span>{b.financeLink ? "lançamento em Finanças ainda não está pago" : "sem lançamento em Finanças"}</span></span>
                    <span className="cr-detail-amount">{fmtBRL(procedureTotal(b))}</span>
                  </button>
                ))}
              </div>
            )}
            {realizedRecords.map((entry, index) => (
              <div className="cr-list-row" key={`${entry.date}-${index}`}><span className="cr-chip">{fmtDateShort(entry.date)}</span><span className="cr-list-title" style={{ flex: 1 }}>{entry.name}</span>{entry.category && <span className="cr-chip">{listName("procCategory", entry.category)}</span>}<strong>{fmtBRL(entry.amount)}</strong></div>
            ))}
          </div>
        </div>
      )}

      {section === "procedimentos" && (
        <div>
          <FilterGroups groups={groups} />

          {procedures.length === 0 && <p className="cr-empty">Nenhum procedimento registrado ainda.</p>}
          {procedures.length > 0 && filtered.length === 0 && <p className="cr-empty">Nenhum procedimento com esses filtros.</p>}

          {sections.map((sec) => {
            const items = filtered.filter((p) => p._status === sec.id);
            if (items.length === 0) return null;
            const editButtons = sec.id ? (
                    <div className="cr-row" style={{ gap: 2 }}>
                      <button type="button" className="cr-btn ghost" title="Editar título" aria-label={`Editar título ${sec.label}`}
                        onClick={() => ctx.openManager("procStatus", { sectionId: sec.id, action: "edit" })}><Pencil size={14} /></button>
                      <button type="button" className="cr-btn ghost danger" title="Excluir título" aria-label={`Excluir título ${sec.label}`}
                        onClick={() => ctx.openManager("procStatus", { sectionId: sec.id, action: "delete" })}><Trash2 size={14} /></button>
                    </div>
                  ) : null;
            const cardsGrid = (
                <div className="cr-grid cr-grid-3">
                  {items.map((b) => (
                    <BeautyCard key={b.id} b={b} on={on} onEdit={() => setEditing(originalOf(b))} onRemove={() => remove(b.id)}
                      onCustomize={(patch) => save({ ...originalOf(b), ...patch })}
                      onRegister={() => setRegistering(originalOf(b))}
                      onRate={(rating) => setBeauty(beauty.map((item) => item.id === b.id ? { ...item, rating } : item))} />
                  ))}
                </div>
            );
            if (sec.id && isRarelyUsedProcStatus(sec.id, sec.label)) {
              return (
                <CollapsibleSection key={sec.id} id={`proc-status:${sec.id}`} title={sec.label} count={items.length} right={editButtons}>
                  {cardsGrid}
                </CollapsibleSection>
              );
            }
            return (
              <div key={sec.id || "sem"} style={{ marginBottom: 22 }}>
                <SectionTitle compact title={sec.label} count={`${items.length} ${items.length === 1 ? "procedimento" : "procedimentos"}`}
                  right={sec.id ? (
                    <div className="cr-row" style={{ gap: 2 }}>
                      <button type="button" className="cr-btn ghost" title="Editar título" aria-label={`Editar título ${sec.label}`}
                        onClick={() => ctx.openManager("procStatus", { sectionId: sec.id, action: "edit" })}><Pencil size={14} /></button>
                      <button type="button" className="cr-btn ghost danger" title="Excluir título" aria-label={`Excluir título ${sec.label}`}
                        onClick={() => ctx.openManager("procStatus", { sectionId: sec.id, action: "delete" })}><Trash2 size={14} /></button>
                    </div>
                  ) : null} />
                <div className="cr-grid cr-grid-3">
                  {items.map((b) => (
                    <BeautyCard key={b.id} b={b} on={on} onEdit={() => setEditing(originalOf(b))} onRemove={() => remove(b.id)}
                      onCustomize={(patch) => save({ ...originalOf(b), ...patch })}
                      onRegister={() => setRegistering(originalOf(b))}
                      onRate={(rating) => setBeauty(beauty.map((item) => item.id === b.id ? { ...item, rating } : item))} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && <BeautyModal key={liveEditing ? liveEditing.id + ":" + (liveEditing.history || []).length : "new"} item={liveEditing} places={places} onSave={save} onClose={() => setEditing(null)} onRegister={() => setRegistering(liveEditing)}
        placeTools={placeTools} onMerge={mergeCards} financeTools={financeTools}
        mergeTargets={liveEditing ? beauty.filter((b) => !b.archived && b.id !== liveEditing.id).sort((a, b) => (a.name || "").localeCompare(b.name || "")) : []} />}
      {customize && <CardFieldsModal settings={settings || {}} setSettings={setSettings} onClose={() => setCustomize(false)} />}
      {scheduling && <ScheduleSessionModal item={scheduling.item} suggestedDate={scheduling.date}
        onSave={(date, time) => saveSchedule(scheduling.item, date, time)} onClose={() => setScheduling(null)} />}
      {confirmRemoveCard && <BeautyRemoveModal item={confirmRemoveCard} linkedCount={linkedFinanceOf(confirmRemoveCard).length}
        onConfirm={confirmCardRemoval} onCancel={() => setConfirmRemoveCard(null)} />}
      {registering && <RegistrarRealizacaoModal item={registering} onSave={(entry) => saveRealization(registering.id, entry)} onClose={() => setRegistering(null)} />}
    </div>
  );
}

const PROC_CARD_FIELDS = [
  { key: "image", label: "Imagem", def: true },
  { key: "region", label: "Área (facial ou corporal)", def: true },
  { key: "degree", label: "Tipo (invasivo, minimamente invasivo, não invasivo)", def: true },
  { key: "bodyArea", label: "Parte do corpo ou rosto", def: false },
  { key: "dateDone", label: "Última realização", def: true },
  { key: "frequency", label: "Frequência", def: true },
  { key: "maintenance", label: "Próxima manutenção e alerta", def: true },
  { key: "cost", label: "Valor", def: true },
  { key: "place", label: "Local e profissional", def: true },
  { key: "goal", label: "Objetivo", def: false },
  { key: "result", label: "Resultado", def: false },
  { key: "notes", label: "Observações", def: false },
  { key: "link", label: "Link de referência", def: false },
  { key: "actions", label: "Botões: registrar realização e histórico", def: true },
];
function cardFieldOn(settings, key) {
  const v = (settings.procCardFields || {})[key];
  if (v !== undefined) return v;
  const f = PROC_CARD_FIELDS.find((x) => x.key === key);
  return f ? f.def : true;
}

function CardFieldsModal({ settings, setSettings, onClose }) {
  const set = (key, val) => setSettings({ ...settings, procCardFields: { ...(settings.procCardFields || {}), [key]: val } });
  return (
    <Modal size="small" title="Personalizar o card dos procedimentos" onClose={onClose}>
      <p className="cr-sub" style={{ marginTop: 0 }}>Escolha o que aparece no card da tela principal. Quem fica oculto continua salvo e aparece ao abrir o procedimento.</p>
      {PROC_CARD_FIELDS.map((f) => (
        <label key={f.key} className="cr-row" style={{ cursor: "pointer", marginBottom: 6, flexWrap: "nowrap" }}>
          <input type="checkbox" checked={cardFieldOn(settings, f.key)} onChange={() => set(f.key, !cardFieldOn(settings, f.key))} />
          <span style={{ fontSize: 14 }}>{f.label}</span>
        </label>
      ))}
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 14 }}>
        <div className="cr-row">
          <button className="cr-btn" onClick={() => setSettings({ ...settings, procCardFields: Object.fromEntries(PROC_CARD_FIELDS.map((f) => [f.key, true])) })}>Mostrar tudo</button>
          <button className="cr-btn" onClick={() => setSettings({ ...settings, procCardFields: {} })}>Restaurar padrão</button>
        </div>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
    </Modal>
  );
}

function FormSection({ title }) {
  return (
    <div style={{ borderBottom: `2px solid ${TITLE_WINE}`, margin: "26px 0 12px", paddingBottom: 6 }}>
      <h3 className="cr-serif" style={{ margin: 0, fontSize: 16, letterSpacing: 2, textTransform: "uppercase", color: TITLE_INK }}>{title}</h3>
    </div>
  );
}

function BeautyCard({ b, on, onEdit, onRemove, onCustomize, onRegister, onRate }) {
  const [showHistory, setShowHistory] = useState(false);
  const stop = (fn) => (e) => { if (e && e.stopPropagation) e.stopPropagation(); fn(e); };
  const m = maintenanceStatus(b);
  const freqLabel = b.recurring
    ? (FREQUENCY_PRESETS.find((f) => f.unit === b.frequencyUnit && f.value === Number(b.frequencyValue))?.label
      || (b.frequencyUnit === "meses" ? `A cada ${b.frequencyValue} meses` : `A cada ${b.frequencyValue} dias`))
    : "";
  const chips = [
    on("region") && b._region && <span className="cr-chip" key="r">{b._region}</span>,
    on("degree") && b.degree && <span className="cr-chip" key="d">{b.degree}</span>,
    on("bodyArea") && b.bodyArea && <span className="cr-chip" key="a">{b.bodyArea}</span>,
    on("dateDone") && b.dateDone && <span className="cr-chip" key="l">última: {fmtDateShort(b.dateDone)}</span>,
    on("frequency") && b.recurring && <span className="cr-chip" key="f">{freqLabel}</span>,
    on("cost") && b.cost > 0 && <span className="cr-chip" key="c">{fmtBRL(b.cost)}{procedureSessionCount(b) > 1 ? "/sessão" : ""}</span>,
    on("cost") && (procedureSessionCount(b) > 1 || b.totalCostManual) && procedureTotal(b) > 0 && <span className="cr-chip" key="t">total {fmtBRL(procedureTotal(b))}</span>,
    b.financeLink?.installments > 1 && b.financeLink.origin !== "beauty" && <span className="cr-chip" key="p">{b.financeLink.installments}x de {fmtBRL(b.financeLink.installmentAmount)}</span>,
    // andamento das sessões (as datas ficam nos alertas e no detalhe do card)
    (procedureSessionCount(b) > 1 || (b.gcalSessions || []).length > 0) && (
      <span className="cr-chip" key="prog" title={(b.gcalSessions || []).length ? "Sessões da agenda: as de data passada contam como feitas" : undefined}>
        {(b.gcalSessions || []).length > 0 && <CalendarDays size={11} style={{ verticalAlign: "-1px", marginRight: 3 }} />}
        {procedureDoneSessions(b)} de {Math.max(procedureSessionCount(b), (b.gcalSessions || []).length)} sessões feitas
      </span>
    ),
  ].filter(Boolean);
  return (
    <div className={`cr-card ${personalizedCardClass(b)}`} style={{ cursor: "pointer", ...personalizedCardStyle(b) }} onClick={onEdit} title="Clique para abrir o procedimento completo">
      {/* Sem imagem o card começa direto no título: nada de bloco vazio nem sobreposição */}
      {on("image") && b.image && <CardImage item={b} src={b.image} style={{ borderRadius: 10, marginBottom: 8 }} />}
      <div className="cr-row cr-card-heading">
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>{b.name}
          {b.financeLink && <span className="cr-finance-link-badge" title="Criado a partir de um lançamento em Finanças" aria-label="Vinculado a um lançamento em Finanças"><Link2 size={12} /></span>}
        </h3>
      </div>
      <div className="cr-row" role="group" aria-label={`Avaliação de ${b.name}`} style={{ gap: 2, marginTop: 2 }}>
        {Array.from({ length: 5 }, (_, index) => {
          const value = index + 1;
          const selected = value <= Number(b.rating || 0);
          return (
            <button key={value} type="button" className="cr-btn ghost" aria-label={`${value} estrela${value === 1 ? "" : "s"}`}
              aria-pressed={Number(b.rating || 0) === value} onClick={stop(() => onRate(Number(b.rating || 0) === value ? 0 : value))}
              title={Number(b.rating || 0) === value ? "Clique de novo para tirar a avaliação" : undefined}
              style={{ padding: 2, color: "#000", minWidth: 24 }}>
              <Star size={17} fill={selected ? "#000" : "none"} stroke="#000" />
            </button>
          );
        })}
        {Number(b.rating || 0) > 0 && (
          <button type="button" className="cr-btn ghost cr-star-clear" aria-label="Limpar avaliação" title="Limpar avaliação" onClick={stop(() => onRate(0))}>
            <X size={12} /> Limpar
          </button>
        )}
      </div>
      <div className="cr-card-heading-actions" style={{ marginTop: 4 }}>
        {on("image") && !b.image && (
          <button type="button" className="cr-btn ghost" aria-label="Adicionar imagem" title="Adicionar imagem" onClick={stop(onEdit)}><ImageIcon size={13} /></button>
        )}
        <button className="cr-btn ghost danger" aria-label="Excluir procedimento" title="Excluir" onClick={stop(onRemove)}><Trash2 size={13} /></button>
      </div>
      {chips.length > 0 && <div className="cr-row" style={{ margin: "6px 0", flexWrap: "wrap" }}>{chips}<CardTopicChip item={b} /></div>}
      {chips.length === 0 && b.topic && <div className="cr-row" style={{ margin: "6px 0", flexWrap: "wrap" }}><CardTopicChip item={b} /></div>}
      <CardExtraText item={b} />
      {on("goal") && b.goal && <p style={{ fontSize: 13, margin: "4px 0" }}><strong>Objetivo:</strong> {b.goal}</p>}
      {on("place") && (b.clinic || b.professional || b.instagram || b._placeObj?.instagram) && (
        <div className="beauty-contact">
          <div className="beauty-contact-names">
            {b.clinic && <span>{b.clinic}</span>}
            {b.professional && <span>{b.professional}</span>}
          </div>
          {(b.instagram || b._placeObj?.instagram) && (
            <button type="button" className="cr-btn ghost" aria-label="Abrir Instagram" title="Abrir Instagram"
              onClick={stop(() => openExternalLink(instagramUrl(b.instagram || b._placeObj.instagram)))}>
              <Instagram size={15} /> Instagram
            </button>
          )}
        </div>
      )}
      {on("result") && b.result && <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>{b.result}</p>}
      {on("maintenance") && m && (
        <div className="cr-row" style={{ marginTop: 6, flexWrap: "wrap" }}>
          <span className="cr-chip" style={
            m.level === "atrasado" ? { background: "#F6DEDA", color: "#A1493C" }
              : (m.level === "proxima" || m.level === "hoje") ? { background: "#FBEBD4", color: "#96631C" }
              : { background: "#E3EBDF", color: "#4F6B49" }
          }>
            {m.level === "agendado" ? "Sessão marcada" : "Próxima"}: {fmtDateShort(m.date)}
          </span>
          <button className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={stop(() => downloadICS(b.name, m.date, b.notes))}>
            <CalendarDays size={12} /> Adicionar ao calendário
          </button>
        </div>
      )}
      {on("notes") && b.notes && <p style={{ fontSize: 12.5, color: "var(--ink-soft)", marginTop: 4 }}>{b.notes}</p>}
      {(on("actions") || b.link) && (
        <div className="cr-row" style={{ marginTop: 8, flexWrap: "wrap" }}>
          {on("actions") && <button className="cr-btn" style={{ padding: "4px 8px" }} onClick={stop(onRegister)}>+ Registrar realização</button>}
          {on("actions") && b.history && b.history.length > 0 && (
            <button className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={stop(() => setShowHistory(!showHistory))}>
              {showHistory ? "Ocultar histórico" : `Ver histórico (${b.history.length})`}
            </button>
          )}
          {b.link && <button className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={stop(() => openExternalLink(b.link))}><Link2 size={12} /> Abrir Link</button>}
        </div>
      )}
      {showHistory && b.history && (
        <div style={{ marginTop: 8, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
          {b.history.map((h) => (
            <div key={h.id} style={{ fontSize: 12.5, marginBottom: 6 }}>
              <strong>{fmtDateShort(h.date)}</strong>{[h.professional, h.clinic].filter(Boolean).length ? ", " + [h.professional, h.clinic].filter(Boolean).join(" · ") : ""}
              {h.cost > 0 && `, ${fmtBRL(h.cost)}`}
              {h.result && <div className="cr-sub" style={{ margin: 0 }}>{h.result}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RegistrarRealizacaoModal({ item, onSave, onClose }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: todayStr(), professional: item.professional || "", clinic: item.clinic || "",
    cost: item.cost || "", notes: "", result: item.result || "",
  });
  const save = () => {
    if (saving || !form.date || form.date > todayStr()) return;
    setSaving(true);
    onSave({ ...form, cost: Number(form.cost) || 0 });
  };
  return (
    <Modal title={`Registrar realização: ${item.name}`} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Data</label>
        <input type="date" max={todayStr()} className="cr-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Profissional</label>
          <input className="cr-input" value={form.professional} onChange={(e) => setForm({ ...form, professional: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Clínica</label>
          <input className="cr-input" value={form.clinic} onChange={(e) => setForm({ ...form, clinic: e.target.value })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Valor (R$)</label>
        <MoneyInput className="cr-input" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Resultado</label>
        <input className="cr-input" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Observações</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <button className="cr-btn primary" disabled={saving || !form.date || form.date > todayStr()}
        style={{ width: "100%", justifyContent: "center" }} onClick={save}>Registrar realização</button>
    </Modal>
  );
}

function BeautyModal({ item, places, onSave, onClose, onRegister, placeTools, mergeTargets = [], onMerge, financeTools }) {
  // id já definido na ficha nova, para achar o vínculo criado no primeiro salvamento
  const [newId] = useState(() => uid());
  const cardId = item?.id || newId;
  const storedLink = item?.financeLink || financeTools.cardById(cardId)?.financeLink;
  // lançamentos de Finanças ligados a este procedimento (a fonte dos dados financeiros)
  const linkedEntries = storedLink?.key
    ? (financeTools.finance || []).filter((entry) => financeLinkKey(entry) === storedLink.key)
      .sort((a, b) => (Number(a.installmentGroup?.index) || 0) - (Number(b.installmentGroup?.index) || 0))
    : [];
  const [confirmUnregister, setConfirmUnregister] = useState(false);
  const [form, setForm] = useState(() => item ? {
    ...item,
    // a ficha financeira vem do lançamento que existe em Finanças (nunca de uma cópia antiga)
    // o status do lançamento que já existe é o que vale na ficha (não é recalculado pela data)
    financeSettings: (() => {
      const fromEntries = financeSettingsFromEntries(linkedEntries);
      if (!fromEntries) return item.financeSettings || {};
      return item.financeLink?.mode === "sessions" ? fromEntries : { ...fromEntries, statusExplicit: !!fromEntries.status };
    })(),
    financeRegister: item.financeLink ? true : item.financeRegister === true,
    financeMode: item.financeLink?.mode || item.financeMode || "total",
  } : {
    id: newId,
    procStatus: "quero", region: "", degree: "", placeId: "", bodyArea: "", category: "", goal: "",
    image: "", professional: "", clinic: "", instagram: "", cost: "", dateDone: "", priority: "alta", plannedSessions: "", nextExpenseDate: "",
    recurring: false, frequencyUnit: "meses", frequencyValue: "", alertDays: DEFAULT_ALERT_DAYS,
    result: "", notes: "", link: "", name: "", history: [],
    // procedimento novo criado aqui: registra também em Finanças (pode desmarcar)
    financeRegister: true, financeMode: "total", financeSettings: {},
  });
  const sessionsMode = Number(form.plannedSessions) > 1 && form.financeMode === "sessions";
  const financeForm = { ...procedureFinanceForm(form, form.financeSettings || {}, todayStr()), invoiceMonth: form.financeSettings?.invoiceMonth || "",
    invoiceMonthExplicit: !!form.financeSettings?.invoiceMonthExplicit, invoiceDueDate: form.financeSettings?.invoiceDueDate || "" };
  const setFinanceForm = (next) => {
    const keys = ["paymentMethod", "status", "cardId", "accountId", "installmentsCount", "paidCount", "firstInvoiceMonth", "invoiceMonth", "invoiceMonthExplicit", "invoiceDueDate"];
    // status trocado por você vira escolha: nenhuma sugestão automática (data, fatura) troca de volta
    const statusExplicit = next.status !== financeForm.status || !!financeForm.statusExplicit;
    setForm((current) => ({ ...current, financeSettings: { ...Object.fromEntries(keys.map((key) => [key, next[key]])), statusExplicit }, _financeEdited: true }));
  };
  const linkedTotal = linkedEntries.reduce((t, entry) => t + (Number(entry.amount) || 0), 0);
  const linkedPaid = linkedEntries.filter((entry) => entry.status === "pago").reduce((t, entry) => t + (Number(entry.amount) || 0), 0);
  const [mergeTarget, setMergeTarget] = useState("");
  const [confirmMerge, setConfirmMerge] = useState(false);
  const computedTotal = Math.round((Number(form.cost) || 0) * (Number(form.plannedSessions) > 0 ? Number(form.plannedSessions) : 1) * 100) / 100;
  const shownTotal = form.totalCostManual ? form.totalCost : (computedTotal || "");
  // card que veio de um lançamento de Finanças: o vínculo já existe, não oferece criar outro
  const autoStatus = useAutoSave(form, onSave, (f) => ({
    ...f, cost: Number(f.cost) || 0, plannedSessions: Number(f.plannedSessions) || 0,
    frequencyValue: f.recurring ? Number(f.frequencyValue) || "" : "",
  }));
  const preview = form.recurring ? nextMaintenanceDate(form.dateDone, form.frequencyUnit, form.frequencyValue) : null;
  const selectedPlace = places.find((place) => place.id === form.placeId);
  const matchedPresetKey = FREQUENCY_PRESETS.find((f) => f.key !== "custom" && f.unit === form.frequencyUnit && f.value === Number(form.frequencyValue))?.key;
  const selectedKey = matchedPresetKey || (form.frequencyValue ? "custom" : "");

  const toggleAlertDay = (d) => {
    const has = (form.alertDays || []).includes(d);
    const next = has ? form.alertDays.filter((x) => x !== d) : [...(form.alertDays || []), d];
    setForm({ ...form, alertDays: next });
  };

  return (
    <Modal title={item ? (item.name || "Procedimento") : "Novo procedimento"} onClose={onClose}>
      <FormSection title="Resumo" />
      <div className="cr-field"><label className="cr-label">Nome</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>

      <div className="cr-field"><label className="cr-label">Status</label>
        <ManagedSelect listKey="procStatus" value={inferProcStatus(form)} onChange={(v) => setForm({ ...form, procStatus: v })} /></div>

      <ImagePickerField label="Imagem" value={form.image} onChange={(v) => setForm({ ...form, image: v })} />

      <FormSection title="Classificação" />
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Área</label>
          <ManagedSelect listKey="procRegion" value={form.region || inferRegion(form)} emptyLabel="Não definida" onChange={(v) => setForm({ ...form, region: v })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Tipo de procedimento</label>
          <ManagedSelect listKey="procDegree" value={form.degree || ""} emptyLabel="Não definido" onChange={(v) => setForm({ ...form, degree: v })} /></div>
      </div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Parte do corpo/rosto</label>
          <ManagedSelect listKey="procBodyArea" value={form.bodyArea} emptyLabel="Não definida" onChange={(v) => setForm({ ...form, bodyArea: v })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Categoria</label>
          <ManagedSelect listKey="procCategory" value={form.category} emptyLabel="Sem categoria" onChange={(v) => setForm({ ...form, category: v })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Objetivo</label>
        <input className="cr-input" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} /></div>

      <FormSection title="Local e profissional" />
      <div className="cr-field"><label className="cr-label">Local (da aba Lugares e profissionais)</label>
        <PlacePicker places={places} value={form.placeId || ""} tools={placeTools}
          onChange={(placeId, extra = {}) => setForm((current) => ({
            ...current, placeId,
            ...(extra.keepName && !current.clinic ? { clinic: extra.keepName } : {}),
            ...(extra.clearName && (current.clinic || "").trim().toLowerCase() === extra.clearName.trim().toLowerCase() ? { clinic: "" } : {}),
          }))} /></div>
      {selectedPlace && (selectedPlace.instagram || selectedPlace.booking) && (
        <div className="cr-row" style={{ marginTop: -4, marginBottom: 8 }}>
          {selectedPlace.instagram && <button className="cr-btn" onClick={() => openExternalLink(instagramUrl(selectedPlace.instagram))}>Instagram</button>}
          {selectedPlace.booking && <button className="cr-btn" onClick={() => openExternalLink(siteUrl(selectedPlace.booking))}>Agendar</button>}
        </div>
      )}
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Nome do profissional</label>
          <input className="cr-input" value={form.professional || ""} onChange={(e) => setForm({ ...form, professional: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Nome da clínica</label>
          <input className="cr-input" value={form.clinic || ""} onChange={(e) => setForm({ ...form, clinic: e.target.value })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Link do Instagram (URL ou @usuário)</label>
        <input className="cr-input" value={form.instagram || ""} placeholder="@usuario"
          onChange={(e) => setForm({ ...form, instagram: e.target.value })} /></div>
      {form.instagram && (
        <div className="cr-row" style={{ marginTop: -8, marginBottom: 10 }}>
          <button type="button" className="cr-btn" onClick={() => openExternalLink(instagramUrl(form.instagram))}><Instagram size={14} /> Instagram</button>
        </div>
      )}
      <FormSection title="Financeiro" />
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Valor por sessão (R$)</label>
          <MoneyInput className="cr-input" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Número de sessões</label>
          <input type="number" min="1" className="cr-input" value={form.plannedSessions || ""} placeholder="1"
            onChange={(event) => setForm({ ...form, plannedSessions: Number(event.target.value) || "", plannedSessionsAuto: false })} />
          {(item?.gcalSessions || []).length > 0 && (
            <p className="cr-sub" style={{ margin: "4px 0 0", fontSize: 12 }}>{form.plannedSessionsAuto === false ? "Informado por você." : "Acompanha os eventos da agenda; você pode corrigir."}</p>
          )}</div>
      </div>
      <div className="cr-field"><label className="cr-label">Valor total (R$)</label>
        <input type="number" className="cr-input" value={shownTotal}
          onChange={(e) => setForm({ ...form, totalCost: e.target.value, totalCostManual: e.target.value !== "" })} />
        <p className="cr-sub" style={{ margin: "4px 0 0", fontSize: 12 }}>
          {form.totalCostManual
            ? <>Valor combinado informado por você (cálculo: {fmtBRL(computedTotal)}). <button type="button" className="cr-btn ghost" style={{ padding: "0 4px", minHeight: 0, display: "inline" }} onClick={() => setForm({ ...form, totalCost: "", totalCostManual: false })}>usar o cálculo</button></>
            : "Calculado: valor por sessão × número de sessões. Edite se o valor combinado for diferente."}
        </p></div>
      <div className="cr-finance-register">
        <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap", gap: 8 }}>
          <input type="checkbox" checked={!!form.financeRegister} style={{ minHeight: 0 }}
            onChange={(e) => {
              if (!e.target.checked && linkedEntries.length) { setConfirmUnregister(true); return; }
              // desmarcar de propósito fica guardado (o reprocessamento dos previstos respeita); marcar desfaz
              setForm({ ...form, financeRegister: e.target.checked, financeOptOut: !e.target.checked, _financeEdited: true });
            }} />
          <span style={{ fontSize: 14 }}>Registrar em Finanças <span className="cr-sub" style={{ margin: 0 }}>(Beleza · Procedimento)</span></span>
        </label>
        {!form.financeRegister && (
          <p className="cr-sub" style={{ margin: "6px 0 0", fontSize: 12.5, color: "#96631C" }}>
            Este procedimento não está em Finanças{shownTotal ? `: o valor de ${fmtBRL(Number(shownTotal) || 0)} não entra nos totais nem nas faturas` : ""}.
            {(item?.history || []).length > 0 ? " As realizações já registradas aparecem em Finanças como integradas; marcar aqui cria um lançamento à parte." : ""}
          </p>
        )}
        {form.financeRegister && (
          <>
            {Number(form.plannedSessions) > 1 && (
              <div className="cr-field" style={{ margin: "10px 0 0" }}><label className="cr-label">Como pago</label>
                <select className="cr-select" value={form.financeMode === "sessions" ? "sessions" : "total"}
                  onChange={(e) => setForm({ ...form, financeMode: e.target.value, _financeEdited: true })}>
                  <option value="total">Pacote / valor total</option>
                  <option value="sessions">Por sessão (um lançamento por sessão)</option>
                </select></div>
            )}
            <div style={{ marginTop: 10 }}>
              <FinanceEntryFields form={financeForm} setForm={setFinanceForm} mode="procedure"
                allowStructure={!sessionsMode} hideInstallments={sessionsMode}
                accounts={financeTools.accounts} cards={financeTools.cards} paymentMethods={financeTools.paymentMethods}
                categories={financeTools.categories} finance={financeTools.finance} excludeIds={linkedEntries.map((entry) => entry.id)} />
            </div>
            {linkedEntries.length > 0 ? (
              <div className="cr-proc-finance-summary">
                <div className="cr-grid cr-grid-3" style={{ gap: 8 }}>
                  <div><p className="cr-label" style={{ margin: 0 }}>Total</p><strong>{fmtBRL(linkedTotal)}</strong></div>
                  <div><p className="cr-label" style={{ margin: 0 }}>Já pago</p><strong>{fmtBRL(linkedPaid)}</strong></div>
                  <div><p className="cr-label" style={{ margin: 0 }}>Falta pagar</p><strong>{fmtBRL(Math.max(0, linkedTotal - linkedPaid))}</strong></div>
                </div>
                {linkedEntries.map((entry) => (
                  <button key={entry.id} type="button" className="cr-detail-row" onClick={() => financeTools.onOpenEntry(entry)} title="Abrir o lançamento em Finanças">
                    <span className="cr-detail-desc">
                      <strong>{entry.installmentGroup ? `${entry.installmentGroup.kind === "sessions" ? "Sessão" : "Parcela"} ${entry.installmentGroup.index}/${entry.installmentGroup.total}` : "À vista"}</strong>
                      <span>{[entry.paymentMethod === "Crédito" && entry.invoiceMonth ? `fatura ${monthLabel(entry.invoiceMonth)}` : fmtDateBR(entry.date), entry.paymentMethod].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="cr-row" style={{ gap: 6, flexWrap: "nowrap" }}>
                      <span className="cr-chip" style={entry.status === "pago" ? { background: "#E3EBDF", color: "#4F6B49" } : undefined}>{entry.status === "pago" ? "paga" : "a pagar"}</span>
                      <span className="cr-detail-amount">{fmtBRL(Number(entry.amount) || 0)}</span>
                    </span>
                  </button>
                ))}
                <p className="cr-sub" style={{ margin: "6px 0 0", fontSize: 12 }}><Link2 size={12} style={{ verticalAlign: "-1px" }} /> Vinculado a Finanças: mudanças aqui atualizam o lançamento, e as de lá voltam para cá.</p>
              </div>
            ) : (
              <p className="cr-sub" style={{ margin: "8px 0 0", fontSize: 12 }}>O lançamento é criado em Finanças assim que houver um valor.</p>
            )}
          </>
        )}
        {confirmUnregister && (
          <ConfirmModal title="Tirar de Finanças" confirmLabel="Excluir lançamento"
            message={`Desmarcar exclui ${linkedEntries.length > 1 ? `os ${linkedEntries.length} lançamentos` : "o lançamento"} deste procedimento em Finanças. Continuar?`}
            onConfirm={() => { setConfirmUnregister(false); setForm({ ...form, financeRegister: false, financeOptOut: true, _financeEdited: true }); }}
            onCancel={() => setConfirmUnregister(false)} />
        )}
      </div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Data da última realização</label>
          <input type="date" max={todayStr()} className="cr-input" value={form.dateDone || ""} onChange={(e) => setForm({ ...form, dateDone: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Prioridade financeira</label>
          <ManagedSelect listKey="priority" value={form.priority || "alta"} onChange={(value) => setForm({ ...form, priority: value })} /></div>
      </div>
      <FormSection title="Agendamento" />
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        <div className="cr-field" style={{ flex: "1 1 150px" }}><label className="cr-label">Sessão agendada (data)</label>
          <input type="date" className="cr-input" value={form.scheduledDate || ""} onChange={(event) => setForm({ ...form, scheduledDate: event.target.value })} /></div>
        <div className="cr-field" style={{ flex: "1 1 110px" }}><label className="cr-label">Horário</label>
          <input type="time" className="cr-input" value={form.scheduledTime || ""} onChange={(event) => setForm({ ...form, scheduledTime: event.target.value })} /></div>
      </div>
      {(item?.gcalSessions || []).length > 0 && (
        <div className="cr-gcal-sessions">
          <p className="cr-label" style={{ margin: "0 0 6px" }}><CalendarDays size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Sessões do Google Agenda</p>
          {item.gcalSessions.map((session) => (
            <div key={session.key} className="cr-gcal-session">
              <strong>{fmtDateBR(session.start.slice(0, 10))}{session.allDay ? "" : ` às ${gcalTimeOf(session.start)}`}</strong>
              <span>{[cleanSelfCareTitle(session.title), session.loc].filter(Boolean).join(" · ")}</span>
            </div>
          ))}
          <p className="cr-sub" style={{ margin: "6px 0 0" }}>
            Estas sessões vêm do Google Agenda e se atualizam sozinhas. Para mudar data ou horário, altere o evento no Google Agenda:
            o app só lê a agenda e não consegue mudar o evento lá.
          </p>
          <button type="button" className="cr-btn" style={{ marginTop: 6 }}
            onClick={() => openExternalLink(`https://calendar.google.com/calendar/r/day/${(upcomingGcalSessions(item)[0] || item.gcalSessions[0]).start.slice(0, 10).replace(/-/g, "/")}`)}>
            <CalendarDays size={13} /> Abrir no Google Agenda
          </button>
        </div>
      )}
      {(item?.gcalSessions || []).length > 0 && form.scheduledDate && form.scheduledDate !== (item.scheduledDate || "") && (
        <p className="cr-sub" role="alert" style={{ color: "#A1493C", marginTop: 0 }}>
          Você mudou a data agendada pelo app. Lembre-se de mudar também no Google Agenda, senão as duas datas vão aparecer.
        </p>
      )}

      <FormSection title="Recorrência e alertas" />
      <div className="cr-field">
        <label className="cr-row" style={{ cursor: "pointer" }}>
          <div className={`cr-checkbox ${form.recurring ? "checked" : ""}`} onClick={() => setForm({ ...form, recurring: !form.recurring })}>
            {form.recurring && <Check size={13} />}
          </div>
          <span className="cr-label" style={{ margin: 0 }}>Procedimento recorrente?</span>
        </label>
      </div>

      {form.recurring && (
        <>
          <div className="cr-field"><label className="cr-label">Intervalo entre sessões</label>
            <select className="cr-select" value={selectedKey}
              onChange={(e) => {
                const key = e.target.value;
                if (key === "custom") setForm({ ...form, frequencyUnit: "dias", frequencyValue: form.frequencyValue || 30 });
                else {
                  const preset = FREQUENCY_PRESETS.find((f) => f.key === key);
                  setForm({ ...form, frequencyUnit: preset ? preset.unit : "meses", frequencyValue: preset ? preset.value : "" });
                }
              }}>
              <option value="">Selecione…</option>
              {FREQUENCY_PRESETS.filter((f) => f.key !== "custom").map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
              <option value="custom">Personalizada (em dias)</option>
            </select>
            {selectedKey === "custom" && (
              <input type="number" min="1" className="cr-input" style={{ marginTop: 6 }}
                value={form.frequencyValue || ""} placeholder="quantos dias?"
                onChange={(e) => setForm({ ...form, frequencyUnit: "dias", frequencyValue: Number(e.target.value) })} />
            )}
            {preview && <p className="cr-sub" style={{ marginTop: 4 }}>Próxima manutenção calculada: {fmtDateShort(preview)}</p>}
          </div>
          <div className="cr-field"><label className="cr-label">Avisar com quanto tempo de antecedência?</label>
            <div className="cr-row" style={{ flexWrap: "wrap" }}>
              {ALERT_DAYS_OPTIONS.map((d) => (
                <label key={d} className="cr-chip" style={{ cursor: "pointer", background: (form.alertDays || []).includes(d) ? "var(--clay)" : undefined, color: (form.alertDays || []).includes(d) ? "#fff" : undefined }}>
                  <input type="checkbox" checked={(form.alertDays || []).includes(d)} onChange={() => toggleAlertDay(d)} style={{ marginRight: 4 }} />
                  {d === 0 ? "no dia" : `${d} dias antes`}
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      {item && onMerge && mergeTargets.length > 0 && (
        <>
          <FormSection title="Mesclar procedimentos" />
          <p className="cr-sub" style={{ marginTop: 0 }}>Se este procedimento e outro são o mesmo, junte os dois: sessões da agenda, histórico e vínculo com Finanças passam para o outro e este card sai.</p>
          <div className="cr-row" style={{ flexWrap: "wrap" }}>
            <select className="cr-select" style={{ flex: "1 1 200px" }} value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} aria-label="Procedimento para mesclar">
              <option value="">Escolha o procedimento…</option>
              {mergeTargets.map((target) => <option key={target.id} value={target.id}>{target.name || "Sem nome"}</option>)}
            </select>
            <button type="button" className="cr-btn" disabled={!mergeTarget} onClick={() => setConfirmMerge(true)}><Merge size={14} /> Mesclar</button>
          </div>
          {confirmMerge && (
            <ConfirmModal title="Mesclar procedimentos" confirmLabel="Mesclar"
              message={`Juntar "${form.name || "este procedimento"}" em "${mergeTargets.find((t) => t.id === mergeTarget)?.name || ""}"? Este card deixa de existir; nada das sessões, histórico ou Finanças é apagado.`}
              onConfirm={() => { setConfirmMerge(false); onMerge(item.id, mergeTarget); }} onCancel={() => setConfirmMerge(false)} />
          )}
        </>
      )}

      <FormSection title="Resultado e observações" />
      <div className="cr-field"><label className="cr-label">Resultado (esperado / obtido)</label>
        <input className="cr-input" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Link (referência, vídeo, post…)</label>
        <input className="cr-input" value={form.link || ""} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Observações</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      {item && (
        <>
          <FormSection title="Histórico de realizações" />
          {(form.history || []).length === 0 && <p className="cr-sub" style={{ marginTop: 0 }}>Nenhuma realização registrada ainda.</p>}
          {(form.history || []).map((h) => (
            <div className="cr-list-row" key={h.id}>
              <span className="cr-chip">{fmtDateShort(h.date)}</span>
              <span className="cr-list-title" style={{ flex: 1 }}>{[h.professional, h.clinic].filter(Boolean).join(" · ") || "Realizado"}{h.result ? `: ${h.result}` : ""}</span>
              {h.cost > 0 && <strong>{fmtBRL(h.cost)}</strong>}
            </div>
          ))}
          <button className="cr-btn primary" style={{ marginTop: 8 }} onClick={onRegister}>+ Registrar realização</button>
        </>
      )}
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

// Lugares de um procedimento: o principal e os adicionais (mesmo procedimento feito em mais de um lugar).
function placeIdsOf(b) {
  return Array.from(new Set([b.placeId, ...(Array.isArray(b.extraPlaceIds) ? b.extraPlaceIds : [])].filter(Boolean)));
}
const procNameKey = (name) => String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

// Remove um lugar; procedimentos que o usavam ficam com o nome no campo Clínica ("keep") ou em branco ("blank").
function removePlaceFrom(places, beauty, id, mode) {
  const place = places.find((p) => p.id === id);
  const name = (place?.name || "").trim();
  return {
    places: places.filter((p) => p.id !== id),
    beauty: beauty.map((b) => {
      if ((b.extraPlaceIds || []).includes(id)) b = { ...b, extraPlaceIds: b.extraPlaceIds.filter((x) => x !== id) };
      if (b.placeId !== id) return b;
      if (mode === "keep") return { ...b, placeId: "", clinic: b.clinic || name };
      return { ...b, placeId: "", clinic: (b.clinic || "").trim().toLowerCase() === name.toLowerCase() ? "" : b.clinic };
    }),
  };
}

function PlaceRemoveModal({ place, usedBy, onConfirm, onCancel }) {
  const [mode, setMode] = useState("keep");
  return (
    <Modal size="small" title="Excluir lugar" onClose={onCancel}>
      <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 0 }}>Excluir "{place.name}"?</p>
      {usedBy.length > 0 && (
        <>
          <p className="cr-sub" style={{ marginTop: 0 }}>
            Este lugar está em uso em {usedBy.length === 1 ? "1 procedimento" : `${usedBy.length} procedimentos`} ({usedBy.slice(0, 4).map((b) => b.name).join(", ")}{usedBy.length > 4 ? "…" : ""}). Nenhum procedimento é apagado. O que fazer com eles?
          </p>
          <div style={{ display: "grid", gap: 6, marginBottom: 12 }}>
            <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap", gap: 8 }}>
              <input type="radio" name="place-remove" checked={mode === "keep"} onChange={() => setMode("keep")} style={{ minHeight: 0 }} />
              <span style={{ fontSize: 14 }}>Manter o nome "{place.name}" no procedimento (campo Clínica)</span>
            </label>
            <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap", gap: 8 }}>
              <input type="radio" name="place-remove" checked={mode === "blank"} onChange={() => setMode("blank")} style={{ minHeight: 0 }} />
              <span style={{ fontSize: 14 }}>Deixar o local em branco</span>
            </label>
          </div>
        </>
      )}
      <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8 }}>
        <button type="button" className="cr-btn" onClick={onCancel}>Cancelar</button>
        <button type="button" className="cr-btn primary" style={{ background: "#A1493C" }} onClick={() => onConfirm(mode)}>Excluir</button>
      </div>
    </Modal>
  );
}

// Lista de lugares no cadastro do procedimento: escolher, criar, renomear (lápis) e excluir (lixeira).
function PlacePicker({ places, value, onChange, tools }) {
  const [renaming, setRenaming] = useState(null);
  const [newName, setNewName] = useState("");
  const [removing, setRemoving] = useState(null);
  const addPlace = () => {
    const name = newName.trim();
    if (!name || !tools) return;
    const id = tools.add(name);
    setNewName("");
    onChange(id);
  };
  const saveRename = () => {
    if (renaming && renaming.name.trim() && tools) tools.rename(renaming.id, renaming.name.trim());
    setRenaming(null);
  };
  return (
    <div>
      <div className="cr-place-picker" role="radiogroup" aria-label="Local do procedimento">
        <div className={`cr-place-option ${!value ? "is-selected" : ""}`}>
          <label><input type="radio" name="place-pick" checked={!value} onChange={() => onChange("")} /> Nenhum local escolhido</label>
        </div>
        {places.filter((place) => !place.noReturn || place.id === value).map((place) => (
          <div key={place.id} className={`cr-place-option ${value === place.id ? "is-selected" : ""}`}>
            {renaming?.id === place.id ? (
              <>
                <input className="cr-input" style={{ flex: 1, padding: "4px 8px" }} autoFocus value={renaming.name} aria-label="Novo nome do lugar"
                  onChange={(e) => setRenaming({ ...renaming, name: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveRename(); } if (e.key === "Escape") setRenaming(null); }} />
                <button type="button" className="cr-btn ghost" aria-label="Salvar nome" title="Salvar" onClick={saveRename}><Check size={14} /></button>
                <button type="button" className="cr-btn ghost" aria-label="Cancelar" title="Cancelar" onClick={() => setRenaming(null)}><X size={14} /></button>
              </>
            ) : (
              <>
                <label><input type="radio" name="place-pick" checked={value === place.id} onChange={() => onChange(place.id)} /> {place.name || "Sem nome"}</label>
                {tools && <button type="button" className="cr-btn ghost" aria-label={`Renomear ${place.name}`} title="Renomear" onClick={() => setRenaming({ id: place.id, name: place.name || "" })}><Pencil size={14} /></button>}
                {tools && <button type="button" className="cr-btn ghost danger" aria-label={`Excluir ${place.name}`} title="Excluir" onClick={() => setRemoving(place)}><Trash2 size={14} /></button>}
              </>
            )}
          </div>
        ))}
      </div>
      {tools && (
        <div className="cr-row" style={{ marginTop: 6, flexWrap: "wrap" }}>
          <input className="cr-input" style={{ flex: "1 1 180px" }} placeholder="Novo lugar (nome da clínica)" value={newName}
            onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPlace(); } }} />
          <button type="button" className="cr-btn" disabled={!newName.trim()} onClick={addPlace}><Plus size={14} /> Adicionar novo lugar</button>
        </div>
      )}
      {removing && (
        <PlaceRemoveModal place={removing} usedBy={tools.usage(removing.id)} onCancel={() => setRemoving(null)}
          onConfirm={(mode) => {
            const wasSelected = value === removing.id;
            tools.remove(removing.id, mode);
            if (wasSelected) onChange("", mode === "keep" ? { keepName: removing.name } : { clearName: removing.name });
            setRemoving(null);
          }} />
      )}
    </div>
  );
}

function PlacesPanel({ places: allPlaces, setPlaces: setAllPlaces, beauty, setBeauty }) {
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  // lugares marcados "Não quero voltar" saem da lista normal e ficam num tópico recolhido no fim (continuam guardados)
  const places = allPlaces.filter((p) => !p.noReturn);
  const noReturnPlaces = allPlaces.filter((p) => p.noReturn);
  const noReturnCount = noReturnPlaces.length;
  const setPlaces = setAllPlaces;

  const savePlace = (data) => {
    const { procedureIds, ...place } = data;
    setPlaces(upsertById(allPlaces, place));
    if (Array.isArray(procedureIds)) {
      let changed = false;
      const next = beauty.map((b) => {
        const has = placeIdsOf(b).includes(place.id);
        const extras = Array.isArray(b.extraPlaceIds) ? b.extraPlaceIds : [];
        if (procedureIds.includes(b.id) && !has) {
          changed = true;
          // já tem outro lugar: este entra como lugar adicional (o mesmo procedimento em mais de um lugar)
          return b.placeId ? { ...b, extraPlaceIds: [...extras, place.id] } : { ...b, placeId: place.id };
        }
        if (!procedureIds.includes(b.id) && has) {
          changed = true;
          if (b.placeId === place.id) return { ...b, placeId: extras[0] || "", extraPlaceIds: extras.slice(1) };
          return { ...b, extraPlaceIds: extras.filter((x) => x !== place.id) };
        }
        return b;
      });
      if (changed) setBeauty(next);
    }
  };
  const removePlace = (id, mode) => {
    const next = removePlaceFrom(allPlaces, beauty, id, mode);
    setPlaces(next.places);
    if (next.beauty.some((b, i) => b !== beauty[i])) setBeauty(next.beauty);
    setConfirmDel(null);
  };

  return (
    <div>
      <div className="cr-row" style={{ margin: "14px 0", justifyContent: "space-between" }}>
        <p className="cr-sub" style={{ margin: 0 }}>Os locais e profissionais que você já conheceu ou quer conhecer.</p>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo lugar</button>
      </div>
      {places.length === 0 && <p className="cr-empty">{noReturnCount > 0 ? "Todos os seus lugares estão em \"Não quero voltar\"." : "Nenhum lugar cadastrado ainda. Clique em \"Novo lugar\" para começar."}</p>}
      {[places, noReturnPlaces].map((group, groupIndex) => {
        const grid = (
      <div className="cr-grid cr-grid-3" key={groupIndex}>
        {group.map((p) => {
          const procs = beauty.filter((b) => !b.archived && (placeIdsOf(b).includes(p.id) || (!b.placeId && b.clinic && b.clinic.trim().toLowerCase() === (p.name || "").trim().toLowerCase())));
          return (
            <div className="cr-card" key={p.id}>
              <div className="cr-row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>{p.name}</h3>
                <div className="cr-row" style={{ gap: 2 }}>
                  <button className="cr-btn ghost" onClick={() => setEditing(p)}><Pencil size={13} /></button>
                  <button className="cr-btn ghost danger" onClick={() => setConfirmDel(p)}><Trash2 size={13} /></button>
                </div>
              </div>
              {Number(p.rating) > 0 && (
                <p style={{ margin: "4px 0", color: "#C9962E", letterSpacing: 2 }}>{"★".repeat(Number(p.rating))}<span style={{ color: "#D9D2C5" }}>{"★".repeat(5 - Number(p.rating))}</span></p>
              )}
              {p.noReturn && (
                <div className="cr-noreturn-box">
                  <strong>Não quero voltar</strong>
                  {p.noReturnNote && <span>{p.noReturnNote}</span>}
                  <button type="button" className="cr-btn ghost" style={{ padding: "2px 6px", minHeight: 0, justifySelf: "start" }}
                    onClick={() => setPlaces(allPlaces.map((x) => (x.id === p.id ? { ...x, noReturn: false } : x)))}>Voltar a mostrar este lugar</button>
                </div>
              )}
              {p.professional && <p className="cr-sub" style={{ margin: "4px 0" }}>Profissional: {p.professional}</p>}
              {p.address && (
                <button className="cr-btn ghost" style={{ padding: "2px 0", textAlign: "left", height: "auto" }} onClick={() => openExternalLink(mapsUrl(p.address))}>
                  📍 {p.address}
                </button>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 6, margin: "10px 0" }}>
                {p.instagram && <button className="cr-btn primary" style={{ justifyContent: "center" }} onClick={() => openExternalLink(instagramUrl(p.instagram))}>Instagram {p.instagram.startsWith("http") ? "" : p.instagram.startsWith("@") ? p.instagram : "@" + p.instagram}</button>}
                {p.booking && <button className="cr-btn primary" style={{ justifyContent: "center" }} onClick={() => openExternalLink(siteUrl(p.booking))}>Agendar</button>}
                {p.site && <button className="cr-btn" style={{ justifyContent: "center" }} onClick={() => openExternalLink(siteUrl(p.site))}>Site</button>}
              </div>
              {procs.length > 0 && (
                <div>
                  <p className="cr-label" style={{ marginBottom: 4 }}>Procedimentos</p>
                  <div className="cr-row" style={{ flexWrap: "wrap", gap: 4 }}>{procs.map((b) => <span className="cr-chip" key={b.id}>{b.name}</span>)}</div>
                </div>
              )}
              {p.notes && <p style={{ fontSize: 12.5, color: "var(--ink-soft)", marginTop: 8 }}>{p.notes}</p>}
            </div>
          );
        })}
      </div>
        );
        if (groupIndex === 0) return grid;
        if (!group.length) return null;
        return (
          <CollapsibleSection key="noreturn" id="places:noreturn" title="Não quero voltar" count={group.length}>
            {grid}
          </CollapsibleSection>
        );
      })}
      {editing && <PlaceModal item={editing === "new" ? null : editing} beauty={beauty} places={allPlaces} onSave={savePlace} onClose={() => setEditing(null)} />}
      {confirmDel && (
        <PlaceRemoveModal place={confirmDel} usedBy={beauty.filter((b) => !b.archived && placeIdsOf(b).includes(confirmDel.id))}
          onConfirm={(mode) => removePlace(confirmDel.id, mode)} onCancel={() => setConfirmDel(null)} />
      )}
    </div>
  );
}

function PlaceModal({ item, beauty, places = [], onSave, onClose }) {
  const [openNote, setOpenNote] = useState(null);
  const [form, setForm] = useState(item
    ? { ...item, procedureIds: beauty.filter((b) => placeIdsOf(b).includes(item.id)).map((b) => b.id) }
    : { name: "", address: "", instagram: "", site: "", booking: "", professional: "", notes: "", rating: 0, procedureIds: [] });
  // procedimentos excluídos ficam arquivados (por terem histórico): não aparecem mais na lista
  const activeProcedures = beauty.filter((b) => !b.archived);
  // em quais OUTROS lugares o procedimento (ou outro card com o mesmo nome) já foi registrado
  const otherPlacesOf = (b) => {
    const ids = new Set();
    activeProcedures.filter((x) => x.id === b.id || procNameKey(x.name) === procNameKey(b.name))
      .forEach((x) => placeIdsOf(x).forEach((id) => ids.add(id)));
    if (item?.id) ids.delete(item.id);
    return [...ids].map((id) => places.find((p) => p.id === id)?.name).filter(Boolean);
  };
  const autoStatus = useAutoSave(form, onSave);
  const toggleProc = (id) => {
    const has = form.procedureIds.includes(id);
    setForm({ ...form, procedureIds: has ? form.procedureIds.filter((x) => x !== id) : [...form.procedureIds, id] });
  };
  return (
    <Modal title={item ? "Editar lugar" : "Novo lugar"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome do estabelecimento</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Endereço</label>
        <input className="cr-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Instagram</label>
          <input className="cr-input" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Profissional</label>
          <input className="cr-input" value={form.professional} onChange={(e) => setForm({ ...form, professional: e.target.value })} /></div>
      </div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Site</label>
          <input className="cr-input" value={form.site} onChange={(e) => setForm({ ...form, site: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Link de agendamento</label>
          <input className="cr-input" value={form.booking} onChange={(e) => setForm({ ...form, booking: e.target.value })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Avaliação pessoal</label>
        <div className="cr-row" style={{ gap: 2 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} estrela${n === 1 ? "" : "s"}`} aria-pressed={Number(form.rating) === n}
              title={Number(form.rating) === n ? "Clique de novo para tirar a avaliação" : undefined}
              onClick={() => setForm({ ...form, rating: Number(form.rating) === n ? 0 : n })}
              style={{ border: "none", background: "none", cursor: "pointer", fontSize: 24, color: n <= Number(form.rating) ? "#C9962E" : "#D9D2C5", padding: 2 }}>★</button>
          ))}
          {Number(form.rating) > 0 && (
            <button type="button" className="cr-btn ghost cr-star-clear" aria-label="Limpar avaliação" title="Limpar avaliação" onClick={() => setForm({ ...form, rating: 0 })}>
              <X size={12} /> Limpar
            </button>
          )}
        </div></div>
      {activeProcedures.length > 0 && (
        <div className="cr-field"><label className="cr-label">Procedimentos feitos ou planejados aqui</label>
          <div style={{ maxHeight: 160, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 10, padding: 8 }}>
            {activeProcedures.map((b) => {
              const others = otherPlacesOf(b);
              return (
                <div key={b.id} className={`cr-proc-pick ${others.length ? "is-elsewhere" : ""}`}>
                  <label className="cr-row" style={{ cursor: "pointer", flexWrap: "nowrap", minWidth: 0 }}>
                    <input type="checkbox" checked={form.procedureIds.includes(b.id)} onChange={() => toggleProc(b.id)} />
                    <span style={{ fontSize: 13, overflowWrap: "anywhere" }}>{b.name}</span>
                  </label>
                  {others.length > 0 && (
                    <button type="button" className="cr-proc-pick-note" title={`Já registrado em: ${others.join(", ")}`}
                      aria-expanded={openNote === b.id} onClick={() => setOpenNote(openNote === b.id ? null : b.id)}>
                      {others.length === 1 ? `já registrado em ${others[0]}` : `já em ${others.length} lugares`}
                    </button>
                  )}
                  {openNote === b.id && <span className="cr-proc-pick-list">Já registrado em: {others.join(", ")}</span>}
                </div>
              );
            })}
          </div></div>
      )}
      <div className="cr-field"><label className="cr-label">Observações</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      {/* opção discreta: tira o lugar da lista normal, sem apagar nada */}
      <div className="cr-noreturn-field">
        <label className="cr-row" style={{ cursor: "pointer", gap: 8, flexWrap: "nowrap" }}>
          <input type="checkbox" checked={!!form.noReturn} onChange={(e) => setForm({ ...form, noReturn: e.target.checked })} style={{ minHeight: 0 }} />
          <span>Não quero voltar</span>
        </label>
        {form.noReturn && (
          <textarea className="cr-textarea" style={{ marginTop: 6, minHeight: 60 }} placeholder="Motivo (ex.: atendimento ruim, resultado ruim)"
            value={form.noReturnNote || ""} onChange={(e) => setForm({ ...form, noReturnNote: e.target.value })} />
        )}
      </div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* VISION BOARD                                                            */
/* ---------------------------------------------------------------------- */

function VisionView({ vision, setVision }) {
  const [editing, setEditing] = useState(null);
  const [zoom, setZoom] = useState(null);
  const save = (data) => { setVision(upsertById(vision, data)); };
  const remove = (id) => setVision(vision.filter((x) => x.id !== id));
  const move = (id, dir) => {
    const idx = vision.findIndex((x) => x.id === id);
    const to = idx + dir;
    if (to < 0 || to >= vision.length) return;
    const copy = [...vision];
    [copy[idx], copy[to]] = [copy[to], copy[idx]];
    setVision(copy);
  };

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Vision Board</h1><p className="cr-sub">Imagens e frases que representam onde você quer chegar. Clique numa imagem para ver em tela cheia.</p></div>
        <div className="cr-row cr-add-row">
          <CardFieldsTabButton tab="vision" />
          <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Adicionar imagem ou frase</button>
        </div>
      </div>
      {vision.length === 0 && <p className="cr-empty">Seu quadro de inspiração está vazio. Clique em "Adicionar imagem ou frase" para começar.</p>}
      <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 380px), 1fr))", gap: 20 }}>
        {vision.map((v, i) => (
          <div className={`cr-card ${personalizedCardClass(v)}`} key={v.id} style={{ padding: 12, ...personalizedCardStyle(v) }}>
            {v.type === "image" && v.content && (
              <CardImage item={v} src={v.content} alt="" onClick={() => setZoom(v.content)}
                style={{ maxHeight: "60vh", borderRadius: 12, marginBottom: 10, cursor: "zoom-in" }} />
            )}
            {v.type === "quote" && (
              <p className="cr-serif" style={{ fontSize: 22, lineHeight: 1.35, fontStyle: "italic", margin: "18px 8px 22px", textAlign: "center" }}>"{v.content}"</p>
            )}
            {cardFieldShown("vision", "note") && <CardExtraText item={v} />}
            <div className="cr-row" style={{ justifyContent: "space-between" }}>
              <div className="cr-row"><span className="cr-chip">{v.category}</span>{cardFieldShown("vision", "topic") && <CardTopicChip item={v} />}</div>
              <div className="cr-row" style={{ gap: 2 }}>
                <button className="cr-btn ghost" disabled={i === 0} onClick={() => move(v.id, -1)}>↑</button>
                <button className="cr-btn ghost" disabled={i === vision.length - 1} onClick={() => move(v.id, 1)}>↓</button>
                <button className="cr-btn ghost" onClick={() => setEditing(v)}><Pencil size={13} /></button>
                <button className="cr-btn ghost danger" onClick={() => remove(v.id)}><Trash2 size={13} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {zoom && (
        <div className="cr-modal-backdrop" onClick={() => setZoom(null)} style={{ cursor: "zoom-out" }}>
          <img src={zoom} alt="" style={{ maxWidth: "94vw", maxHeight: "92vh", borderRadius: 12, objectFit: "contain" }} />
        </div>
      )}
      {editing && <VisionModal item={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}

function VisionModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { type: "image", content: "", category: "pessoal" });
  const [fileError, setFileError] = useState("");
  const autoStatus = useAutoSave(form, onSave, undefined);
  const [fileInfo, setFileInfo] = useState("");

  const handleFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setFileInfo(`Selecionado: ${file.name} (${(file.size / 1024).toFixed(0)}KB)`);
    // Alguns dispositivos não informam o tipo do arquivo — só bloqueia se
    // o tipo vier preenchido E não for imagem (nunca bloqueia por tipo vazio).
    if (file.type && !file.type.startsWith("image/")) { setFileError("Escolha um arquivo de imagem."); return; }
    if (file.size > 1.5 * 1024 * 1024) { setFileError("Imagem grande demais (máx. 1,5MB) — todas as imagens do quadro dividem o mesmo espaço de armazenamento, então fotos menores cabem mais."); return; }
    setFileError("");
    const reader = new FileReader();
    reader.onload = async () => {
      // confirma que este ambiente consegue guardar a imagem de verdade antes de aceitá-la
      const stored = await verifyStorageWrite(reader.result);
      if (!stored) {
        setFileError("Não consegui guardar essa imagem aqui (o navegador ou o armazenamento bloqueou). Tente uma imagem menor ou use o campo de link (URL).");
        return;
      }
      setForm((f) => ({ ...f, content: reader.result }));
    };
    reader.onerror = () => setFileError("Não consegui ler esse arquivo. Tente outra imagem.");
    reader.readAsDataURL(file);
  };

  return (
    <Modal title={item ? "Editar item" : "Adicionar ao vision board"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Tipo</label>
        <select className="cr-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, content: "" })}>
          <option value="image">imagem</option><option value="quote">frase</option>
        </select></div>

      {form.type === "image" ? (
        <>
          <div className="cr-field">
            <label className="cr-label">Enviar imagem do dispositivo</label>
            <input type="file" accept="image/*" className="cr-input" onChange={handleFile} />
            {fileInfo && !fileError && <p className="cr-sub" style={{ margin: "4px 0 0" }}>{fileInfo}</p>}
            {fileError && <p className="cr-sub" style={{ color: "#A1493C", margin: "4px 0 0" }}>{fileError}</p>}
          </div>
          <div className="cr-field">
            <label className="cr-label">ou link de imagem (URL)</label>
            <input className="cr-input" value={form.content && form.content.startsWith("data:") ? "" : form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>
          {form.content && (
            <div className="cr-field">
              <img src={form.content} alt="" style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 10 }} />
            </div>
          )}
        </>
      ) : (
        <div className="cr-field"><label className="cr-label">Frase</label>
          <textarea className="cr-textarea" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
      )}

      <div className="cr-field"><label className="cr-label">Categoria</label>
        <ManagedSelect listKey="visionCategory" value={form.category} emptyLabel="Sem categoria" onChange={(v) => setForm({ ...form, category: v })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* DIÁRIO / JOURNAL                                                        */
/* ---------------------------------------------------------------------- */

function JournalView({ journal, setJournal }) {
  const [editing, setEditing] = useState(null);
  const save = (data) => { setJournal(upsertById(journal, data)); };
  const remove = (id) => setJournal(journal.filter((x) => x.id !== id));

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Diário</h1><p className="cr-sub">Reflexões, gratidão e revisão dos dias.</p></div>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Nova entrada</button>
      </div>
      <div className="cr-card" style={{ marginTop: 16 }}>
        {journal.length === 0 && <p className="cr-empty">Nenhuma entrada ainda.</p>}
        {journal.slice().sort((a, b) => b.date.localeCompare(a.date)).map((j) => (
          <div key={j.id} style={{ borderBottom: "1px solid var(--line)", padding: "12px 4px" }}>
            <div className="cr-row" style={{ justifyContent: "space-between" }}>
              <div className="cr-row"><span style={{ fontSize: 18 }}>{j.mood}</span><span className="cr-chip">{fmtDateShort(j.date)}</span></div>
              <div className="cr-row" style={{ gap: 2 }}>
                <button className="cr-btn ghost" onClick={() => setEditing(j)}><Pencil size={13} /></button>
                <button className="cr-btn ghost danger" onClick={() => remove(j.id)}><Trash2 size={13} /></button>
              </div>
            </div>
            {j.gratitude && <p style={{ fontSize: 13, margin: "6px 0 2px", fontStyle: "italic", color: "var(--ink-soft)" }}>Gratidão: {j.gratitude}</p>}
            <p style={{ fontSize: 13.5, margin: "4px 0 0" }}>{j.content}</p>
          </div>
        ))}
      </div>
      {editing && <JournalModal entry={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}

function JournalModal({ entry, onSave, onClose }) {
  const [form, setForm] = useState(entry || { date: todayStr(), mood: "😊", gratitude: "", content: "" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={entry ? "Editar entrada" : "Nova entrada de diário"} onClose={onClose}>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Data</label>
          <input type="date" className="cr-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Humor</label>
          <select className="cr-select" value={form.mood} onChange={(e) => setForm({ ...form, mood: e.target.value })}>
            <option value="😊">😊 bem</option><option value="😐">😐 neutro</option><option value="😔">😔 difícil</option><option value="🤩">🤩 ótimo</option>
          </select></div>
      </div>
      <div className="cr-field"><label className="cr-label">Gratidão do dia</label>
        <input className="cr-input" value={form.gratitude} onChange={(e) => setForm({ ...form, gratitude: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Reflexão</label>
        <textarea className="cr-textarea" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* BUSCA GLOBAL                                                            */
/* ---------------------------------------------------------------------- */

function GlobalSearchView({ query, setQuery, all, goTo }) {
  const results = useMemo(() => {
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase();
    const out = [];
    all.tasks.forEach((x) => x.title.toLowerCase().includes(q) && out.push({ label: x.title, kind: "Tarefa", tab: "tasks" }));
    all.goals.forEach((x) => x.name.toLowerCase().includes(q) && out.push({ label: x.name, kind: "Meta", tab: "goals" }));
    all.habits.forEach((x) => x.name.toLowerCase().includes(q) && out.push({ label: x.name, kind: "Hábito", tab: "habits" }));
    all.finance.forEach((x) => (x.desc || x.category || "").toLowerCase().includes(q) && out.push({ label: x.desc || x.category, kind: "Finanças", tab: "finance" }));
    all.notes.forEach((x) => (x.title + x.content).toLowerCase().includes(q) && out.push({ label: x.title, kind: "Nota", tab: "notes" }));
    all.study.forEach((x) => (x.title + x.subject).toLowerCase().includes(q) && out.push({ label: x.title, kind: "Estudos", tab: "study" }));
    all.career.forEach((x) => x.title.toLowerCase().includes(q) && out.push({ label: x.title, kind: "Carreira", tab: "career" }));
    all.beauty.forEach((x) => x.name.toLowerCase().includes(q) && out.push({ label: x.name, kind: "Beleza", tab: "beauty" }));
    all.apps.forEach((x) => x.name.toLowerCase().includes(q) && out.push({ label: x.name, kind: "App", tab: "apps" }));
    all.shopping.forEach((x) => x.name.toLowerCase().includes(q) && out.push({ label: x.name, kind: "Wishlist", tab: "shopping" }));
    all.hobbies.forEach((x) => x.name.toLowerCase().includes(q) && out.push({ label: x.name, kind: "Hobby", tab: "hobbies" }));
    all.personaldev.forEach((x) => x.criterio.toLowerCase().includes(q) && out.push({ label: x.criterio, kind: "Desenvolvimento Pessoal", tab: "personaldev" }));
    all.selfcare.forEach((x) => (x.title + x.content).toLowerCase().includes(q) && out.push({ label: x.title, kind: "Self-Care", tab: "selfcare" }));
    return out;
  }, [query, all]);

  return (
    <div>
      <h1 className="cr-h1 cr-serif">Busca global</h1>
      <p className="cr-sub">Encontre qualquer coisa em qualquer área do sistema.</p>
      <input className="cr-input" style={{ maxWidth: 320, margin: "10px 0 18px" }} placeholder="ex: dentista, Paris, skincare…" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
      <div className="cr-card">
        {query.length < 2 && <p className="cr-empty">Digite ao menos 2 letras para buscar.</p>}
        {query.length >= 2 && results.length === 0 && <p className="cr-empty">Nada encontrado para "{query}".</p>}
        {results.map((r, i) => (
          <div className="cr-list-row" key={i}>
            <span className="cr-chip">{r.kind}</span>
            <span className="cr-list-title" style={{ flex: 1 }}>{r.label}</span>
            <button className="cr-btn ghost" onClick={() => goTo(r.tab)}>abrir <ChevronRight size={13} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* CASA                                                                    */
/* ---------------------------------------------------------------------- */

function HouseView({ house, setHouse }) {
  const [editing, setEditing] = useState(null);
  const save = (data) => { setHouse(upsertById(house, data)); };
  const remove = (id) => setHouse(house.filter((x) => x.id !== id));

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Casa</h1><p className="cr-sub">Manutenção, organização e pendências domésticas.</p></div>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> {showEssentials ? "Novo essencial" : "Novo item"}</button>
      </div>
      <div className="cr-card" style={{ marginTop: 16 }}>
        {house.length === 0 && <p className="cr-empty">Nada registrado ainda.</p>}
        {house.map((h) => (
          <div className="cr-list-row" key={h.id}>
            <div className={`cr-checkbox ${h.done ? "checked" : ""}`} onClick={() => setHouse(house.map((x) => x.id === h.id ? { ...x, done: !x.done } : x))}>
              {h.done && <Check size={13} />}
            </div>
            <span className="cr-list-title" style={{ flex: 1, textDecoration: h.done ? "line-through" : "none" }}>{h.item}</span>
            <span className="cr-chip">{h.room}</span>
            <span className="cr-chip">{h.type}</span>
            {h.dueDate && <span className="cr-chip">{fmtDateShort(h.dueDate)}</span>}
            <button className="cr-btn ghost" onClick={() => setEditing(h)}><Pencil size={14} /></button>
            <button className="cr-btn ghost danger" onClick={() => remove(h.id)}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      {editing && <HouseModal item={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}

function HouseModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { item: "", room: "", type: "manutencao", dueDate: todayStr(), done: false, notes: "" });
  const autoStatus = useAutoSave(form, onSave, undefined);
  return (
    <Modal title={item ? "Editar item" : "Novo item da casa"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">O que precisa ser feito</label>
        <input className="cr-input" value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Cômodo</label>
          <input className="cr-input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="ex: cozinha" /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Tipo</label>
          <select className="cr-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="manutencao">manutenção</option><option value="organizacao">organização</option>
            <option value="compra">compra doméstica</option><option value="conta">conta</option>
          </select></div>
      </div>
      <div className="cr-field"><label className="cr-label">Data</label>
        <input type="date" className="cr-input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Notas</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* COMPRAS / WISHLIST                                                      */
/* ---------------------------------------------------------------------- */

function parseProductStatus(notes) {
  const n = (notes || "").toLowerCase();
  if (n.includes("acabou")) return "acabou";
  if (n.includes("ainda tem")) return "ainda tem";
  if (n.includes("comprei") || n.includes("comprado")) return "comprado";
  return "";
}

function inferShoppingKind(s) {
  if (s.kind) {
    const storedKind = String(s.kind).trim().toLowerCase();
    if (storedKind === "desejos") return "desejo";
    if (storedKind === "produtos") return "produto";
    if (storedKind === "rotinas") return "rotina";
    if (storedKind === "recomprar") return "produto";
    return storedKind;
  }
  const cat = (s.category || "").trim().toLowerCase();
  if (cat === "skin care" || cat === "hair care" || cat === "skincare" || cat === "haircare") return "rotina";
  if ((s.notes || "").toLowerCase().includes("status:") && looksLikeProductName(s.name)) return "rotina";
  return "desejo";
}

function productStatus(s) {
  const st = s.status;
  if (!st || st === "desejado") return parseProductStatus(s.notes) || "ainda tem";
  return st;
}

const PURCHASE_CLASS_OPTIONS = [
  { value: "unico", label: "Compra única" },
  { value: "cotidiano", label: "Cotidiano" },
  { value: "periodico", label: "Periódico" },
  { value: "outro", label: "Outro" },
];

function purchaseClassLabel(value) {
  return PURCHASE_CLASS_OPTIONS.find((option) => option.value === value)?.label || "Não informado";
}

// Seções da Wishlist: cada uma tem lista, filtros e personalização de card próprios.
// Os nomes ficam em settings.wishlistSections e podem ser renomeados no app.
const DEFAULT_WISHLIST_SECTIONS = [
  { id: "wishlist", name: "Minha Wishlist" },
  { id: "essenciais", name: "Meus essenciais" },
  { id: "comprinhas", name: "Comprinhas" },
];

// Todas as seções na ordem salva (inclusive as padrão excluídas, marcadas como ocultas).
function wishlistSectionsAll(settings) {
  const saved = Array.isArray(settings?.wishlistSections) ? settings.wishlistSections.filter((section) => section && section.id) : [];
  const merged = saved.map((section) => ({ ...(DEFAULT_WISHLIST_SECTIONS.find((def) => def.id === section.id) || {}), ...section }));
  DEFAULT_WISHLIST_SECTIONS.forEach((def, index) => {
    if (!merged.some((entry) => entry.id === def.id)) merged.splice(Math.min(index, merged.length), 0, { ...def });
  });
  return merged.map((section) => ({
    ...section,
    name: String(section.name || "").trim() || DEFAULT_WISHLIST_SECTIONS.find((def) => def.id === section.id)?.name || "Seção",
  }));
}

function wishlistSections(settings) {
  return wishlistSectionsAll(settings).filter((section) => !section.hidden);
}

// Itens antigos não têm "section": os marcados como essenciais vão para Meus essenciais, o resto para Minha Wishlist.
function shoppingSectionOf(item, sections) {
  const id = item.section || (item.essential ? "essenciais" : "wishlist");
  return !sections || sections.some((section) => section.id === id) ? id : "wishlist";
}

const EMPTY_WISHLIST_FILTERS = { kind: "todos", status: "todos", category: "todas", viewAll: false };

function ShoppingView({ shopping, setShopping, settings, setSettings, originTarget, clearOriginTarget }) {
  const ctx = useContext(ListsContext);
  const [editing, setEditing] = useState(null);
  const [purchasing, setPurchasing] = useState(null);
  const [editingPurchase, setEditingPurchase] = useState(null);
  const [tab, setTab] = useState("wishlist"); // id da seção ou "finance"
  const [filtersBySection, setFiltersBySection] = useState({});
  const [customizingCards, setCustomizingCards] = useState(false);
  const [namingSection, setNamingSection] = useState(null); // { id?, name }
  const [editingSections, setEditingSections] = useState(false);
  const [financeFilters, setFinanceFilters] = useState({ query: "", category: "todas", purchaseClass: "todas", month: "", year: "", section: "todas" });
  const wishStatuses = getList("wishStatus");
  const sections = wishlistSections(settings);
  const activeSection = sections.find((section) => section.id === tab) || null;
  const sectionName = (id) => sections.find((section) => section.id === id)?.name || "Minha Wishlist";
  const sf = { ...EMPTY_WISHLIST_FILTERS, ...(filtersBySection[tab] || {}) };
  const setSF = (patch) => setFiltersBySection((all) => ({ ...all, [tab]: { ...EMPTY_WISHLIST_FILTERS, ...(all[tab] || {}), ...patch } }));
  const filter = sf.status;
  const filterKind = sf.kind;
  const filterCategory = sf.category;
  const viewAll = sf.viewAll;

  useEffect(() => {
    if (!activeSection && tab !== "finance") setTab("wishlist");
  }, [activeSection, tab]);

  useEffect(() => {
    if (filter !== "todos" && filter !== "recomprar" && !wishStatuses.some((status) => status.id === filter)
      && !getList("productStatus").some((status) => status.id === filter)) setSF({ status: "todos" });
  }, [settings?.lists?.wishStatus, filter]);

  useEffect(() => {
    if (!["shopping"].includes(originTarget?.type)) return;
    const item = shopping.find((entry) => entry.id === originTarget.sourceId);
    if (item) {
      const sectionId = shoppingSectionOf(item, sections);
      setTab(sectionId);
      setFiltersBySection((all) => ({ ...all, [sectionId]: { ...EMPTY_WISHLIST_FILTERS } }));
      setEditing(item);
    }
    clearOriginTarget();
  }, [originTarget, shopping, clearOriginTarget]);

  const save = (data) => {
    const markedPurchased = String(data.status || "").trim().toLowerCase() === "comprado";
    const section = data.section || shoppingSectionOf(data, sections);
    setShopping(upsertById(shopping, {
      ...data,
      section,
      essential: section === "essenciais",
      archived: data.purchaseClass === "unico" && markedPurchased ? true : data.archived,
    }));
  };
  const remove = (id) => setShopping(shopping.flatMap((item) => {
    if (item.id !== id) return [item];
    if ((item.purchaseHistory || []).length > 0) return [{ ...item, archived: true }];
    return [];
  }));
  const registerPurchase = (item, purchase) => {
    const purchaseHistory = Array.isArray(item.purchaseHistory) ? item.purchaseHistory : [];
    if (purchaseHistory.some((entry) => entry.id === purchase.id)) return;
    const kind = inferShoppingKind(item);
    setShopping(upsertById(shopping, {
      ...item,
      archived: item.purchaseClass === "unico" || item.archived,
      status: kind === "desejo" ? "comprado" : "ainda tem",
      lastPurchaseDate: purchase.date,
      nextPurchaseDate: nextFinanceDate(purchase.date, item.purchaseFrequency, item.productDurationDays),
      purchaseHistory: [purchase, ...purchaseHistory],
    }));
    setPurchasing(null);
  };
  const updatePurchase = (item, updatedPurchase, purchaseIndex) => {
    const purchaseHistory = (Array.isArray(item.purchaseHistory) ? item.purchaseHistory : [])
      .map((purchase, index) => index === purchaseIndex ? updatedPurchase : purchase);
    const latest = latestHistoryEntry(purchaseHistory);
    setShopping(upsertById(shopping, {
      ...item,
      purchaseHistory,
      lastPurchaseDate: latest?.date || "",
      nextPurchaseDate: latest ? nextFinanceDate(latest.date, item.purchaseFrequency, item.productDurationDays) : "",
    }));
    setEditingPurchase(null);
  };

  // Renomear / criar seção: só o nome muda, o conteúdo da seção continua o mesmo.
  const saveSectionName = ({ id, name }) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const current = wishlistSectionsAll(settings);
    const next = id
      ? current.map((section) => section.id === id ? { ...section, name: trimmed } : section)
      : [...current, { id: `secao-${uid()}`, name: trimmed, custom: true }];
    setSettings({ ...settings, wishlistSections: next });
    if (!id) setTab(next.filter((section) => !section.hidden).at(-1).id);
    setNamingSection(null);
  };
  const deleteSection = (id) => {
    setSettings({ ...settings, wishlistSections: wishlistSectionsAll(settings).filter((section) => section.id !== id) });
    setTab("wishlist");
    setNamingSection(null);
  };

  const withKind = shopping.filter((s) => !s.archived && !isGiftItem(s)).map((s) => {
    const kind = inferShoppingKind(s);
    const isProduct = kind === "rotina" || kind === "produto";
    return { ...s, _kind: kind, _section: shoppingSectionOf(s, sections), _status: isProduct ? productStatus(s) : (s.status || "desejado") };
  });
  const inSection = withKind.filter((item) => item._section === tab);
  // Seção de presentes (ex.: Ele): só o quadro de Presentes; a lista comum só aparece se já tiver itens nela.
  const sectionGifts = activeSection ? shopping.filter((it) => isGiftItem(it) && it.section === activeSection.id) : [];
  const isGiftSection = !!activeSection && (/^ele\b/i.test(activeSection.name.trim()) || sectionGifts.length > 0);
  const giftsOnly = isGiftSection && inSection.length === 0;
  const shouldRebuy = (item) => ["comprado", "recomprar", "quero recomprar", "acabou"].includes(item._status);
  const inTab = inSection.filter((item) => {
    if (filterKind === "desejos") return item._kind === "desejo";
    if (filterKind === "produtos") return item._kind === "produto";
    if (filterKind === "rotinas") return item._kind === "rotina";
    if (filterKind === "recomprar") return shouldRebuy(item);
    return true;
  });
  const filtered = inTab.filter((item) =>
    (filter === "todos" || item._status === filter)
    && (filterCategory === "todas" || item.category === filterCategory));
  const sectionStatuses = (() => {
    const ids = new Set(inSection.map((item) => item._status));
    const known = [...wishStatuses, ...getList("productStatus")].filter((status, index, list) =>
      list.findIndex((entry) => entry.id === status.id) === index);
    const used = known.filter((status) => ids.has(status.id));
    return used.length ? used : wishStatuses;
  })();
  const categories = wishlistCategoryOptions(inSection.map((item) => item.category));
  const purchaseRows = shopping.flatMap((item) => (Array.isArray(item.purchaseHistory) ? item.purchaseHistory : [])
    .map((purchase, index) => ({
      id: `${item.id}:${purchase.id || `${purchase.date}-${index}`}`,
      itemId: item.id,
      purchaseId: purchase.id,
      purchaseIndex: index,
      sourcePurchase: purchase,
      itemName: item.name,
      section: shoppingSectionOf(item, sections),
      date: purchase.date,
      amount: Number(purchase.amount) || 0,
      category: purchase.category || item.category || "",
      purchaseClass: item.purchaseClass || (item.purchaseFrequency === "pontual" ? "unico" : "periodico"),
      description: purchase.description || "",
    }))
    .filter((purchase) => purchase.amount > 0 && typeof purchase.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(purchase.date)));
  const purchaseYears = Array.from(new Set([
    String(new Date().getFullYear()),
    ...purchaseRows.map((purchase) => purchase.date.slice(0, 4)),
  ])).sort((a, b) => b.localeCompare(a));
  const filteredPurchaseRows = purchaseRows.filter((purchase) =>
    (!financeFilters.query || `${purchase.itemName} ${purchase.description}`.toLowerCase().includes(financeFilters.query.toLowerCase()))
    && (financeFilters.category === "todas" || purchase.category === financeFilters.category)
    && (financeFilters.purchaseClass === "todas" || purchase.purchaseClass === financeFilters.purchaseClass)
    && (financeFilters.section === "todas" || purchase.section === financeFilters.section)
    && (!financeFilters.month || purchase.date.slice(5, 7) === financeFilters.month)
    && (!financeFilters.year || purchase.date.slice(0, 4) === financeFilters.year))
    .sort((a, b) => b.date.localeCompare(a.date));
  const filteredPurchaseTotal = filteredPurchaseRows.reduce((sum, purchase) => sum + purchase.amount, 0);
  const totalByProduct = Array.from(filteredPurchaseRows.reduce((totals, purchase) => {
    const current = totals.get(purchase.itemName) || { name: purchase.itemName, total: 0, count: 0 };
    current.total += purchase.amount;
    current.count += 1;
    totals.set(purchase.itemName, current);
    return totals;
  }, new Map()).values()).sort((a, b) => b.total - a.total);
  const purchaseCategories = wishlistCategoryOptions([...purchaseRows.map((purchase) => purchase.category), ...shopping.map((item) => item.category)]);
  const editPurchaseRow = (row) => {
    const item = shopping.find((entry) => entry.id === row.itemId);
    if (!item) return;
    setEditingPurchase({
      item,
      purchase: { ...row.sourcePurchase, id: row.purchaseId || uid() },
      index: row.purchaseIndex,
    });
  };
  const totalDesejado = inSection.filter((s) => s._kind === "desejo" && !isClosedItem("wishStatus", s.status)).reduce((sum, s) => sum + Number(s.price || 0), 0);
  const originalOf = (s) => shopping.find((x) => x.id === s.id);

  const byCategory = () => {
    const map = {};
    filtered.forEach((s) => {
      const key = s.category || "Sem categoria";
      map[key] = map[key] || [];
      map[key].push(s);
    });
    return Object.entries(map);
  };

  const restockDue = inTab.filter((item) => {
    const lastPurchase = item.lastPurchaseDate || item.purchaseHistory?.[0]?.date;
    if (!lastPurchase) return false;
    const due = item.nextPurchaseDate || (lastPurchase
      ? nextFinanceDate(lastPurchase, item.purchaseFrequency, item.productDurationDays)
      : "");
    if (!due) return false;
    const daysUntil = Math.ceil((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${todayStr()}T00:00:00Z`)) / 86400000);
    return daysUntil <= 7;
  });
  const renderCard = (s) => (
    <ShoppingCard key={s.id} s={s} settings={settings} sectionId={tab} onEdit={() => setEditing(originalOf(s))} onRemove={() => remove(s.id)}
      onPurchase={() => setPurchasing(originalOf(s))} onCustomize={(patch) => save({ ...originalOf(s), ...patch })} forcePurchase={filterKind === "recomprar"} />
  );

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <p className="cr-label" style={{ margin: 0 }}>Wishlist</p>
          <h1 className="cr-h1 cr-serif" style={{ overflowWrap: "break-word" }}>{activeSection ? activeSection.name : "Financeiro"}</h1>
          <p className="cr-sub">
            {giftsOnly
              ? `${sectionGifts.length} ${sectionGifts.length === 1 ? "presente" : "presentes"}.`
              : activeSection
              ? `${inSection.length} item(ns)${totalDesejado > 0 ? ` · ${fmtBRL(totalDesejado)} em itens desejados` : ""}.`
              : `${purchaseRows.length} compra(s) registrada(s), somando ${fmtBRL(purchaseRows.reduce((sum, purchase) => sum + purchase.amount, 0))}.`}
          </p>
        </div>
        {activeSection && !giftsOnly && (
          <div className="cr-row" style={{ flexWrap: "wrap" }}>
            <div className="cr-row cr-add-row">
              <CardFieldsButton onClick={() => setCustomizingCards(true)} />
              <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo item</button>
            </div>
          </div>
        )}
      </div>

      {editingSections ? (
        <WishlistSectionsEditor sections={sections}
          itemCount={(id) => withKind.filter((item) => item._section === id).length}
          onDone={(edited) => {
            // seções padrão excluídas ficam ocultas; seções criadas por você saem da lista. Os itens vão para Minha Wishlist.
            const all = wishlistSectionsAll(settings);
            const removedDefaults = all.filter((section) => !edited.some((e) => e.id === section.id) && (!section.custom || section.hidden))
              .filter((section) => DEFAULT_WISHLIST_SECTIONS.some((def) => def.id === section.id))
              .map((section) => ({ ...section, hidden: true }));
            setSettings({ ...settings, wishlistSections: [...edited.map((section) => ({ ...section, hidden: false })), ...removedDefaults] });
            if (!edited.some((section) => section.id === tab) && tab !== "finance") setTab("wishlist");
            setEditingSections(false);
          }} />
      ) : (
        <div className="cr-tabbar cr-section-tabs" style={{ marginTop: 14 }}>
          {sections.map((section) => (
            <button key={section.id} type="button" className={`cr-tabbtn ${tab === section.id ? "active" : ""}`} onClick={() => setTab(section.id)} aria-pressed={tab === section.id}>{section.name}</button>
          ))}
          <button className={`cr-tabbtn ${tab === "finance" ? "active" : ""}`} onClick={() => setTab("finance")}>Financeiro</button>
          <button type="button" className="cr-tabbtn" title="Criar nova seção" aria-label="Nova seção" onClick={() => setNamingSection({ name: "" })}><Plus size={13} /></button>
          <button type="button" className="cr-btn ghost cr-sections-edit" title="Editar seções" aria-label="Editar seções" onClick={() => setEditingSections(true)}><Pencil size={14} /></button>
        </div>
      )}

      {activeSection && !giftsOnly && restockDue.length > 0 && (
        <div className="cr-card" role="status" style={{ marginTop: 14, borderColor: "#E3B5AB", color: "#7A1712" }}>
          <strong>Seu produto deve estar acabando! Está na hora de recomprar. Como estão os seus gastos?</strong>
          <p className="cr-sub" style={{ marginBottom: 0 }}>{restockDue.map((item) => item.name).join(" · ")}</p>
        </div>
      )}

      {tab === "finance" ? (
        <section aria-label="Despesas da Wishlist" style={{ marginTop: 14 }}>
          <div className="cr-grid cr-grid-2" style={{ marginBottom: 14 }}>
            <div className="cr-card"><p className="cr-label">Total no filtro</p><p className="cr-serif" style={{ fontSize: 24, margin: 0 }}>{fmtBRL(filteredPurchaseTotal)}</p></div>
            <div className="cr-card"><p className="cr-label">Compras registradas</p><p className="cr-serif" style={{ fontSize: 24, margin: 0 }}>{filteredPurchaseRows.length}</p></div>
          </div>
          <div className="cr-card" style={{ marginBottom: 14 }}>
            <div className="cr-row" style={{ flexWrap: "wrap" }}>
              <input className="cr-input" aria-label="Buscar compras" value={financeFilters.query}
                onChange={(event) => setFinanceFilters({ ...financeFilters, query: event.target.value })}
                placeholder="Buscar produto ou observação" style={{ flex: "1 1 200px" }} />
              <select className="cr-select" aria-label="Filtrar compras por seção" value={financeFilters.section}
                onChange={(event) => setFinanceFilters({ ...financeFilters, section: event.target.value })}>
                <option value="todas">Todas as seções</option>
                {sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
              </select>
              <select className="cr-select" aria-label="Filtrar compras por categoria" value={financeFilters.category}
                onChange={(event) => setFinanceFilters({ ...financeFilters, category: event.target.value })}>
                <option value="todas">Todas as categorias</option>
                {purchaseCategories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <select className="cr-select" aria-label="Filtrar compras por classe" value={financeFilters.purchaseClass}
                onChange={(event) => setFinanceFilters({ ...financeFilters, purchaseClass: event.target.value })}>
                <option value="todas">Todas as classes</option>
                {PURCHASE_CLASS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <select className="cr-select" aria-label="Filtrar compras por mês" value={financeFilters.month}
                onChange={(event) => setFinanceFilters({ ...financeFilters, month: event.target.value })}>
                <option value="">Todos os meses</option>
                {["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]
                  .map((month, index) => <option key={index} value={String(index + 1).padStart(2, "0")}>{month}</option>)}
              </select>
              <select className="cr-select" aria-label="Filtrar compras por ano" value={financeFilters.year}
                onChange={(event) => setFinanceFilters({ ...financeFilters, year: event.target.value })}>
                <option value="">Todos os anos</option>
                {purchaseYears.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
          </div>
          {totalByProduct.length > 0 && (
            <div className="cr-card" style={{ marginBottom: 14 }}>
              <h2 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 16 }}>Total por produto</h2>
              {totalByProduct.map((product) => (
                <div className="cr-list-row" key={product.name}>
                  <span className="cr-list-title" style={{ flex: 1 }}>{product.name} · {product.count} compra(s)</span>
                  <strong>{fmtBRL(product.total)}</strong>
                </div>
              ))}
            </div>
          )}
          {filteredPurchaseRows.length === 0
            ? <p className="cr-empty">Nenhuma compra com esses filtros.</p>
            : <div className="cr-card">
              <h2 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 16 }}>Gastos registrados</h2>
              {filteredPurchaseRows.map((purchase) => (
                <div className="cr-list-row" key={purchase.id}>
                  <span className="cr-chip">{fmtDateShort(purchase.date)}</span>
                  <span className="cr-list-title" style={{ flex: 1 }}>{purchase.itemName}{purchase.description ? ` · ${purchase.description}` : ""}</span>
                  <span className="cr-chip">{sectionName(purchase.section)}</span>
                  <span className="cr-chip">{purchase.category || "Sem categoria"}</span>
                  <span className="cr-chip">{purchaseClassLabel(purchase.purchaseClass)}</span>
                  <strong>{fmtBRL(purchase.amount)}</strong>
                  <button type="button" className="cr-btn ghost" aria-label={`Editar gasto de ${purchase.itemName}`}
                    title="Editar gasto" onClick={() => editPurchaseRow(purchase)}><Pencil size={13} /></button>
                </div>
              ))}
            </div>}
        </section>
      ) : (
      <>
      {isGiftSection && (
        <GiftsCard gifts={sectionGifts.map(itemToGift)}
          onChange={(gifts) => setShopping([...shopping.filter((it) => !(isGiftItem(it) && it.section === activeSection.id)), ...gifts.map((g) => giftToItem(g, activeSection.id))])} />
      )}
      {!giftsOnly && (<>
      <div className="cr-row" style={{ margin: "14px 0", flexWrap: "wrap" }}>
        <select className="cr-select" aria-label={`Filtrar ${activeSection?.name || ""} por tipo`} style={{ maxWidth: 190 }} value={filterKind} onChange={(e) => setSF({ kind: e.target.value })}>
          <option value="todos">Todos os tipos</option>
          <option value="desejos">Desejos</option>
          <option value="produtos">Produtos</option>
          <option value="rotinas">Rotinas</option>
          <option value="recomprar">Recomprar</option>
        </select>
        <select className="cr-select" aria-label={`Filtrar ${activeSection?.name || ""} por status`} style={{ maxWidth: 190 }} value={filter} onChange={(e) => setSF({ status: e.target.value })}>
          <option value="todos">Todos os status</option>
          {sectionStatuses.map((status) => <option key={status.id} value={status.id}>{status.name}</option>)}
        </select>
        <select className="cr-select" aria-label={`Filtrar ${activeSection?.name || ""} por categoria`} style={{ maxWidth: 200 }} value={filterCategory} onChange={(e) => setSF({ category: e.target.value })}>
          <option value="todas">Todas as categorias</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="cr-btn" title="Gerenciar opções (criar, renomear, excluir, reordenar)" onClick={() => ctx.openManager("wishCategory")}><SettingsIcon size={13} /> Gerenciar categorias</button>
        <button className="cr-btn" title="Adicionar, renomear, excluir e reordenar status" onClick={() => ctx.openManager("wishStatus")}><SettingsIcon size={13} /> Gerenciar status</button>
        <button className="cr-btn ghost" onClick={() => setSF({ viewAll: !viewAll })}>{viewAll ? "Ver por categoria" : "Visualizar todos"}</button>
      </div>

      {inSection.length === 0 && <p className="cr-empty">Nenhum item em {activeSection?.name} ainda. Use “Novo item” para adicionar.</p>}
      {inSection.length > 0 && filtered.length === 0 && <p className="cr-empty">Nenhum item encontrado com esses filtros.</p>}

      {viewAll || filterCategory !== "todas" ? (
        <div className="cr-grid cr-grid-3">{filtered.map(renderCard)}</div>
      ) : (
        byCategory().map(([cat, items]) => (
          <div key={cat} style={{ marginBottom: 22 }}>
            <SectionTitle title={cat} count={`${items.length} ${items.length === 1 ? "item" : "itens"}`} />
            <div className="cr-grid cr-grid-3">{items.map(renderCard)}</div>
          </div>
        ))
      )}
      </>)}
      </>
      )}

      {editing && <ShoppingModal item={editing === "new" ? null : editing} sections={sections}
        defaultSection={activeSection?.id || "wishlist"}
        defaultKind={filterKind === "produtos" ? "produto" : filterKind === "rotinas" || filterKind === "recomprar" ? "rotina" : "desejo"}
        onSave={save} onClose={() => setEditing(null)} />}
      {customizingCards && activeSection && <WishlistCardFieldsModal settings={settings || {}} setSettings={setSettings}
        sectionId={activeSection.id} sectionName={activeSection.name} onClose={() => setCustomizingCards(false)} />}
      {namingSection && (
        <SectionNameModal section={namingSection} itemCount={namingSection.id ? withKind.filter((item) => item._section === namingSection.id).length : 0}
          onSave={saveSectionName} onDelete={namingSection.custom ? () => deleteSection(namingSection.id) : null}
          onClose={() => setNamingSection(null)} />
      )}
      {purchasing && <SourceExpenseModal item={purchasing} title={`Confirmar compra: ${purchasing.name}`} amount={purchasing.price}
        allowNoAmount categoryOptions={purchaseCategories}
        onSave={(entry) => registerPurchase(purchasing, entry)} onClose={() => setPurchasing(null)} />}
      {editingPurchase && <SourceExpenseModal item={editingPurchase.item} purchase={editingPurchase.purchase}
        categoryOptions={purchaseCategories}
        title={`Editar gasto: ${editingPurchase.item.name}`}
        onSave={(entry) => updatePurchase(editingPurchase.item, entry, editingPurchase.index)} onClose={() => setEditingPurchase(null)} />}
    </div>
  );
}

// Modo de edição das seções da Wishlist: renomear, reordenar e excluir todas de uma vez; "Concluir" salva.
function WishlistSectionsEditor({ sections, itemCount, onDone }) {
  const [draft, setDraft] = useState(sections.map((section) => ({ ...section })));
  const [confirmDelete, setConfirmDelete] = useState(null);
  const move = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= draft.length) return;
    const next = [...draft];
    [next[index], next[target]] = [next[target], next[index]];
    setDraft(next);
  };
  const valid = draft.every((section) => section.name.trim());
  return (
    <div className="cr-sections-editor">
      <p className="cr-sub" style={{ margin: "0 0 8px" }}>Renomeie, mude a ordem ou exclua seções. As mudanças valem ao tocar em Concluir.</p>
      {draft.map((section, index) => (
        <div key={section.id} className="cr-sections-editor-row">
          <input className="cr-input" value={section.name} maxLength={40} aria-label={`Nome da seção ${index + 1}`}
            onChange={(e) => setDraft(draft.map((x) => (x.id === section.id ? { ...x, name: e.target.value } : x)))} />
          <button type="button" className="cr-btn ghost" aria-label="Mover para cima" title="Mover para cima" disabled={index === 0} onClick={() => move(index, -1)}><ChevronUp size={15} /></button>
          <button type="button" className="cr-btn ghost" aria-label="Mover para baixo" title="Mover para baixo" disabled={index === draft.length - 1} onClick={() => move(index, 1)}><ChevronDown size={15} /></button>
          <button type="button" className="cr-btn ghost danger" aria-label={`Excluir ${section.name}`}
            title={section.id === "wishlist" ? "Minha Wishlist recebe os itens das seções excluídas e não pode ser excluída" : "Excluir seção"}
            disabled={section.id === "wishlist"} onClick={() => setConfirmDelete(section)}><Trash2 size={14} /></button>
        </div>
      ))}
      <div className="cr-row" style={{ justifyContent: "flex-end", marginTop: 8 }}>
        <button type="button" className="cr-btn primary" disabled={!valid} onClick={() => onDone(draft.map((section) => ({ ...section, name: section.name.trim() })))}>Concluir</button>
      </div>
      {confirmDelete && (
        <ConfirmModal title="Excluir seção" confirmLabel="Excluir"
          message={itemCount(confirmDelete.id) > 0
            ? `A seção "${confirmDelete.name}" tem ${itemCount(confirmDelete.id)} item(ns). Ao excluir, eles vão para Minha Wishlist (nada é apagado). Excluir mesmo assim?`
            : `Excluir a seção "${confirmDelete.name}"? Ela está vazia.`}
          onConfirm={() => { setDraft(draft.filter((x) => x.id !== confirmDelete.id)); setConfirmDelete(null); }}
          onCancel={() => setConfirmDelete(null)} />
      )}
    </div>
  );
}

function SectionNameModal({ section, itemCount, onSave, onDelete, onClose }) {
  const [name, setName] = useState(section.name || "");
  const isNew = !section.id;
  return (
    <Modal size="small" title={isNew ? "Nova seção" : "Renomear seção"} onClose={onClose}>
      <div className="cr-field">
        <label className="cr-label" htmlFor="wishlist-section-name">Nome da seção</label>
        <input id="wishlist-section-name" className="cr-input" autoFocus value={name} maxLength={40}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") onSave({ id: section.id, name }); }} />
      </div>
      {!isNew && <p className="cr-sub" style={{ marginTop: 0 }}>Só o nome muda: os {itemCount} item(ns) desta seção continuam nela.</p>}
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        {onDelete
          ? <button type="button" className="cr-btn ghost danger" disabled={itemCount > 0}
            title={itemCount > 0 ? "Mova ou exclua os itens antes de excluir a seção" : "Excluir seção"} onClick={onDelete}><Trash2 size={13} /> Excluir seção</button>
          : <span />}
        <div className="cr-row">
          <button type="button" className="cr-btn" onClick={onClose}>Cancelar</button>
          <button type="button" className="cr-btn primary" disabled={!name.trim()} onClick={() => onSave({ id: section.id, name })}>{isNew ? "Criar" : "Salvar nome"}</button>
        </div>
      </div>
    </Modal>
  );
}

const WISHLIST_CARD_FIELDS = [
  { key: "image", label: "Imagem", def: true },
  { key: "category", label: "Categoria", def: true },
  { key: "topic", label: "Tópico", def: true },
  { key: "priority", label: "Prioridade", def: true },
  { key: "price", label: "Preço", def: true },
  { key: "nextPurchase", label: "Próxima compra prevista", def: true },
  { key: "history", label: "Histórico de compras", def: true },
  { key: "store", label: "Loja", def: true },
  { key: "link", label: "Link da loja", def: true },
  { key: "notes", label: "Texto complementar", def: true },
  { key: "actions", label: "Botão de confirmar compra/recompra", def: true },
];

// Personalização por seção (settings.wishlistCardFieldsBySection[sectionId]).
// Enquanto a seção não tiver configuração própria, vale a configuração antiga (compartilhada).
function wishlistCardFieldOn(settings, key, sectionId) {
  const own = sectionId ? (settings.wishlistCardFieldsBySection || {})[sectionId]?.[key] : undefined;
  if (own !== undefined) return own;
  const legacy = (settings.wishlistCardFields || {})[key];
  if (legacy !== undefined) return legacy;
  return WISHLIST_CARD_FIELDS.find((field) => field.key === key)?.def ?? true;
}

function WishlistCardFieldsModal({ settings, setSettings, sectionId, sectionName, onClose }) {
  const setSectionFields = (fields) => setSettings({
    ...settings,
    wishlistCardFieldsBySection: { ...(settings.wishlistCardFieldsBySection || {}), [sectionId]: fields },
  });
  const current = () => Object.fromEntries(WISHLIST_CARD_FIELDS.map((field) => [field.key, wishlistCardFieldOn(settings, field.key, sectionId)]));
  const toggle = (key) => setSectionFields({ ...current(), [key]: !wishlistCardFieldOn(settings, key, sectionId) });
  const restore = () => setSectionFields(Object.fromEntries(WISHLIST_CARD_FIELDS.map((field) => [field.key, field.def])));
  const showAll = () => setSectionFields(Object.fromEntries(WISHLIST_CARD_FIELDS.map((field) => [field.key, true])));
  return (
    <Modal size="small" title={`Personalizar cards · ${sectionName}`} onClose={onClose}>
      <p className="cr-sub" style={{ marginTop: 0 }}>Escolha o que aparece nos cards de <strong>{sectionName}</strong>. As outras seções não mudam.</p>
      {WISHLIST_CARD_FIELDS.map((field) => (
        <label key={field.key} className="cr-row" style={{ cursor: "pointer", marginBottom: 6, flexWrap: "nowrap" }}>
          <input type="checkbox" checked={wishlistCardFieldOn(settings, field.key, sectionId)} onChange={() => toggle(field.key)} />
          <span style={{ fontSize: 14 }}>{field.label}</span>
        </label>
      ))}
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 14 }}>
        <div className="cr-row">
          <button className="cr-btn" onClick={showAll}>Mostrar tudo</button>
          <button className="cr-btn" onClick={restore}>Restaurar padrão</button>
        </div>
        <button className="cr-btn primary" onClick={onClose}>Concluir</button>
      </div>
    </Modal>
  );
}

function ShoppingCard({ s, settings, sectionId, onEdit, onRemove, onPurchase, onCustomize, forcePurchase }) {
  const isRoutine = s._kind === "rotina" || s._kind === "produto";
  const st = s._status || s.status;
  const show = (key) => wishlistCardFieldOn(settings || {}, key, sectionId);
  return (
    <div className={`cr-card ${personalizedCardClass(s)}`} style={personalizedCardStyle(s)}>
      {show("image") && (s.image
        ? <CardImage item={s} src={s.image} alt={s.name} style={{ marginBottom: 8, borderRadius: 10 }} />
        : <CardImagePlaceholder onClick={onEdit} />)}
      <div className="cr-row cr-card-heading">
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>{s.name}</h3>
        <div className="cr-card-heading-actions">
          <button className="cr-btn ghost" aria-label={`Editar ${s.name}`} title="Editar" onClick={onEdit}><Pencil size={13} /></button>
          <button className="cr-btn ghost danger" aria-label={`Excluir ${s.name}`} title="Excluir" onClick={onRemove}><Trash2 size={13} /></button>
        </div>
      </div>
      <div className="cr-row" style={{ margin: "6px 0", flexWrap: "wrap" }}>
        {show("category") && s.category && <span className="cr-chip">{s.category}</span>}
        {show("priority") && <PriorityChip id={s.priority} />}
        {show("topic") && <CardTopicChip item={s} />}
      </div>
      {show("notes") && <CardExtraText item={s} />}
      {show("price") && s.price > 0 && <p style={{ fontSize: 15, fontWeight: 600, margin: "4px 0" }}>{fmtBRL(s.price)}</p>}
      {show("nextPurchase") && s.nextPurchaseDate && <p className="cr-sub" style={{ margin: "4px 0" }}>Próxima compra prevista: {fmtDateShort(s.nextPurchaseDate)}</p>}
      {show("history") && (s.purchaseHistory || []).length > 0 && (
        <p className="cr-sub" style={{ margin: "4px 0" }}>
          Compras reais: {s.purchaseHistory.length} · última em {fmtDateShort(s.purchaseHistory[0].date)}
        </p>
      )}
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 6 }}>
        {show("store") && <span className="cr-sub" style={{ margin: 0 }}>{s.store}</span>}
        {show("link") && s.link && <button className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={() => openExternalLink(s.link)}>abrir loja</button>}
      </div>
      {show("actions") && onPurchase && (forcePurchase || !isClosedItem(isRoutine ? "productStatus" : "wishStatus", st)) && (
        <button className="cr-btn primary" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={onPurchase}>
          {forcePurchase ? "Registrar recompra" : "Confirmar compra"}
        </button>
      )}
    </div>
  );
}

function SourceExpenseModal({ item, title, amount, onSave, onClose, allowNoAmount = false, purchase, categoryOptions }) {
  const [form, setForm] = useState({
    date: purchase?.date || todayStr(),
    amount: purchase?.amount ?? (Number(amount) || ""),
    description: purchase?.description || "",
    category: purchase?.category || item.category || "",
  });
  const [saving, setSaving] = useState(false);
  const save = () => {
    const hasAmount = String(form.amount).trim() !== "";
    if (!form.date || form.date > todayStr() || (!allowNoAmount && !(Number(form.amount) > 0))
      || (allowNoAmount && hasAmount && !(Number(form.amount) > 0)) || saving) return;
    setSaving(true);
    onSave({
      id: purchase?.id || uid(), date: form.date, amount: hasAmount ? Number(form.amount) : null,
      description: form.description.trim(), category: categoryOptions ? form.category : item.category || "",
      priority: item.priority || "media",
    });
  };
  return (
    <Modal size="small" title={title} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Data da despesa</label>
        <input type="date" max={todayStr()} className="cr-input" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Valor realmente pago (R$){allowNoAmount ? " · opcional" : ""}</label>
        <MoneyInput className="cr-input" value={form.amount}
          onChange={(event) => setForm({ ...form, amount: event.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Observação (opcional)</label>
        <input className="cr-input" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
      {categoryOptions && <div className="cr-field"><label className="cr-label">Categoria</label>
        <WishlistCategorySelect value={form.category} extra={[form.category]} onChange={(category) => setForm({ ...form, category })} /></div>}
      <button className="cr-btn primary" disabled={saving || !form.date || form.date > todayStr() || (!allowNoAmount && !(Number(form.amount) > 0)) || (allowNoAmount && String(form.amount).trim() !== "" && !(Number(form.amount) > 0))}
        style={{ width: "100%", justifyContent: "center" }} onClick={save}>{purchase ? "Salvar alterações" : "Registrar despesa real"}</button>
    </Modal>
  );
}

function ShoppingModal({ item, defaultKind, defaultSection = "wishlist", sections = DEFAULT_WISHLIST_SECTIONS, onSave, onClose }) {
  const [form, setForm] = useState(item
    ? { ...item, section: shoppingSectionOf(item, sections), kind: inferShoppingKind(item), purchaseClass: item.purchaseClass || (item.purchaseFrequency === "pontual" ? "unico" : "periodico"), status: inferShoppingKind(item) === "rotina" || inferShoppingKind(item) === "produto" ? productStatus(item) : item.status }
    : { name: "", section: defaultSection, category: "", store: "", price: "", priority: "media", link: "", image: "", kind: defaultKind || "desejo", purchaseClass: "periodico", status: (defaultKind === "rotina" || defaultKind === "produto" ? "ainda tem" : "desejado"), desiredDate: "", purchaseFrequency: "pontual", productDurationDays: "", nextPurchaseDate: "", notes: "" });
  const autoStatus = useAutoSave(form, onSave, (form) => ({
    ...form,
    essential: form.section === "essenciais",
    price: Number(form.price) || 0,
    productDurationDays: Number(form.productDurationDays) || 0,
  }));
  const isRoutine = form.kind === "rotina" || form.kind === "produto";
  const changeKind = (k) => setForm({ ...form, kind: k, status: k === "rotina" || k === "produto" ? "ainda tem" : "desejado" });
  return (
    <Modal title={item ? "Editar item" : "Novo item"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Seção</label>
        <select className="cr-select" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
          {sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
        </select></div>
      <div className="cr-field"><label className="cr-label">Tipo</label>
        <select className="cr-select" value={form.kind} onChange={(e) => changeKind(e.target.value)}>
          <option value="desejo">Desejo (quero comprar)</option>
          <option value="produto">Produto</option>
          <option value="rotina">Produto de rotina (uso ou quero usar)</option>
        </select></div>
      <div className="cr-field"><label className="cr-label">Produto</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Classe do item</label>
        <select className="cr-select" value={form.purchaseClass || "periodico"}
          onChange={(event) => setForm({ ...form, purchaseClass: event.target.value })}>
          {PURCHASE_CLASS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Categoria</label>
          <WishlistCategorySelect value={form.category} extra={[form.category]} onChange={(category) => setForm({ ...form, category })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Loja</label>
          <input className="cr-input" value={form.store} onChange={(e) => setForm({ ...form, store: e.target.value })} placeholder="ex: Amazon, Shopee…" /></div>
      </div>
      <ImagePickerField label="Imagem do produto (opcional)" value={form.image || ""} onChange={(image) => setForm({ ...form, image })} />
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Preço (R$)</label>
          <MoneyInput className="cr-input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
        {!isRoutine && (
          <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Prioridade</label>
            <ManagedSelect listKey="priority" value={form.priority} onChange={(v) => setForm({ ...form, priority: v })} /></div>
        )}
      </div>
      <div className="cr-field"><label className="cr-label">Link do produto</label>
        <input className="cr-input" value={form.link || ""} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Status</label>
        <ManagedSelect listKey={isRoutine ? "productStatus" : "wishStatus"} value={form.status} onChange={(v) => setForm({ ...form, status: v })} /></div>
      <div className="cr-field"><label className="cr-label">{isRoutine ? "Frequência de reposição" : "Frequência de compra"}</label>
        <select className="cr-select" value={form.purchaseFrequency || "pontual"}
          onChange={(event) => setForm({ ...form, purchaseFrequency: event.target.value })}>
          <option value="mensal">Mensal</option><option value="trimestral">Trimestral</option>
          <option value="semestral">Semestral</option><option value="anual">Anual</option><option value="pontual">Pontual</option>
        </select></div>
      <div className="cr-field"><label className="cr-label">Duração estimada do produto (dias, opcional)</label>
        <input type="number" min="1" className="cr-input" value={form.productDurationDays || ""}
          onChange={(event) => setForm({ ...form, productDurationDays: Number(event.target.value) || "" })} /></div>
      <div className="cr-field"><label className="cr-label">Data da compra / reposição prevista</label>
        <input type="date" className="cr-input" value={form.nextPurchaseDate || form.desiredDate || ""}
          onChange={(event) => setForm({ ...form, nextPurchaseDate: event.target.value, desiredDate: event.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Observações (marca, tom, como uso…)</label>
        <textarea className="cr-textarea" value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* HOBBIES                                                                 */
/* ---------------------------------------------------------------------- */

function HobbiesView({ hobbies, setHobbies, originTarget, clearOriginTarget }) {
  const ctx = useContext(ListsContext);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [recording, setRecording] = useState(null);
  const [filterCategory, setFilterCategory] = useState("todas");
  const [viewAll, setViewAll] = useState(false);
  useEffect(() => {
    if (originTarget?.type !== "hobbies") return;
    const item = hobbies.find((entry) => entry.id === originTarget.sourceId);
    if (item) setViewing(item);
    clearOriginTarget();
  }, [originTarget, hobbies, clearOriginTarget]);

  const save = (data) => { setHobbies(upsertById(hobbies, data)); };
  const remove = (id) => setHobbies(hobbies.flatMap((item) => {
    if (item.id !== id) return [item];
    if ((item.expenseHistory || []).length > 0) return [{ ...item, archived: true }];
    return [];
  }));
  const registerExpense = (hobby, entry) => {
    const expenseHistory = Array.isArray(hobby.expenseHistory) ? hobby.expenseHistory : [];
    if (expenseHistory.some((saved) => saved.id === entry.id)) return;
    const updated = {
      ...hobby,
      lastExpenseDate: entry.date,
      nextExpenseDate: nextFinanceDate(entry.date, hobby.expenseFrequency),
      expenseHistory: [entry, ...expenseHistory],
    };
    setHobbies(upsertById(hobbies, updated));
    setViewing(updated);
    setRecording(null);
  };

  const visibleHobbies = hobbies.filter((hobby) => !hobby.archived);
  const catList = getList("hobbyCategory");
  const extraCats = Array.from(new Set(visibleHobbies.map((h) => h.category).filter((c) => c && !catList.some((x) => x.id === c))));
  const order = [...catList.map((c) => c.id), ...extraCats];
  const filtered = filterCategory === "todas" ? visibleHobbies : visibleHobbies.filter((h) => h.category === filterCategory);

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Hobbies</h1><p className="cr-sub">Suas atividades por prazer: o que você pratica e o que quer experimentar.</p></div>
        <div className="cr-row cr-add-row">
          <CardFieldsTabButton tab="hobbies" />
          <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo hobby</button>
        </div>
      </div>

      <div className="cr-row" style={{ margin: "14px 0", flexWrap: "wrap" }}>
        <select className="cr-select" style={{ maxWidth: 220 }} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="todas">Todas as categorias</option>
          {order.map((c) => <option key={c} value={c}>{listName("hobbyCategory", c)}</option>)}
        </select>
        <button className="cr-btn" title="Gerenciar opções (criar, renomear, excluir, reordenar)" onClick={() => ctx.openManager("hobbyCategory")}><SettingsIcon size={13} /> Gerenciar categorias</button>
        <button className="cr-btn ghost" onClick={() => setViewAll(!viewAll)}>{viewAll ? "Ver por categoria" : "Visualizar todos"}</button>
      </div>

      {filtered.length === 0 && <p className="cr-empty">Nenhum hobby encontrado.</p>}

      {viewAll || filterCategory !== "todas" ? (
        <div className="cr-grid cr-grid-3">
          {filtered.map((h) => <HobbyCard key={h.id} h={h} onView={() => setViewing(h)} onEdit={() => setEditing(h)} onRemove={() => remove(h.id)} onCustomize={(patch) => save({ ...h, ...patch })} />)}
        </div>
      ) : (
        [...order, ""].map((cat) => {
          const items = filtered.filter((h) => (h.category || "") === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat || "sem"} style={{ marginBottom: 36 }}>
              <SectionTitle title={cat ? listName("hobbyCategory", cat) : "Sem categoria"} count={`${items.length} ${items.length === 1 ? "hobby" : "hobbies"}`} />
              <div className="cr-grid cr-grid-3">
                {items.map((h) => <HobbyCard key={h.id} h={h} onView={() => setViewing(h)} onEdit={() => setEditing(h)} onRemove={() => remove(h.id)} onCustomize={(patch) => save({ ...h, ...patch })} />)}
              </div>
            </div>
          );
        })
      )}

      {editing && <HobbyModal item={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
      {viewing && (
        <Modal title={viewing.name} onClose={() => setViewing(null)}>
          {viewing.image && <CardImage item={viewing} src={viewing.image} style={{ borderRadius: 12, marginBottom: 12 }} />}
          {viewing.description && <p style={{ whiteSpace: "pre-wrap" }}>{viewing.description}</p>}
          {viewing.goal && <p><strong>Objetivo:</strong> {viewing.goal}</p>}
          <div className="cr-row" style={{ flexWrap: "wrap" }}>
            <span className="cr-chip">{listName("hobbyStatus", viewing.status || "quero experimentar")}</span>
            <CardTopicChip item={viewing} />
            {viewing.frequency && <span className="cr-chip">{viewing.frequency}</span>}
            {viewing.level && <span className="cr-chip">Nível: {viewing.level}</span>}
            {viewing.timeSpent > 0 && <span className="cr-chip">{viewing.timeSpent}h dedicadas</span>}
          </div>
          {viewing.materials && <p><strong>Materiais:</strong> {viewing.materials}</p>}
          {viewing.notes && <p style={{ whiteSpace: "pre-wrap" }}><strong>Observações:</strong> {viewing.notes}</p>}
          <h3 className="cr-serif">Despesas</h3>
          {(viewing.expenses || []).length === 0 && <p className="cr-empty">Nenhuma despesa planejada cadastrada.</p>}
          {(viewing.expenses || []).map((expense) => (
            <div className="cr-list-row" key={expense.id}>
              <div style={{ flex: 1 }}>
                <strong>{expense.description || viewing.name}</strong>
                <div className="cr-sub" style={{ margin: 0 }}>{fmtDateShort(expense.date)} · {expense.frequency === "pontual" ? "Esporádica" : expense.frequency}</div>
              </div>
              <strong>{fmtBRL(expense.amount)}</strong>
              <button className="cr-btn ghost" onClick={() => setRecording({ hobby: viewing, expense })}>Registrar gasto real</button>
            </div>
          ))}
          {(viewing.expenseHistory || []).length > 0 && (
            <>
              <h3 className="cr-serif" style={{ marginTop: 16 }}>Gastos registrados</h3>
              {viewing.expenseHistory.map((expense) => (
                <div className="cr-list-row" key={expense.id}>
                  <span className="cr-list-title" style={{ flex: 1 }}>{expense.description || "Despesa"} · {fmtDateShort(expense.date)}</span>
                  {expense.amount > 0 && <strong>{fmtBRL(expense.amount)}</strong>}
                </div>
              ))}
            </>
          )}
          <div className="cr-row" style={{ marginTop: 16 }}>
            <button className="cr-btn" onClick={() => setRecording({ hobby: viewing, expense: null })}>Registrar outro gasto real</button>
            <button className="cr-btn" onClick={() => { setEditing(viewing); setViewing(null); }}><Pencil size={13} /> Editar hobby</button>
          </div>
        </Modal>
      )}
      {recording && <SourceExpenseModal item={recording.hobby} title={`Registrar despesa: ${recording.expense?.description || recording.hobby.name}`} amount={recording.expense?.amount ?? recording.hobby.cost}
        onSave={(entry) => registerExpense(recording.hobby, { ...entry, expenseId: recording.expense?.id })} onClose={() => setRecording(null)} />}
    </div>
  );
}

function HobbyCard({ h, onView, onEdit, onRemove, onCustomize }) {
  return (
    <div className={`cr-card ${personalizedCardClass(h)}`} style={personalizedCardStyle(h)}>
      {cardFieldShown("hobbies", "image") && (h.image ? <CardImage item={h} src={h.image} style={{ borderRadius: 10, marginBottom: 8 }} />
        : <CardImagePlaceholder onClick={onEdit} />)}
      <div className="cr-row cr-card-heading">
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 15 }}>{h.name}</h3>
        <div className="cr-card-heading-actions">
          <button className="cr-btn ghost" aria-label={`Editar ${h.name}`} title="Editar" onClick={onEdit}><Pencil size={13} /></button>
          <button className="cr-btn ghost danger" aria-label={`Excluir ${h.name}`} title="Excluir" onClick={onRemove}><Trash2 size={13} /></button>
        </div>
      </div>
      <div className="cr-row" style={{ margin: "6px 0", flexWrap: "wrap" }}>
        {cardFieldShown("hobbies", "status") && <span className="cr-chip">{listName("hobbyStatus", h.status || "quero experimentar")}</span>}
        {cardFieldShown("hobbies", "topic") && <CardTopicChip item={h} />}
        {cardFieldShown("hobbies", "frequency") && h.frequency && <span className="cr-chip">{h.frequency}</span>}
        {cardFieldShown("hobbies", "level") && h.level && <span className="cr-chip">nível: {h.level}</span>}
      </div>
      {cardFieldShown("hobbies", "note") && <CardExtraText item={h} />}
      {cardFieldShown("hobbies", "progress") && typeof h.progress === "number" && (
        <>
          <div className="cr-progress-track" style={{ marginTop: 6 }}><div className="cr-progress-fill" style={{ width: `${h.progress}%`, background: progressColor(h.progress) }} /></div>
          <p className="cr-sub" style={{ margin: "4px 0 0" }}>{h.progress}%</p>
        </>
      )}
      <div className="cr-row" style={{ justifyContent: "space-between", marginTop: 8 }}>
        <span className="cr-sub" style={{ margin: 0 }}>{cardFieldShown("hobbies", "time") && h.timeSpent ? `${h.timeSpent}h dedicadas` : ""}</span>
        {cardFieldShown("hobbies", "link") && h.link && <button className="cr-btn ghost" style={{ padding: "4px 8px" }} onClick={() => openExternalLink(h.link)}><Link2 size={12} /> Abrir link</button>}
      </div>
      {cardFieldShown("hobbies", "details") && <button className="cr-btn ghost" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={onView}>Ver detalhes</button>}
    </div>
  );
}

function HobbyModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || {
    name: "", category: "", image: "", description: "", goal: "", frequency: "", level: "",
    status: "quero experimentar", progress: 0, timeSpent: "", materials: "", cost: "", link: "", notes: "",
    priority: "media", expenses: [], expenseHistory: [],
  });
  const [expenseDraft, setExpenseDraft] = useState({ description: "", amount: "", date: todayStr(), frequency: "pontual" });
  const autoStatus = useAutoSave(form, onSave, (form) => ({
    ...form,
    timeSpent: Number(form.timeSpent) || 0,
    expenses: (Array.isArray(form.expenses) ? form.expenses : []).map((expense) => ({ ...expense, amount: Number(expense.amount) || 0 })),
    expenseHistory: Array.isArray(form.expenseHistory) ? form.expenseHistory : [],
  }));
  const expenses = Array.isArray(form.expenses) ? form.expenses : [];
  const addExpense = () => {
    if (!expenseDraft.description.trim() || !(Number(expenseDraft.amount) > 0) || !expenseDraft.date) return;
    setForm({ ...form, expenses: [...expenses, { ...expenseDraft, id: uid(), description: expenseDraft.description.trim(), amount: Number(expenseDraft.amount) }] });
    setExpenseDraft({ description: "", amount: "", date: todayStr(), frequency: "pontual" });
  };
  return (
    <Modal title={item ? "Editar hobby" : "Novo hobby"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome</label>
        <input className="cr-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <ImagePickerField label="Imagem representativa" value={form.image} onChange={(v) => setForm({ ...form, image: v })} />
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Categoria</label>
          <ManagedSelect listKey="hobbyCategory" value={form.category} emptyLabel="Sem categoria" onChange={(v) => setForm({ ...form, category: v })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Status</label>
          <ManagedSelect listKey="hobbyStatus" value={form.status} onChange={(v) => setForm({ ...form, status: v })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Descrição</label>
        <textarea className="cr-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Objetivo</label>
        <input className="cr-input" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Frequência</label>
          <ManagedSelect listKey="hobbyFrequency" value={form.frequency} emptyLabel="Não definida" onChange={(v) => setForm({ ...form, frequency: v })} /></div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Nível</label>
          <ManagedSelect listKey="hobbyLevel" value={form.level} emptyLabel="Não definido" onChange={(v) => setForm({ ...form, level: v })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Progresso: {form.progress}%</label>
        <input type="range" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} style={{ width: "100%" }} /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Tempo dedicado (h)</label>
          <input type="number" className="cr-input" value={form.timeSpent} onChange={(e) => setForm({ ...form, timeSpent: e.target.value })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Prioridade</label>
        <ManagedSelect listKey="priority" value={form.priority || "media"} onChange={(value) => setForm({ ...form, priority: value })} /></div>
      <div className="cr-card" style={{ margin: "8px 0 14px" }}>
        <h3 className="cr-serif" style={{ margin: "0 0 8px", fontSize: 16 }}>Despesas previstas</h3>
        {expenses.map((expense) => (
          <div className="cr-list-row" key={expense.id}>
            <div style={{ flex: 1 }}>
              <strong>{expense.description}</strong>
              <div className="cr-sub" style={{ margin: 0 }}>{fmtDateShort(expense.date)} · {expense.frequency === "pontual" ? "Esporádica" : expense.frequency}</div>
            </div>
            <strong>{fmtBRL(expense.amount)}</strong>
            <button type="button" className="cr-btn ghost danger" aria-label="Remover despesa" onClick={() => setForm({ ...form, expenses: expenses.filter((entry) => entry.id !== expense.id) })}><Trash2 size={13} /></button>
          </div>
        ))}
        <div className="cr-field" style={{ marginTop: 10 }}><label className="cr-label">Descrição</label>
          <input className="cr-input" value={expenseDraft.description} onChange={(event) => setExpenseDraft({ ...expenseDraft, description: event.target.value })} placeholder="Mensalidade, uniforme, inscrição…" /></div>
        <div className="cr-row">
          <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Valor (R$)</label>
            <MoneyInput className="cr-input" value={expenseDraft.amount} onChange={(event) => setExpenseDraft({ ...expenseDraft, amount: event.target.value })} /></div>
          <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Data</label>
            <input type="date" className="cr-input" value={expenseDraft.date} onChange={(event) => setExpenseDraft({ ...expenseDraft, date: event.target.value })} /></div>
          <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Frequência</label>
            <select className="cr-select" value={expenseDraft.frequency} onChange={(event) => setExpenseDraft({ ...expenseDraft, frequency: event.target.value })}>
              <option value="pontual">Esporádica</option><option value="mensal">Mensal</option>
              <option value="trimestral">Trimestral</option><option value="semestral">Semestral</option><option value="anual">Anual</option>
            </select></div>
        </div>
        <button type="button" className="cr-btn" disabled={!expenseDraft.description.trim() || !(Number(expenseDraft.amount) > 0) || !expenseDraft.date} onClick={addExpense}><Plus size={13} /> Adicionar despesa</button>
      </div>
      <div className="cr-field"><label className="cr-label">Materiais necessários</label>
        <input className="cr-input" value={form.materials} onChange={(e) => setForm({ ...form, materials: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Link (tutorial, comunidade, aula…)</label>
        <input className="cr-input" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Notas</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* SELF-CARE & BEM-ESTAR (separado de Procedimentos Estéticos)            */
/* ---------------------------------------------------------------------- */

function parseSelfcareStatus(item) {
  const t = ((item.content || "") + " " + (item.category || "")).toLowerCase();
  const m = t.match(/status:\s*([a-zçãáéíóú ]+)/);
  if (!m) return "";
  const v = m[1].trim();
  if (v.startsWith("cuid")) return "cuidando";
  if (v.startsWith("plan")) return "planejado";
  if (v.startsWith("conclu")) return "concluido";
  if (v.startsWith("paus")) return "pausado";
  return "";
}
function normalizeSelfcareStatus(list) {
  let changed = false;
  const out = list.map((i) => {
    if (i.status) return i;
    const st = parseSelfcareStatus(i);
    if (!st) return i;
    changed = true;
    return { ...i, status: st };
  });
  return changed ? out : list;
}
// Tira "status: cuidando" e o "Plano: ..." do texto; o plano vira o campo Plano de Ação (aparece só no detalhe)
function migrateSelfcareContent(list) {
  let changed = false;
  const out = list.map((it) => {
    let next = it;
    if (!it.planMigrated) {
      let c = it.content || "", status = it.status || "", steps = it.planSteps || [];
      const sm = c.match(/status:\s*([a-zçãáéíóú]+)/i);
      if (sm) {
        const v = sm[1].toLowerCase();
        const mapped = v.startsWith("cuid") ? "cuidando" : v.startsWith("plan") ? "planejado" : v.startsWith("conclu") ? "concluido" : v.startsWith("paus") ? "pausado" : "";
        if (!status && mapped) status = mapped;
        c = c.replace(/\s*·?\s*status:\s*[a-zçãáéíóú]+/ig, "");
      }
      const pm = c.match(/(?:^|·\s*)plano(?: de a[cç][aã]o)?:\s*([^·]+)/i);
      if (pm) {
        steps = [...steps, ...pm[1].split(",").map((x) => x.trim()).filter(Boolean).map((t) => ({ id: uid(), text: t, done: false }))];
        c = c.replace(pm[0], "");
      }
      c = c.replace(/^\s*·\s*|\s*·\s*$/g, "").replace(/\s*·\s*·\s*/g, " · ").trim();
      next = { ...it, content: c, status, planSteps: steps, actionPlan: it.actionPlan || "", planMigrated: true };
      changed = true;
    }
    return next;
  });
  return changed ? out : list;
}

function SelfCareView({ selfcare, setSelfcare }) {
  const ctx = useContext(ListsContext);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [fStatus, setFStatus] = useState("todos");
  const save = (data) => { setSelfcare(upsertById(selfcare, data)); };
  const remove = (id) => setSelfcare(selfcare.filter((x) => x.id !== id));

  const statusList = getList("selfcareStatus");
  const items = selfcare.map((x) => ({ ...x, _status: statusList.some((st) => st.id === x.status) ? x.status : "" }));
  const filtered = items.filter((x) => fStatus === "todos" || (fStatus === "nd" ? !x._status : x._status === fStatus));
  const countOf = (pred) => items.filter(pred).length;
  const options = statusList.map((st) => ({ value: st.id, label: st.name, count: countOf((x) => x._status === st.id) }));
  if (countOf((x) => !x._status) > 0) options.push({ value: "nd", label: "Sem status", count: countOf((x) => !x._status) });
  const sections = [...statusList.map((st) => ({ id: st.id, label: st.name })), { id: "", label: "Sem status" }];

  const card = (s) => (
    <div className={`cr-card ${personalizedCardClass(s)}`} key={s.id} style={{ display: "flex", flexDirection: "column", ...personalizedCardStyle(s) }}>
      {!cardFieldShown("selfcare", "image") ? null : s.image ? (
        <div style={{ marginBottom: 10 }}>
          <CardImage item={s} src={s.image} style={{ borderRadius: 10 }} />
          <div className="cr-row" style={{ gap: 4, marginTop: 4 }}>
            <button className="cr-btn ghost" style={{ padding: "2px 8px", fontSize: 11.5 }} onClick={() => setEditing(s)}>Trocar imagem</button>
            <button className="cr-btn ghost danger" style={{ padding: "2px 8px", fontSize: 11.5 }} onClick={() => save({ ...s, image: "" })}>Remover imagem</button>
          </div>
        </div>
      ) : (
        <CardImagePlaceholder onClick={() => setEditing(s)} />
      )}
      <div className="cr-row cr-card-heading">
        <h3 className="cr-serif" style={{ margin: 0, fontSize: 16 }}>{s.title}</h3>
        <div className="cr-card-heading-actions">
          <button className="cr-btn ghost" aria-label={`Editar ${s.title}`} title="Editar" onClick={() => setEditing(s)}><Pencil size={13} /></button>
          <button className="cr-btn ghost danger" aria-label={`Excluir ${s.title}`} title="Excluir" onClick={() => remove(s.id)}><Trash2 size={13} /></button>
        </div>
      </div>
      <div className="cr-row" style={{ marginTop: 6, flexWrap: "wrap" }}>
        {cardFieldShown("selfcare", "status") && s._status && <span className="cr-chip" style={{ background: "var(--clay)", color: "#fff" }}>{listName("selfcareStatus", s._status)}</span>}
        {cardFieldShown("selfcare", "category") && s.category && <span className="cr-chip">{s.category}</span>}
        {cardFieldShown("selfcare", "topic") && <CardTopicChip item={s} />}
      </div>
      {cardFieldShown("selfcare", "note") && <CardExtraText item={s} />}
      {(s.content || "").trim() ? (
        <div style={{ flex: 1, minHeight: 8 }} />
      ) : <div style={{ flex: 1, minHeight: 8 }} />}
      {cardFieldShown("selfcare", "details") && <button className="cr-btn ghost" style={{ alignSelf: "flex-start" }} onClick={() => setViewing(s)}>Ver detalhes</button>}
    </div>
  );

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div><h1 className="cr-h1 cr-serif">Self-Care & Bem-estar</h1><p className="cr-sub">Relaxamento e bem-estar, separado de procedimentos estéticos.</p></div>
        <div className="cr-row cr-add-row">
          <CardFieldsTabButton tab="selfcare" />
          <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo item</button>
        </div>
      </div>
      <FilterGroups groups={[{ key: "status", label: "Status", value: fStatus, onChange: setFStatus, onManage: () => ctx.openManager("selfcareStatus"), options }]} />
      {selfcare.length === 0 && <p className="cr-empty">Nada registrado ainda.</p>}
      {selfcare.length > 0 && filtered.length === 0 && <p className="cr-empty">Nenhum item com esse status.</p>}
      {(() => {
        const used = sections.filter((sec) => filtered.some((x) => x._status === sec.id));
        return used.length === 1 && used[0].id === "" ? <div className="cr-grid cr-grid-3" style={{ marginTop: 14 }}>{filtered.map(card)}</div> : null;
      })()}
      {sections.map((sec) => {
        const list = filtered.filter((x) => x._status === sec.id);
        const used = sections.filter((sc) => filtered.some((x) => x._status === sc.id));
        if (list.length === 0 || (used.length === 1 && used[0].id === "")) return null;
        return (
          <div key={sec.id || "sem"} style={{ marginBottom: 26 }}>
            <SectionTitle title={sec.label} count={`${list.length} ${list.length === 1 ? "item" : "itens"}`} />
            <div className="cr-grid cr-grid-3">{list.map(card)}</div>
          </div>
        );
      })}
      {editing && <SelfCareModal item={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
      {viewing && (
        <Modal title={viewing.title} onClose={() => setViewing(null)}>
          {viewing.image && <CardImage item={viewing} src={viewing.image} style={{ borderRadius: 12, marginBottom: 12 }} />}
          <div className="cr-row" style={{ marginBottom: 10 }}>
            {viewing.status && <span className="cr-chip" style={{ background: "var(--clay)", color: "#fff" }}>{listName("selfcareStatus", viewing.status)}</span>}
            {viewing.category && <span className="cr-chip">{viewing.category}</span>}
            <CardTopicChip item={viewing} />
          </div>
          {(viewing.content || "").trim() && <p style={{ fontSize: 14.5, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{viewing.content}</p>}
          {((viewing.planSteps || []).length > 0 || (viewing.actionPlan || "").trim()) && (
            <div>
              <FormSection title="Plano de Ação" />
              {(viewing.actionPlan || "").trim() && <p style={{ fontSize: 14, whiteSpace: "pre-wrap" }}>{viewing.actionPlan}</p>}
              {(viewing.planSteps || []).map((st) => (
                <div className="cr-list-row" key={st.id}>
                  <div className={`cr-checkbox ${st.done ? "checked" : ""}`} onClick={() => { const upd = { ...viewing, planSteps: viewing.planSteps.map((x) => x.id === st.id ? { ...x, done: !x.done } : x) }; setViewing(upd); save(upd); }}>{st.done && <Check size={13} />}</div>
                  <span className="cr-list-title" style={{ flex: 1, textDecoration: st.done ? "line-through" : "none" }}>{st.text}</span>
                  {st.due && <span className="cr-chip">até {fmtDateShort(st.due)}</span>}
                </div>
              ))}
            </div>
          )}
          <button className="cr-btn" style={{ marginTop: 16 }} onClick={() => { const v = viewing; setViewing(null); setEditing(v); }}><Pencil size={13} /> Editar</button>
        </Modal>
      )}
    </div>
  );
}

function SelfCareModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { title: "", content: "", category: "", status: "planejado", image: "", actionPlan: "", planSteps: [], planMigrated: true });
  const autoStatus = useAutoSave(form, onSave, undefined);
  const steps = form.planSteps || [];
  const setStep = (id, patch) => setForm({ ...form, planSteps: steps.map((x) => x.id === id ? { ...x, ...patch } : x) });
  return (
    <Modal title={item ? "Editar item" : "Novo item de self-care"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Título</label>
        <input className="cr-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <ImagePickerField label="Imagem" value={form.image} onChange={(v) => setForm({ ...form, image: v })} />
      <div className="cr-field"><label className="cr-label">Status</label>
        <ManagedSelect listKey="selfcareStatus" value={form.status || ""} emptyLabel="Sem status" onChange={(v) => setForm({ ...form, status: v })} /></div>
      <div className="cr-field"><label className="cr-label">Categoria</label>
        <ManagedSelect listKey="selfcareCategory" value={form.category} emptyLabel="Sem categoria" onChange={(v) => setForm({ ...form, category: v })} /></div>
      <div className="cr-field"><label className="cr-label">Conteúdo</label>
        <textarea className="cr-textarea" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} style={{ minHeight: 120 }} /></div>

      <FormSection title="Plano de Ação" />
      <p className="cr-sub" style={{ marginTop: 0 }}>O que você vai fazer e como acompanhar. Fica guardado aqui e só aparece quando você abre o item (não ocupa espaço na tela principal).</p>
      <div className="cr-field"><label className="cr-label">O que vou fazer</label>
        <textarea className="cr-textarea" value={form.actionPlan || ""} onChange={(e) => setForm({ ...form, actionPlan: e.target.value })} placeholder="Descreva o plano…" /></div>
      <div className="cr-field"><label className="cr-label">Ações para acompanhar</label>
        {steps.map((st) => (
          <div className="cr-row" key={st.id} style={{ marginBottom: 6, flexWrap: "nowrap" }}>
            <div className={`cr-checkbox ${st.done ? "checked" : ""}`} onClick={() => setStep(st.id, { done: !st.done })}>{st.done && <Check size={13} />}</div>
            <input className="cr-input" placeholder="Ação (ex: agendar dentista)" value={st.text} onChange={(e) => setStep(st.id, { text: e.target.value })} />
            <input type="date" className="cr-input" style={{ maxWidth: 160 }} value={st.due || ""} onChange={(e) => setStep(st.id, { due: e.target.value })} />
            <button className="cr-btn ghost danger" onClick={() => setForm({ ...form, planSteps: steps.filter((x) => x.id !== st.id) })}><Trash2 size={13} /></button>
          </div>
        ))}
        <button className="cr-btn" onClick={() => setForm({ ...form, planSteps: [...steps, { id: uid(), text: "", due: "", done: false }] })}><Plus size={13} /> Adicionar ação</button>
      </div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* DESENVOLVIMENTO PESSOAL — Roda da Vida (autoavaliação)                  */
/* ---------------------------------------------------------------------- */

const WHEEL_PILARES = ["Qualidade de vida", "Profissional", "Pessoal", "Relacionamentos"];

function wheelPoint(cx, cy, r, angle) {
  return [cx + r * Math.cos(angle - Math.PI / 2), cy + r * Math.sin(angle - Math.PI / 2)];
}

function wheelDataBySetor(personaldev) {
  const map = {};
  personaldev.forEach((p) => {
    const key = p.setor || "Outros";
    map[key] = map[key] || { sum: 0, count: 0 };
    map[key].sum += Number(p.score || 0);
    map[key].count += 1;
  });
  return Object.entries(map).map(([label, v]) => ({ label, value: v.sum / v.count }));
}

function WheelChart({ data, size = 400 }) {
  const cx = size / 2, cy = size / 2;
  const maxR = size / 2 - 76;
  const n = data.length;
  if (n === 0) return null;
  const angleStep = (2 * Math.PI) / n;
  const rings = [2, 4, 6, 8, 10];
  const points = data.map((d, i) => wheelPoint(cx, cy, (Math.max(0, Math.min(10, d.value)) / 10) * maxR, i * angleStep));
  const polygon = points.map((p) => p.join(",")).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {rings.map((r, i) => {
        const ringPoints = data.map((_, j) => wheelPoint(cx, cy, (r / 10) * maxR, j * angleStep).join(",")).join(" ");
        return <polygon key={i} points={ringPoints} fill="none" stroke="#EFE8DE" strokeWidth={1} />;
      })}
      {data.map((d, i) => {
        const [x, y] = wheelPoint(cx, cy, maxR, i * angleStep);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#EFE8DE" strokeWidth={1} />;
      })}
      <polygon points={polygon} fill="var(--clay)" fillOpacity={0.32} stroke="var(--clay)" strokeWidth={2} />
      {points.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={3} fill="var(--clay)" />)}
      {data.map((d, i) => {
        const [x, y] = wheelPoint(cx, cy, maxR + 24, i * angleStep);
        return (
          <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 9.5, fill: "var(--ink-soft)" }}>
            {d.label.length > 16 ? d.label.slice(0, 15) + "…" : d.label}
          </text>
        );
      })}
    </svg>
  );
}

const WHEEL_PALETTE = ["#C9A57E", "#D9A79A", "#97A587", "#A99BC0", "#9DB4BE", "#D6A98C", "#B7A6C9", "#E0AFA6", "#BDA37F", "#8FA396"];

function WheelBarChart({ data }) {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  return (
    <div>
      {sorted.map((d, i) => (
        <div key={d.label} style={{ marginBottom: 9 }}>
          <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 3 }}>
            <span style={{ fontSize: 12.5 }}>{d.label}</span>
            <span className="cr-sub" style={{ margin: 0 }}>{d.value.toFixed(1)}/10</span>
          </div>
          <div className="cr-progress-track">
            <div className="cr-progress-fill" style={{ width: `${(d.value / 10) * 100}%`, background: progressColor((d.value / 10) * 100) }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function WheelPieChart({ data }) {
  const donutData = data.map((d, i) => ({ label: d.label, value: Math.max(0.1, d.value), color: WHEEL_PALETTE[i % WHEEL_PALETTE.length] }));
  return <DonutChart data={donutData} />;
}

function ChartTypeToggle({ value, onChange }) {
  return (
    <div className="cr-row" style={{ gap: 4 }}>
      <button className={`cr-tabbtn ${value === "radar" ? "active" : ""}`} onClick={() => onChange("radar")}>Roda</button>
      <button className={`cr-tabbtn ${value === "pizza" ? "active" : ""}`} onClick={() => onChange("pizza")}>Pizza</button>
      <button className={`cr-tabbtn ${value === "barra" ? "active" : ""}`} onClick={() => onChange("barra")}>Barra</button>
    </div>
  );
}

function WheelOfLifeChart({ data, type, size }) {
  if (data.length === 0) return null;
  if (type === "pizza") return <div style={{ display: "flex", justifyContent: "center" }}><WheelPieChart data={data} /></div>;
  if (type === "barra") return <WheelBarChart data={data} />;
  return <div style={{ display: "flex", justifyContent: "center" }}><WheelChart data={data} size={size} /></div>;
}

function PersonalDevView({ personaldev, setPersonaldev, settings, setSettings }) {
  const [editing, setEditing] = useState(null);
  const chartType = settings.wheelChartType || "radar";
  const setChartType = (t) => setSettings({ ...settings, wheelChartType: t });

  const save = (data) => { setPersonaldev(upsertById(personaldev, data)); };
  const remove = (id) => setPersonaldev(personaldev.filter((x) => x.id !== id));

  const avg = personaldev.length
    ? Math.round(personaldev.reduce((s, x) => s + Number(x.score || 0), 0) / personaldev.length * 10)
    : 0;

  const byPilar = {};
  personaldev.forEach((p) => {
    const key = p.pilar || "Outros";
    byPilar[key] = byPilar[key] || {};
    const setorKey = p.setor || "Geral";
    byPilar[key][setorKey] = byPilar[key][setorKey] || [];
    byPilar[key][setorKey].push(p);
  });
  const pilarOrder = [...WHEEL_PILARES, ...Object.keys(byPilar).filter((p) => !WHEEL_PILARES.includes(p))];

  return (
    <div>
      <div className="cr-row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="cr-h1 cr-serif">Desenvolvimento Pessoal</h1>
          <p className="cr-sub">Sua Roda da Vida — autoavaliação por área, nota de 0 a 10. Média geral: {avg}%.</p>
        </div>
        <button className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Novo critério</button>
      </div>

      <div className="cr-progress-track" style={{ margin: "14px 0" }}><div className="cr-progress-fill" style={{ width: `${avg}%`, background: progressColor(avg) }} /></div>

      {personaldev.length > 0 && (
        <div className="cr-card" style={{ marginBottom: 22 }}>
          <div className="cr-row" style={{ justifyContent: "flex-end", marginBottom: 12 }}>
            <ChartTypeToggle value={chartType} onChange={setChartType} />
          </div>
          <WheelOfLifeChart data={wheelDataBySetor(personaldev)} type={chartType} size={400} />
        </div>
      )}

      {personaldev.length === 0 && <p className="cr-empty">Nenhum critério cadastrado ainda.</p>}

      {pilarOrder.filter((pilar) => byPilar[pilar]).map((pilar) => (
        <div key={pilar} style={{ marginBottom: 26 }}>
          <SectionTitle title={pilar} count={`${Object.values(byPilar[pilar]).reduce((n, arr) => n + arr.length, 0)} critérios`} />
          <div className="cr-grid cr-grid-2">
            {Object.entries(byPilar[pilar]).map(([setor, items]) => (
              <div className="cr-card" key={setor}>
                <h4 className="cr-serif" style={{ fontSize: 14, margin: "0 0 10px", color: "var(--ink-soft)" }}>{setor}</h4>
                {items.map((p) => (
                  <div key={p.id} style={{ marginBottom: 10 }}>
                    <div className="cr-row" style={{ justifyContent: "space-between" }}>
                      <span style={{ fontSize: 13.5 }}>{p.criterio}</span>
                      <div className="cr-row" style={{ gap: 4 }}>
                        <span className="cr-chip">{p.score}/10</span>
                        <button className="cr-btn ghost" style={{ padding: 3 }} onClick={() => setEditing(p)}><Pencil size={12} /></button>
                        <button className="cr-btn ghost danger" style={{ padding: 3 }} onClick={() => remove(p.id)}><Trash2 size={12} /></button>
                      </div>
                    </div>
                    <div className="cr-progress-track" style={{ marginTop: 4 }}>
                      <div className="cr-progress-fill" style={{ width: `${p.score * 10}%`, background: progressColor(p.score * 10) }} />
                    </div>
                    {p.notes && <p className="cr-sub" style={{ margin: "4px 0 0" }}>{p.notes}</p>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}

      {editing && <PersonalDevModal item={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}

function PersonalDevModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { criterio: "", pilar: "Pessoal", setor: "", score: 5, notes: "", link: "" });
  const autoStatus = useAutoSave(form, onSave, (form) => ({ ...form, score: Number(form.score) }));
  return (
    <Modal title={item ? "Editar critério" : "Novo critério"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Critério</label>
        <input className="cr-input" value={form.criterio} onChange={(e) => setForm({ ...form, criterio: e.target.value })} placeholder="ex: Meditação, Networking…" /></div>
      <div className="cr-row">
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Pilar</label>
          <ManagedSelect listKey="wheelPilar" value={form.pilar} onChange={(v) => setForm({ ...form, pilar: v })} />
        </div>
        <div className="cr-field" style={{ flex: 1 }}><label className="cr-label">Setor</label>
          <ManagedSelect listKey="wheelSetor" value={form.setor} emptyLabel="Selecione…" onChange={(v) => setForm({ ...form, setor: v })} /></div>
      </div>
      <div className="cr-field"><label className="cr-label">Nota: {form.score}/10</label>
        <input type="range" min="0" max="10" value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} style={{ width: "100%" }} /></div>
      <div className="cr-field"><label className="cr-label">Notas</label>
        <textarea className="cr-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <div className="cr-field"><label className="cr-label">Link (opcional)</label>
        <input className="cr-input" value={form.link || ""} onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
      <AutoSaveFooter status={autoStatus} onClose={onClose} />
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* APP ROOT                                                                */
/* ---------------------------------------------------------------------- */

/* ------------------------------------------------------------------------ */
/* ARMÁRIO DIGITAL — peças com fotos e ficha completa, álbuns, looks e      */
/* calendário dos looks do dia. Fotos ficam guardadas à parte (uma por      */
/* registro) para o armário não ficar pesado a cada alteração.              */
/* ------------------------------------------------------------------------ */
const WARDROBE_TABS = [
  { id: "armario", label: "Armário", icon: Shirt },
  { id: "categorias", label: "Categorias", icon: LayoutGrid },
  { id: "albuns", label: "Álbuns", icon: Images },
  { id: "calendario", label: "Calendário", icon: CalendarDays },
  { id: "looks", label: "Looks", icon: Layers },
  { id: "favoritos", label: "Favoritos", icon: Heart },
];
const WARDROBE_FACETS = [["category", "Categoria"], ["color", "Cor"], ["size", "Tamanho"], ["fabric", "Tecido"], ["store", "Loja"], ["occasion", "Ocasião"]];
const WARDROBE_COLOR_HEX = Object.fromEntries(WARDROBE_COLORS);
const WEEKDAYS_SHORT = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const MONTHS_PT = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const fmtDayLong = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
};

// Lê as fotos escolhidas (galeria ou câmera) já comprimidas.
async function readWardrobeFiles(fileList) {
  const files = Array.from(fileList || []).filter((file) => /^image\//.test(file.type) || !file.type);
  const out = [];
  for (const file of files) {
    try { out.push(await compressImageFile(file, 1000, 0.78)); } catch { notify("Não consegui ler uma das fotos."); }
  }
  return out;
}

// Símbolos de cuidado da etiqueta (desenho simples no padrão internacional).
const CARE_ID_BY_LABEL = Object.fromEntries(WARDROBE_CARE.map(([id, label]) => [label, id]));
const TUB = "M3 9 L5.2 19 H18.8 L21 9 M3 9 q2.25 -2.2 4.5 0 t4.5 0 t4.5 0 t4.5 0";
const IRON = "M3.5 18 H20.5 L19 11 Q18.4 9 16 9 H8 Q5.8 9 5 11.5 Z M8 9 V6.5 H17";
const CROSS = "M3 3 L21 21 M21 3 L3 21";
function CareSymbol({ label, size = 20 }) {
  const id = CARE_ID_BY_LABEL[label];
  if (!id) return null;
  const parts = {
    maquina: [TUB], 30: [TUB], 40: [TUB], mao: [TUB, "M10.5 15 V10.5 a1 1 0 0 1 2 0 V13 M12.5 12 a1 1 0 0 1 2 0 v2.5 M10.5 13.5 L9.4 12.6 a0.9 0.9 0 0 0 -1.3 1.2 L10.6 17"],
    semmolho: [TUB, "M9.5 11.5 L14.5 16.5 M14.5 11.5 L9.5 16.5"], naolavar: [TUB, CROSS], alvejante: ["M12 3.5 L21.5 20 H2.5 Z"], semalvejante: ["M12 3.5 L21.5 20 H2.5 Z", CROSS],
    natural: ["M4 4 H20 V20 H4 Z", "M4 8 Q12 14 20 8"], secadora: ["M4 4 H20 V20 H4 Z", "M12 7 a5 5 0 1 0 0.01 0"],
    semsecadora: ["M4 4 H20 V20 H4 Z", "M12 7 a5 5 0 1 0 0.01 0", CROSS], passar: [IRON], ferrobaixo: [IRON], naopassar: [IRON, CROSS],
    aseco: ["M12 4 a8 8 0 1 0 0.01 0"], naoaseco: ["M12 4 a8 8 0 1 0 0.01 0", CROSS],
  }[id];
  return (
    <svg className="cr-care-symbol" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {parts.map((d, i) => <path key={i} d={d} />)}
      {(id === "30" || id === "40") && <text x="12" y="17.2" textAnchor="middle" fontSize="7" fontWeight="600" fill="currentColor" stroke="none">{id}</text>}
      {id === "ferrobaixo" && <circle cx="12" cy="14.5" r="1.1" fill="currentColor" stroke="none" />}
    </svg>
  );
}

// Ajuste da foto da peça: zoom leve que aproxima a roupa sem nunca cortá-la.
const loadImageEl = (src) => new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = src; });
async function findGarmentBox(im) {
  const w = im.naturalWidth, h = im.naturalHeight;
  const scale = Math.min(1, 600 / Math.max(w, h));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(im, 0, 0, c.width, c.height);
  const b = garmentBox(ctx.getImageData(0, 0, c.width, c.height));
  const x = Math.floor(b.x / scale), y = Math.floor(b.y / scale);
  return { x, y, w: Math.min(w, Math.ceil((b.x + b.w) / scale)) - x, h: Math.min(h, Math.ceil((b.y + b.h) / scale)) - y };
}
async function zoomGarmentPhoto(src, box, t) {
  const im = await loadImageEl(src);
  const w = im.naturalWidth, h = im.naturalHeight;
  const frame = zoomFrame(w, h, box || await findGarmentBox(im), t);
  const scale = Math.min(1, 1000 / Math.max(frame.w, frame.h));
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(frame.w * scale)); out.height = Math.max(1, Math.round(frame.h * scale));
  const ctx = out.getContext("2d");
  const keepsTransparency = /^data:image\/(png|webp)/.test(src); // recortes sem fundo continuam sem fundo
  if (!keepsTransparency) { ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, out.width, out.height); }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, -frame.x * scale, -frame.y * scale, w * scale, h * scale);
  if (!keepsTransparency) return out.toDataURL("image/jpeg", 0.88);
  const webp = out.toDataURL("image/webp", 0.88);
  return webp.startsWith("data:image/webp") ? webp : out.toDataURL("image/png");
}

function PhotoAdjustModal({ src, onApply, onClose }) {
  const [zoom, setZoom] = useState(0);
  const [box, setBox] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let alive = true;
    loadImageEl(src).then(findGarmentBox).then((b) => { if (alive) setBox(b); })
      .catch(() => { if (alive) { setBusy(false); notify("Não consegui abrir essa foto."); } });
    return () => { alive = false; };
  }, [src]);
  useEffect(() => {
    if (!box) return undefined;
    let alive = true;
    setBusy(true);
    const t = setTimeout(() => {
      zoomGarmentPhoto(src, box, zoom).then((r) => { if (alive) { setPreview(r); setBusy(false); } })
        .catch(() => { if (alive) { setBusy(false); notify("Não consegui abrir essa foto."); } });
    }, 80);
    return () => { alive = false; clearTimeout(t); };
  }, [src, box, zoom]);
  return (
    <Modal title="Ajustar foto" onClose={onClose}>
      <div className="cr-ward-adjust">
        {preview ? <img className="cr-ward-photo" src={preview} alt="Prévia da foto" style={{ opacity: busy ? 0.6 : 1 }} />
          : <div className="cr-ward-photo is-empty">Carregando…</div>}
      </div>
      <div className="cr-field">
        <label className="cr-ward-label" htmlFor="ward-zoom">Aproximar a roupa</label>
        <div className="cr-row" style={{ gap: 10 }}>
          <span aria-hidden="true" style={{ fontSize: 12 }}>−</span>
          <input id="ward-zoom" type="range" min="0" max="1" step="0.02" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ flex: 1, accentColor: "var(--ink)" }} />
          <span aria-hidden="true" style={{ fontSize: 12 }}>+</span>
        </div>
      </div>
      <div className="cr-row" style={{ gap: 8, marginTop: 10 }}>
        <button type="button" className="cr-btn" style={{ flex: 1, justifyContent: "center" }} onClick={onClose}>Cancelar</button>
        <button type="button" className="cr-btn primary" style={{ flex: 1, justifyContent: "center" }} disabled={!preview || busy} onClick={() => onApply(preview)}><Check size={15} /> Aplicar</button>
      </div>
    </Modal>
  );
}

function PhotoButtons({ onPhotos, galleryLabel = "Galeria", multiple = true }) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const pick = async (event) => { const list = await readWardrobeFiles(event.target.files); event.target.value = ""; if (list.length) onPhotos(list); };
  return (
    <>
      <button type="button" className="cr-btn" onClick={() => galleryRef.current?.click()}><ImagePlus size={15} /> {galleryLabel}</button>
      <button type="button" className="cr-btn" onClick={() => cameraRef.current?.click()}><Camera size={15} /> Câmera</button>
      <input ref={galleryRef} type="file" accept="image/*" multiple={multiple} hidden onChange={pick} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
    </>
  );
}

function WardrobeChips({ options, value, onChange, multiple = false, swatches = false, label, icon }) {
  const selected = multiple ? value || [] : value ? [value] : [];
  return (
    <div className="cr-ward-chips" role="group" aria-label={label}>
      {options.map((option) => {
        const on = selected.includes(option);
        return (
          <button key={option} type="button" className={`cr-ward-chip ${on ? "is-on" : ""}`} aria-pressed={on}
            onClick={() => onChange(multiple ? toggleInList(selected, option) : on ? "" : option)}>
            {swatches && <span className="cr-ward-swatch" style={{ background: WARDROBE_COLOR_HEX[option] || "#ddd" }} aria-hidden="true" />}
            {icon && icon(option)}
            {option}
          </button>
        );
      })}
    </div>
  );
}

function PiecePhoto({ piece, photos, className = "" }) {
  const src = piece && (piece.photos || []).map((id) => photos[id]).find(Boolean);
  if (src) return <img className={`cr-ward-photo ${className}`} src={src} alt={pieceTitle(piece)} loading="lazy" draggable={false} />;
  return <div className={`cr-ward-photo is-empty ${className}`} aria-hidden="true"><Shirt size={28} /></div>;
}

// Card da peça: só a foto, a loja, o link da loja e os botões favoritar / editar / excluir.
function PieceCard({ piece, photos, onOpen, onFavorite, onEdit, onDelete, selected, selectable, elsewhere }) {
  const label = piece.store || pieceTitle(piece);
  const faded = !!elsewhere?.length && !selected;
  return (
    <div className={`cr-ward-card ${selected ? "is-selected" : ""} ${faded ? "is-elsewhere" : ""}`}>
      <button type="button" className="cr-ward-card-open" onClick={onOpen} aria-pressed={selectable ? !!selected : undefined}
        aria-label={selectable ? `${selected ? "Desmarcar" : "Escolher"} ${label}` : `Abrir peça${piece.store ? ` da ${piece.store}` : ""}`}>
        <PiecePhoto piece={piece} photos={photos} />
      </button>
      {selectable && selected && <span className="cr-ward-check" aria-hidden="true"><Check size={14} /></span>}
      {selectable && elsewhere?.length > 0 && <span className="cr-ward-elsewhere" title={`Já está em: ${elsewhere.join(", ")}`}>Já em: {elsewhere.join(", ")}</span>}
      {onFavorite && (
        <button type="button" className={`cr-ward-fav ${piece.favorite ? "is-on" : ""}`} aria-pressed={piece.favorite}
          aria-label={piece.favorite ? "Tirar dos favoritos" : "Favoritar"} title={piece.favorite ? "Tirar dos favoritos" : "Favoritar"}
          onClick={() => onFavorite(piece)}>
          <Heart size={16} fill={piece.favorite ? "currentColor" : "none"} />
        </button>
      )}
      {!selectable && (onEdit || onDelete || piece.store || piece.link) && (
        <div className="cr-ward-card-foot">
          <div className="cr-ward-card-info">
            {piece.store && <span className="cr-ward-card-store">{piece.store}</span>}
            {piece.link && <button type="button" className="cr-ward-card-link" onClick={() => openExternalLink(siteUrl(piece.link))}><ExternalLink size={12} /> Ver na loja</button>}
          </div>
          {(onEdit || onDelete) && (
            <div className="cr-ward-card-actions">
              {onEdit && <button type="button" className="cr-btn ghost" aria-label="Editar peça" title="Editar" onClick={onEdit}><Pencil size={14} /></button>}
              {onDelete && <button type="button" className="cr-btn ghost danger" aria-label="Excluir peça" title="Excluir" onClick={onDelete}><Trash2 size={14} /></button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PieceGrid({ pieces, photos, onOpen, onFavorite, onEdit, onDelete }) {
  return (
    <div className="cr-ward-grid">
      {pieces.map((piece) => <PieceCard key={piece.id} piece={piece} photos={photos} onOpen={() => onOpen(piece)} onFavorite={onFavorite}
        onEdit={onEdit && (() => onEdit(piece))} onDelete={onDelete && (() => onDelete(piece))} />)}
    </div>
  );
}

// Escolher peças (álbum ou look): busca e marcação de várias.
function PiecePickerModal({ title = "Peças do armário", pieces, photos, initial = [], onDone, onClose, elsewhereOf }) {
  const [chosen, setChosen] = useState(initial);
  const [query, setQuery] = useState("");
  const list = searchPieces(pieces, query);
  return (
    <Modal size="small" title={title} onClose={onClose}>
      <p className="cr-sub" style={{ margin: "-6px 0 10px" }}>{chosen.length === 1 ? "1 selecionada" : `${chosen.length} selecionadas`}</p>
      {elsewhereOf && <p className="cr-sub" style={{ margin: "-4px 0 10px", fontSize: 12.5 }}>Peças mais clarinhas já estão em outro álbum; você pode escolher mesmo assim.</p>}
      <input className="cr-input" placeholder="Buscar peça" aria-label="Buscar peças" value={query} onChange={(e) => setQuery(e.target.value)} style={{ marginBottom: 12 }} />
      {pieces.length === 0 && <p className="cr-empty">Cadastre peças no armário primeiro.</p>}
      <div className="cr-ward-grid is-picker">
        {list.map((piece) => (
          <PieceCard key={piece.id} piece={piece} photos={photos} selectable selected={chosen.includes(piece.id)}
            elsewhere={elsewhereOf ? elsewhereOf(piece.id) : null} onOpen={() => setChosen(toggleInList(chosen, piece.id))} />
        ))}
      </div>
      <button type="button" className="cr-btn primary" style={{ width: "100%", justifyContent: "center", marginTop: 14 }} onClick={() => onDone(chosen)}>Concluir seleção</button>
    </Modal>
  );
}

function StoresEditorModal({ stores, onSave, onClose }) {
  const [rows, setRows] = useState(stores.map((name) => ({ from: name, name })));
  const save = () => {
    const seen = new Set();
    const next = [];
    const renames = {};
    rows.forEach((row) => {
      const name = row.name.trim();
      if (!name || seen.has(name.toLowerCase())) return;
      seen.add(name.toLowerCase());
      next.push(name);
      if (row.from && row.from !== name) renames[row.from] = name;
    });
    onSave(next, renames);
  };
  return (
    <Modal size="small" title="Editar lojas" onClose={onClose}>
      <div style={{ display: "grid", gap: 6 }}>
        {rows.map((row, index) => (
          <div className="cr-row" key={index} style={{ gap: 4 }}>
            <input className="cr-input" aria-label="Nome da loja" value={row.name} onChange={(e) => setRows(rows.map((r, i) => (i === index ? { ...r, name: e.target.value } : r)))} />
            <button type="button" className="cr-btn ghost danger" aria-label={`Excluir ${row.name}`} onClick={() => setRows(rows.filter((_, i) => i !== index))}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      <p className="cr-sub" style={{ margin: "8px 0 12px", fontSize: 12.5 }}>Excluir uma loja da lista não apaga a loja das peças já cadastradas.</p>
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <button type="button" className="cr-btn" onClick={() => setRows([...rows, { from: "", name: "" }])}><Plus size={14} /> Nova loja</button>
        <button type="button" className="cr-btn primary" onClick={save}>Salvar lojas</button>
      </div>
    </Modal>
  );
}

function PieceFormModal({ item, stores, photos, albums = [], onSave, onSaveStores, onClose }) {
  const [form, setForm] = useState(() => normalizePiece(item || { category: "Blusas" }));
  const [albumIds, setAlbumIds] = useState(() => (item?.id ? albumsWithPiece(albums, item.id).map((a) => a.id) : []));
  // fotos: as já guardadas (id) e as novas (src) até salvar
  const [pics, setPics] = useState(() => (item?.photos || []).map((id) => ({ id, src: photos[id] })).filter((p) => p.src));
  const [newStore, setNewStore] = useState(null);
  const [editStores, setEditStores] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adjusting, setAdjusting] = useState(null); // índice da foto
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const addPhotos = (list) => setPics((current) => [...current, ...list.map((src) => ({ src }))]);
  const field = (label, control, hint) => (
    <div className="cr-field"><label className="cr-ward-label">{label}{hint && <span> · {hint}</span>}</label>{control}</div>
  );
  const addStore = () => {
    const name = (newStore || "").trim();
    if (!name) { setNewStore(null); return; }
    if (!stores.some((s) => s.toLowerCase() === name.toLowerCase())) onSaveStores([...stores, name], {});
    set({ store: stores.find((s) => s.toLowerCase() === name.toLowerCase()) || name });
    setNewStore(null);
  };
  const submit = async () => {
    setSaving(true);
    try { await onSave(form, pics, albumIds); } finally { setSaving(false); }
  };
  return (
    <Modal title={item ? "Editar peça" : "Nova peça"} onClose={onClose}>
      <p className="cr-sub" style={{ marginTop: -6 }}>Preencha apenas as informações que quiser.</p>
      {field("Fotos da peça", (
        <>
          {pics.length > 0 && (
            <div className="cr-ward-pics">
              {pics.map((pic, index) => (
                <div className="cr-ward-pic-wrap" key={pic.id || index}>
                  <div className="cr-ward-pic">
                    <img src={pic.src} alt="" />
                    <button type="button" aria-label="Remover foto" onClick={() => setPics(pics.filter((_, i) => i !== index))}><X size={13} /></button>
                  </div>
                  <button type="button" className="cr-ward-adjust-btn" onClick={() => setAdjusting(index)}>Ajustar</button>
                </div>
              ))}
            </div>
          )}
          <div className="cr-row" style={{ flexWrap: "wrap", gap: 6 }}><PhotoButtons galleryLabel="Galeria" onPhotos={addPhotos} /></div>
        </>
      ), "galeria ou câmera")}
      {field("Seção do armário", (
        <WardrobeChips label="Seção do armário" options={[...WARDROBE_CATEGORIES, ...(form.category && !WARDROBE_CATEGORIES.includes(form.category) ? [form.category] : [])]}
          value={form.category} onChange={(category) => set({ category: category || form.category })} />
      ), "onde a peça aparece na aba Categorias")}
      {field("Nome da peça", <input className="cr-input" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Blusa de linho" />, "opcional")}
      {field("Loja", (
        <>
          <WardrobeChips label="Loja" options={[...stores, ...(form.store && !stores.includes(form.store) ? [form.store] : [])]} value={form.store} onChange={(store) => set({ store })} />
          <div className="cr-row" style={{ flexWrap: "wrap", gap: 6, marginTop: 6 }}>
            {newStore === null ? (
              <button type="button" className="cr-btn" onClick={() => setNewStore("")}><Plus size={14} /> Nova loja</button>
            ) : (
              <>
                <input className="cr-input" style={{ flex: "1 1 160px", width: "auto" }} autoFocus aria-label="Nome da nova loja" value={newStore}
                  onChange={(e) => setNewStore(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addStore(); } }} />
                <button type="button" className="cr-btn primary" onClick={addStore}>Adicionar</button>
              </>
            )}
            <button type="button" className="cr-btn ghost" onClick={() => setEditStores(true)}><Pencil size={13} /> Editar lojas</button>
          </div>
        </>
      ), "selecione, crie ou edite")}
      {field("Marca", <input className="cr-input" value={form.brand} onChange={(e) => set({ brand: e.target.value })} />)}
      {field("Link da peça", <input className="cr-input" type="url" value={form.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://" />, "opcional")}
      {field("Tamanho", <WardrobeChips label="Tamanho" options={[...WARDROBE_SIZES, ...(form.size && !WARDROBE_SIZES.includes(form.size) ? [form.size] : [])]} value={form.size} onChange={(size) => set({ size })} />)}
      <div className="cr-row" style={{ flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 160px" }}>{field("Preço", <input className="cr-input" inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} placeholder="R$" />, "opcional")}</div>
        <div style={{ flex: "1 1 160px" }}>{field("Data da compra", <input className="cr-input" type="date" value={form.purchaseDate} onChange={(e) => set({ purchaseDate: e.target.value })} />, "opcional")}</div>
      </div>
      {field("Álbuns (coleções)", albums.length === 0
        ? <p className="cr-sub" style={{ margin: 0, fontSize: 13 }}>Você ainda não criou álbuns. Crie na aba Álbuns (trabalho, sair, viagem…).</p>
        : <WardrobeChips label="Álbuns (coleções)" multiple options={albums.map((a) => a.name)}
            value={albums.filter((a) => albumIds.includes(a.id)).map((a) => a.name)}
            onChange={(names) => setAlbumIds(albums.filter((a) => names.includes(a.name)).map((a) => a.id))} />, "pode ficar em mais de um")}
      {field("Cuidados", <WardrobeChips label="Cuidados" multiple options={WARDROBE_CARE.map(([, label]) => label)} value={form.care} onChange={(care) => set({ care })} icon={(label) => <CareSymbol label={label} />} />, "símbolos da etiqueta")}
      {field("Comentários e anotações", <textarea className="cr-textarea" rows={4} value={form.notes} onChange={(e) => set({ notes: e.target.value })}
        placeholder="Ex.: veste justo, combina com a calça preta, ficou desbotada, emprestei para…" />, "opcional")}
      <button type="button" className="cr-btn primary" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} disabled={saving} onClick={submit}>
        <Check size={15} /> {saving ? "Salvando…" : "Salvar peça"}
      </button>
      {adjusting !== null && pics[adjusting] && (
        <PhotoAdjustModal src={pics[adjusting].original || pics[adjusting].src} onClose={() => setAdjusting(null)}
          onApply={(src) => { const base = pics[adjusting].original || pics[adjusting].src; setPics(pics.map((p, i) => (i === adjusting ? { src, original: base } : p))); setAdjusting(null); }} />
      )}
      {editStores && <StoresEditorModal stores={stores} onClose={() => setEditStores(false)}
        onSave={(next, renames) => { onSaveStores(next, renames); if (renames[form.store]) set({ store: renames[form.store] }); setEditStores(false); }} />}
    </Modal>
  );
}

function PieceDetailModal({ piece, photos, albums, looks, onFavorite, onEdit, onDelete, onClose }) {
  const srcs = piece.photos.map((id) => photos[id]).filter(Boolean);
  const [main, setMain] = useState(0);
  // Detalhe enxuto: só fotos, loja, link da loja e os botões.
  return (
    <Modal title={piece.store || "Peça"} onClose={onClose}>
      <div className="cr-ward-detail">
        <div>
          {srcs.length ? <img className="cr-ward-detail-photo" src={srcs[Math.min(main, srcs.length - 1)]} alt={pieceTitle(piece)} />
            : <div className="cr-ward-photo is-empty cr-ward-detail-photo"><Shirt size={40} /></div>}
          {srcs.length > 1 && (
            <div className="cr-ward-pics" style={{ marginTop: 8 }}>
              {srcs.map((src, index) => (
                <button key={index} type="button" className={`cr-ward-pic ${index === main ? "is-on" : ""}`} onClick={() => setMain(index)} aria-label={`Foto ${index + 1}`}><img src={src} alt="" /></button>
              ))}
            </div>
          )}
          {piece.link && <button type="button" className="cr-btn cr-ward-shoplink" onClick={() => openExternalLink(siteUrl(piece.link))}><ExternalLink size={14} /> Ver a peça na loja</button>}
        </div>
        <div>
          {piece.store && (
            <dl className="cr-ward-facts"><div><dt>Loja</dt><dd>{piece.store}</dd></div></dl>
          )}
          {piece.notes?.trim() && (
            <dl className="cr-ward-facts"><div><dt>Anotações</dt><dd style={{ whiteSpace: "pre-wrap" }}>{piece.notes.trim()}</dd></div></dl>
          )}
          <div className="cr-ward-actions">
            <button type="button" className="cr-btn" aria-pressed={piece.favorite} onClick={() => onFavorite(piece)}>
              <Heart size={15} fill={piece.favorite ? "currentColor" : "none"} /> {piece.favorite ? "Favorita" : "Favoritar"}
            </button>
            <button type="button" className="cr-btn" onClick={onEdit}><Pencil size={14} /> Editar</button>
            <button type="button" className="cr-btn danger" onClick={onDelete}><Trash2 size={14} /> Excluir</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// Tela do look: posições e tamanho em fração da tela, então o mesmo look aparece igual em qualquer tamanho.
function LookCanvas({ items, pieces, photos, selected, onSelect, onChange, readOnly = false }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const byId = useMemo(() => new Map(pieces.map((p) => [p.id, p])), [pieces]);
  const down = (event, item) => {
    if (readOnly) return;
    event.preventDefault();
    onSelect?.(item.pieceId);
    const rect = ref.current.getBoundingClientRect();
    drag.current = { id: item.pieceId, startX: event.clientX, startY: event.clientY, x: item.x, y: item.y, rect };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const move = (event) => {
    const d = drag.current;
    if (!d) return;
    const x = Math.min(1, Math.max(0, d.x + (event.clientX - d.startX) / d.rect.width));
    const y = Math.min(1, Math.max(0, d.y + (event.clientY - d.startY) / d.rect.height));
    onChange?.(d.id, { x: +x.toFixed(4), y: +y.toFixed(4) });
  };
  const up = () => { drag.current = null; };
  return (
    <div ref={ref} className={`cr-look-canvas ${readOnly ? "is-readonly" : ""}`} onPointerDown={(e) => { if (!readOnly && e.target === e.currentTarget) onSelect?.(null); }}>
      {[...items].sort((a, b) => (a.z || 0) - (b.z || 0)).map((item) => {
        const piece = byId.get(item.pieceId);
        if (!piece) return null;
        return (
          <div key={item.pieceId} className={`cr-look-item ${selected === item.pieceId ? "is-selected" : ""}`}
            style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%`, width: `${item.w * 100}%`, transform: `translate(-50%, -50%) rotate(${item.rot || 0}deg)`, zIndex: item.z || 1 }}
            onPointerDown={(e) => down(e, item)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            role={readOnly ? undefined : "button"} aria-label={readOnly ? undefined : `Mover ${pieceTitle(piece)}`}>
            <PiecePhoto piece={piece} photos={photos} className="is-contain" />
          </div>
        );
      })}
    </div>
  );
}

function LookBuilderModal({ look, pieces, photos, onSave, onDelete, onClose }) {
  const [name, setName] = useState(look?.name || "");
  const [items, setItems] = useState(look?.items || []);
  const [selected, setSelected] = useState(null);
  const [picking, setPicking] = useState(!look);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const current = items.find((i) => i.pieceId === selected);
  const patch = (id, change) => setItems((list) => list.map((i) => (i.pieceId === id ? { ...i, ...change } : i)));
  const select = (id) => {
    setSelected(id);
    if (id) setItems((list) => { const top = Math.max(0, ...list.map((i) => i.z || 0)); return list.map((i) => (i.pieceId === id ? { ...i, z: top + 1 } : i)); });
  };
  const choose = (ids) => {
    const kept = items.filter((i) => ids.includes(i.pieceId));
    const added = ids.filter((id) => !items.some((i) => i.pieceId === id)).map((pieceId) => ({ pieceId }));
    // peças novas entram organizadas; as que já estavam ficam onde você deixou
    const placed = added.length ? arrangeLookItems([...kept, ...added]) : kept;
    setItems(added.length ? placed.map((p) => kept.find((k) => k.pieceId === p.pieceId) || p) : kept);
    setPicking(false);
  };
  return (
    <Modal title={look ? "Editar look" : "Montar look"} onClose={onClose}>
      <div className="cr-field"><label className="cr-label">Nome do look</label>
        <input className="cr-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Trabalho de sexta" /></div>
      <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <button type="button" className="cr-btn" onClick={() => setPicking(true)}><Plus size={14} /> Peças</button>
        <button type="button" className="cr-btn ghost" title="Organizar peças" aria-label="Organizar peças" disabled={!items.length} onClick={() => setItems(arrangeLookItems(items))}><LayoutGrid size={16} /></button>
      </div>
      <LookCanvas items={items} pieces={pieces} photos={photos} selected={selected} onSelect={select} onChange={patch} />
      {!items.length && <p className="cr-empty" style={{ marginTop: -8 }}>Toque em "Peças" para escolher o que entra no look.</p>}
      <div className="cr-look-tools" aria-disabled={!current}>
        <label className="cr-row" style={{ gap: 8, flex: "1 1 200px" }}>
          <span className="cr-label" style={{ margin: 0 }}>Tamanho</span>
          <input type="range" min="0.12" max="1" step="0.01" aria-label="Tamanho da peça no look" disabled={!current}
            value={current ? current.w : 0.4} onChange={(e) => patch(selected, { w: Number(e.target.value) })} />
        </label>
        <div className="cr-row" style={{ gap: 2 }}>
          <button type="button" className="cr-btn ghost" aria-label="Girar à esquerda" title="Girar à esquerda" disabled={!current} onClick={() => patch(selected, { rot: ((current?.rot || 0) - 15) % 360 })}><RotateCcw size={16} /></button>
          <button type="button" className="cr-btn ghost" aria-label="Girar à direita" title="Girar à direita" disabled={!current} onClick={() => patch(selected, { rot: ((current?.rot || 0) + 15) % 360 })}><RotateCw size={16} /></button>
          <button type="button" className="cr-btn ghost danger" aria-label="Remover peça do look" title="Remover peça do look" disabled={!current}
            onClick={() => { setItems(items.filter((i) => i.pieceId !== selected)); setSelected(null); }}><Trash2 size={16} /></button>
        </div>
      </div>
      <p className="cr-sub" style={{ margin: "4px 0 12px", fontSize: 12.5 }}>Arraste as peças para posicionar. Toque numa peça para mudar o tamanho ou girar.</p>
      <div className="cr-row" style={{ flexWrap: "wrap" }}>
        {look && <button type="button" className="cr-btn danger" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> Excluir look</button>}
        <button type="button" className="cr-btn primary" style={{ flex: "1 1 200px", justifyContent: "center" }} disabled={!items.length}
          onClick={() => onSave({ ...(look || {}), name: name.trim(), items })}><Check size={15} /> Salvar look</button>
      </div>
      {picking && <PiecePickerModal pieces={pieces} photos={photos} initial={items.map((i) => i.pieceId)} onDone={choose} onClose={() => setPicking(false)} />}
      {confirmDelete && <ConfirmModal title="Excluir look" message={`Excluir "${look.name || "Look"}"? As peças continuam no armário.`} onConfirm={onDelete} onCancel={() => setConfirmDelete(false)} />}
    </Modal>
  );
}

function DayModal({ date, entry, looks, pieces, photos, onSave, onClose }) {
  const [lookIds, setLookIds] = useState(entry?.lookIds || []);
  const [pics, setPics] = useState(() => (entry?.photos || []).map((id) => ({ id, src: photos[id] })).filter((p) => p.src));
  const [pickLooks, setPickLooks] = useState(false);
  const [saving, setSaving] = useState(false);
  const chosen = lookIds.map((id) => looks.find((l) => l.id === id)).filter(Boolean);
  return (
    <Modal size="small" title={fmtDayLong(date)} onClose={onClose}>
      <p className="cr-sub" style={{ margin: "-6px 0 10px" }}>Looks do dia</p>
      {(chosen.length > 0 || pics.length > 0) && (
        <div className="cr-ward-pics is-day">
          {chosen.map((look) => (
            <div className="cr-ward-pic is-look" key={look.id}>
              <LookCanvas readOnly items={look.items} pieces={pieces} photos={photos} />
              <span>{look.name || "Look"}</span>
              <button type="button" aria-label={`Tirar ${look.name || "look"} do dia`} onClick={() => setLookIds(lookIds.filter((x) => x !== look.id))}><X size={13} /></button>
            </div>
          ))}
          {pics.map((pic, index) => (
            <div className="cr-ward-pic" key={pic.id || `n${index}`}>
              <img src={pic.src} alt="" />
              <button type="button" aria-label="Remover foto" onClick={() => setPics(pics.filter((_, i) => i !== index))}><X size={13} /></button>
            </div>
          ))}
        </div>
      )}
      <div className="cr-row" style={{ flexWrap: "wrap", gap: 6, margin: "10px 0 14px" }}>
        <PhotoButtons galleryLabel="Fotos" onPhotos={(list) => setPics([...pics, ...list.map((src) => ({ src }))])} />
        <button type="button" className="cr-btn" onClick={() => setPickLooks(true)}><Layers size={15} /> Meus looks</button>
      </div>
      <button type="button" className="cr-btn primary" style={{ width: "100%", justifyContent: "center" }} disabled={saving}
        onClick={async () => { setSaving(true); try { await onSave(lookIds, pics); } finally { setSaving(false); } }}><Check size={15} /> Salvar dia</button>
      {pickLooks && (
        <Modal size="small" title="Meus looks" onClose={() => setPickLooks(false)}>
          {looks.length === 0 && <p className="cr-empty">Nenhum look salvo ainda. Monte um na aba Looks.</p>}
          <div className="cr-ward-grid is-picker">
            {looks.map((look) => {
              const on = lookIds.includes(look.id);
              return (
                <button key={look.id} type="button" className={`cr-ward-look-card ${on ? "is-selected" : ""}`} aria-pressed={on} onClick={() => setLookIds(toggleInList(lookIds, look.id))}>
                  <LookCanvas readOnly items={look.items} pieces={pieces} photos={photos} />
                  <span className="cr-ward-card-title">{look.name || "Look"}</span>
                  {on && <span className="cr-ward-check" aria-hidden="true"><Check size={14} /></span>}
                </button>
              );
            })}
          </div>
          <button type="button" className="cr-btn primary" style={{ width: "100%", justifyContent: "center", marginTop: 14 }} onClick={() => setPickLooks(false)}>Concluir seleção</button>
        </Modal>
      )}
    </Modal>
  );
}

function WardrobeView({ wardrobe: raw, setWardrobe, photos, savePhotos, deletePhotos }) {
  const wardrobe = useMemo(() => normalizeWardrobe(raw), [raw]);
  const { pieces, albums, looks, days, stores } = wardrobe;
  const today = useToday();
  const [tab, setTab] = useState("armario");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [editing, setEditing] = useState(null); // "new" | peça
  const [viewingId, setViewingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [albumName, setAlbumName] = useState("");
  const [openAlbumId, setOpenAlbumId] = useState(null);
  const [albumPicking, setAlbumPicking] = useState(false);
  const [renamingAlbum, setRenamingAlbum] = useState(null);
  const [deletingAlbum, setDeletingAlbum] = useState(null);
  const [building, setBuilding] = useState(null); // "new" | look
  const [month, setMonth] = useState(() => { const [y, m] = today.split("-").map(Number); return { y, m: m - 1 }; });
  const [dayOpen, setDayOpen] = useState(null);
  const [importing, setImporting] = useState(null); // { done, total }
  const importInput = useRef(null);

  const save = (patch) => setWardrobe({ ...wardrobe, ...patch });
  // Importar arquivo de peças (ex.: vindas do Whering): fotos já prontas, peça por peça; repetidas são ignoradas.
  const importPieces = async (file) => {
    if (!file || importing) return;
    let incoming;
    try { incoming = parseWardrobeImport(await file.text()); } catch { notify("Esse arquivo não é uma importação do armário."); return; }
    const fresh = piecesToImport(wardrobe, incoming);
    if (!fresh.length) { notify("Todas as peças desse arquivo já estão no armário."); return; }
    const done = [];
    let failed = false;
    setImporting({ done: 0, total: fresh.length });
    for (const item of fresh) {
      const srcs = importPhotoSources(item);
      const ids = srcs.length ? await savePhotos(srcs) : [];
      if (ids === null) { failed = true; break; }
      const notes = String(item.sourceId || "").startsWith("whering:") ? stripWheringNotes(item.notes) : item.notes;
      done.push({ ...item, notes, id: uid(), photos: ids, createdAt: item.createdAt || new Date().toISOString() });
      setImporting({ done: done.length, total: fresh.length });
    }
    if (done.length) setWardrobe((current) => mergeImportedPieces(normalizeWardrobe(current), done));
    setImporting(null);
    const label = (n) => (n === 1 ? "1 peça importada" : `${n} peças importadas`);
    notify(failed ? `${label(done.length)}. Algumas não entraram — importe o arquivo de novo para completar.` : `${label(done.length)}.`);
  };
  const viewing = pieces.find((p) => p.id === viewingId) || null;
  const openAlbum = albums.find((a) => a.id === openAlbumId) || null;
  const favorites = pieces.filter((p) => p.favorite);
  const filterCount = Object.values(filters).reduce((n, list) => n + (list?.length || 0), 0);
  const shown = searchPieces(pieces, query, filters);
  const facets = facetOptions(pieces);

  const toggleFavorite = (piece) => save({ pieces: pieces.map((p) => (p.id === piece.id ? { ...p, favorite: !p.favorite } : p)) });
  const saveStores = (next, renames) => save({
    stores: next,
    pieces: Object.keys(renames).length ? pieces.map((p) => (renames[p.store] ? { ...p, store: renames[p.store] } : p)) : pieces,
  });
  const savePiece = async (form, pics, albumIds) => {
    const kept = pics.filter((p) => p.id).map((p) => p.id);
    const added = await savePhotos(pics.filter((p) => !p.id).map((p) => p.src));
    if (added === null) return; // falhou: a janela continua aberta
    const order = pics.map((p) => (p.id ? p.id : added.shift()));
    const removed = (editing !== "new" && editing ? editing.photos : []).filter((id) => !kept.includes(id));
    const piece = { ...normalizePiece(form), photos: order, id: form.id || uid(), createdAt: form.createdAt || new Date().toISOString() };
    const exists = pieces.some((p) => p.id === piece.id);
    setWardrobe({ ...wardrobe, pieces: exists ? pieces.map((p) => (p.id === piece.id ? piece : p)) : [piece, ...pieces],
      albums: albumIds ? setPieceAlbums(albums, piece.id, albumIds) : albums });
    if (removed.length) deletePhotos(removed);
    setEditing(null);
    if (exists) setViewingId(piece.id);
    notify(exists ? "Peça atualizada." : "Peça adicionada ao armário.");
  };
  const deletePiece = (piece) => {
    const { data, photoIds } = removePiece(wardrobe, piece.id);
    setWardrobe(data);
    deletePhotos(photoIds);
    setConfirmDelete(null); setViewingId(null);
    notify("Peça excluída.");
  };
  const createAlbum = () => {
    const name = albumName.trim();
    if (!name) return;
    save({ albums: [...albums, { id: uid(), name, pieceIds: [] }] });
    setAlbumName("");
  };
  const saveLook = (look) => {
    const item = { ...look, id: look.id || uid(), createdAt: look.createdAt || new Date().toISOString() };
    const exists = looks.some((l) => l.id === item.id);
    save({ looks: exists ? looks.map((l) => (l.id === item.id ? item : l)) : [item, ...looks] });
    setBuilding(null);
    notify(exists ? "Look atualizado." : "Look salvo.");
  };
  const saveDay = async (date, lookIds, pics) => {
    const before = days[date]?.photos || [];
    const kept = pics.filter((p) => p.id).map((p) => p.id);
    const added = await savePhotos(pics.filter((p) => !p.id).map((p) => p.src));
    if (added === null) return;
    setWardrobe(setDayEntry(wardrobe, date, { lookIds, photos: [...kept, ...added] }));
    const removed = before.filter((id) => !kept.includes(id));
    if (removed.length) deletePhotos(removed);
    setDayOpen(null);
  };

  const grid = monthGrid(month.y, month.m);
  const shiftMonth = (dir) => setMonth(({ y, m }) => { const d = new Date(y, m + dir, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const lookById = (id) => looks.find((l) => l.id === id);

  return (
    <div className="cr-wardrobe">
      <div className="cr-row" style={{ justifyContent: "space-between", flexWrap: "wrap", alignItems: "flex-start" }}>
        <div>
          <h1 className="cr-h1 cr-serif">Armário digital</h1>
          <p className="cr-sub">{pieces.length === 1 ? "1 peça" : `${pieces.length} peças`} · {favorites.length === 1 ? "1 favorita" : `${favorites.length} favoritas`}</p>
        </div>
        <div className="cr-ward-head-actions">
          <button type="button" className="cr-btn primary" onClick={() => setEditing("new")}><Plus size={14} /> Peça</button>
          <button type="button" className="cr-ward-import" disabled={!!importing} onClick={() => importInput.current?.click()} title="Importar peças de um arquivo">
            <Upload size={12} /> {importing ? `${importing.done}/${importing.total}` : "Importar"}
          </button>
          <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; importPieces(f); }} />
        </div>
      </div>
      <div className="cr-tabbar" role="tablist" aria-label="Seções do armário">
        {WARDROBE_TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`cr-tabbtn ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>
            <Icon size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />{label}
          </button>
        ))}
      </div>

      {tab === "armario" && (
        <>
          <div className="cr-row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            <div className="cr-ward-search">
              <Search size={15} aria-hidden="true" />
              <input className="cr-input" placeholder="Buscar blusa, linho, marca…" aria-label="Buscar no armário" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <button type="button" className={`cr-tabbtn ${showFilters || filterCount ? "active" : ""}`} aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
              {showFilters ? "Fechar filtros" : filterCount ? `Filtros (${filterCount})` : "Filtros"}
            </button>
          </div>
          {filterCount > 0 && (
            <div className="cr-ward-chips" style={{ marginBottom: 10 }}>
              {Object.entries(filters).flatMap(([facet, list]) => (list || []).map((value) => (
                <button key={facet + value} type="button" className="cr-ward-chip is-on" aria-label={`Tirar filtro ${value}`}
                  onClick={() => setFilters({ ...filters, [facet]: list.filter((x) => x !== value) })}>{value} <X size={12} /></button>
              )))}
              <button type="button" className="cr-btn ghost" onClick={() => setFilters({})}>Limpar filtros</button>
            </div>
          )}
          {showFilters && (
            <div className="cr-card" style={{ marginBottom: 14 }}>
              {pieces.length === 0 && <p className="cr-sub" style={{ margin: 0 }}>Os filtros aparecem quando houver peças cadastradas.</p>}
              {WARDROBE_FACETS.filter(([facet]) => facets[facet].length).map(([facet, label]) => (
                <div key={facet} className="cr-field">
                  <span className="cr-ward-label">{label}</span>
                  <WardrobeChips label={label} multiple swatches={facet === "color"} options={facets[facet]} value={filters[facet] || []} onChange={(list) => setFilters({ ...filters, [facet]: list })} />
                </div>
              ))}
            </div>
          )}
          {pieces.length === 0 ? (
            <p className="cr-empty">Seu armário está vazio. Comece cadastrando sua primeira peça.</p>
          ) : shown.length === 0 ? (
            <p className="cr-empty">Nenhuma peça com essa busca ou filtros.</p>
          ) : (
            <PieceGrid pieces={shown} photos={photos} onOpen={(p) => setViewingId(p.id)} onFavorite={toggleFavorite} onEdit={setEditing} onDelete={setConfirmDelete} />
          )}
          <button type="button" className="cr-btn primary cr-ward-wide" onClick={() => setEditing("new")}><Plus size={15} /> Adicionar peça</button>
        </>
      )}

      {tab === "categorias" && (
        <>
          <p className="cr-sub">Seu armário organizado por tipo de peça.</p>
          <div className="cr-ward-grid is-categories">
            {[...WARDROBE_CATEGORIES, ...facets.category.filter((c) => !WARDROBE_CATEGORIES.includes(c))].map((category) => {
              const list = pieces.filter((p) => p.category === category);
              return (
                <button key={category} type="button" className={`cr-ward-cat ${list.length ? "" : "is-empty"}`}
                  onClick={() => { setFilters({ category: [category] }); setQuery(""); setTab("armario"); }}>
                  <span className="cr-ward-cat-cover">{list[0] ? <PiecePhoto piece={list[0]} photos={photos} /> : <Shirt size={22} aria-hidden="true" />}</span>
                  <span className="cr-ward-card-title">{category}</span>
                  <span className="cr-ward-card-sub">{list.length}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === "albuns" && (
        <>
          <div className="cr-row" style={{ gap: 8, marginBottom: 14 }}>
            <input className="cr-input" placeholder="Nome do álbum" aria-label="Nome do álbum" value={albumName} onChange={(e) => setAlbumName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") createAlbum(); }} />
            <button type="button" className="cr-btn primary" disabled={!albumName.trim()} onClick={createAlbum}><Plus size={14} /> Criar</button>
          </div>
          {albums.length === 0 && <p className="cr-empty">Nenhum álbum. Crie um para juntar peças (viagem, trabalho, para doar…).</p>}
          <div className="cr-ward-grid">
            {albums.map((album) => {
              const list = album.pieceIds.map((id) => pieces.find((p) => p.id === id)).filter(Boolean);
              return (
                <button key={album.id} type="button" className="cr-ward-album" onClick={() => setOpenAlbumId(album.id)}>
                  <span className={`cr-ward-album-cover n${Math.min(list.length, 4)}`}>
                    {list.length ? list.slice(0, 4).map((p) => <PiecePhoto key={p.id} piece={p} photos={photos} />) : <span className="cr-ward-card-sub">VAZIO</span>}
                  </span>
                  <span className="cr-ward-card-title">{album.name}</span>
                  <span className="cr-ward-card-sub">{list.length === 1 ? "1 peça" : `${list.length} peças`}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === "calendario" && (
        <>
          <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
            <div className="cr-row" style={{ gap: 4 }}>
              <button type="button" className="cr-btn ghost" aria-label="Mês anterior" onClick={() => shiftMonth(-1)}><ChevronLeft size={16} /></button>
              <h2 className="cr-serif" style={{ margin: 0, fontSize: 20, minWidth: 150, textAlign: "center" }}>{MONTHS_PT[month.m]} {month.y}</h2>
              <button type="button" className="cr-btn ghost" aria-label="Próximo mês" onClick={() => shiftMonth(1)}><ChevronRight size={16} /></button>
            </div>
            <button type="button" className="cr-btn" onClick={() => { const [y, m] = today.split("-").map(Number); setMonth({ y, m: m - 1 }); }}>Hoje</button>
          </div>
          <div className="cr-ward-cal">
            {WEEKDAYS_SHORT.map((d) => <span key={d} className="cr-ward-cal-head">{d}</span>)}
            {grid.map(({ date, inMonth }) => {
              const entry = days[date];
              const look = entry && entry.lookIds.map(lookById).find(Boolean);
              const photo = entry && entry.photos.map((id) => photos[id]).find(Boolean);
              const count = entry ? entry.lookIds.filter(lookById).length + entry.photos.length : 0;
              return (
                <button key={date} type="button" className={`cr-ward-day ${inMonth ? "" : "is-out"} ${date === today ? "is-today" : ""}`}
                  aria-label={`${fmtDayLong(date)}${count ? `, ${count} ${count === 1 ? "registro" : "registros"}` : ""}`} onClick={() => setDayOpen(date)}>
                  <span className="cr-ward-day-num">{Number(date.slice(8))}</span>
                  {look ? <LookCanvas readOnly items={look.items} pieces={pieces} photos={photos} /> : photo ? <img src={photo} alt="" /> : null}
                  {count > 1 && <span className="cr-ward-day-more">+{count - 1}</span>}
                </button>
              );
            })}
          </div>
          <button type="button" className="cr-btn primary cr-ward-wide" onClick={() => setDayOpen(today)}><Plus size={15} /> Look de hoje</button>
        </>
      )}

      {tab === "looks" && (
        <>
          <div className="cr-row" style={{ justifyContent: "flex-end", marginBottom: 12 }}>
            <button type="button" className="cr-btn primary" onClick={() => setBuilding("new")}><Layers size={14} /> Montar look</button>
          </div>
          {looks.length === 0 && <p className="cr-empty">Nenhum look salvo.</p>}
          <div className="cr-ward-grid">
            {looks.map((look) => (
              <button key={look.id} type="button" className="cr-ward-look-card" onClick={() => setBuilding(look)}>
                <LookCanvas readOnly items={look.items} pieces={pieces} photos={photos} />
                <span className="cr-ward-card-title">{look.name || "Look"}</span>
                <span className="cr-ward-card-sub">{look.items.length === 1 ? "1 peça" : `${look.items.length} peças`}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "favoritos" && (
        <>
          <p className="cr-sub">{favorites.length === 1 ? "1 peça marcada" : `${favorites.length} peças marcadas`} com ♥</p>
          {favorites.length === 0 ? <p className="cr-empty">Toque no coração de uma peça para guardá-la aqui.</p>
            : <PieceGrid pieces={favorites} photos={photos} onOpen={(p) => setViewingId(p.id)} onFavorite={toggleFavorite} onEdit={setEditing} onDelete={setConfirmDelete} />}
        </>
      )}

      {editing && <PieceFormModal item={editing === "new" ? null : editing} stores={stores} photos={photos} albums={albums} onSave={savePiece} onSaveStores={saveStores} onClose={() => setEditing(null)} />}
      {viewing && !editing && (
        <PieceDetailModal piece={viewing} photos={photos} albums={albums} looks={looks} onFavorite={toggleFavorite}
          onEdit={() => setEditing(viewing)} onDelete={() => setConfirmDelete(viewing)} onClose={() => setViewingId(null)} />
      )}
      {confirmDelete && (
        <ConfirmModal title="Excluir peça" message={`Excluir esta peça${confirmDelete.store ? ` da ${confirmDelete.store}` : ""}? Ela sai também dos álbuns e dos looks.`}
          onConfirm={() => deletePiece(confirmDelete)} onCancel={() => setConfirmDelete(null)} />
      )}
      {openAlbum && (
        <Modal title={openAlbum.name} onClose={() => setOpenAlbumId(null)}>
          <div className="cr-row" style={{ flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
            <button type="button" className="cr-btn primary" onClick={() => setAlbumPicking(true)}><Plus size={14} /> Adicionar peças</button>
            <button type="button" className="cr-btn" onClick={() => setRenamingAlbum(openAlbum.name)}><Pencil size={14} /> Renomear</button>
            <button type="button" className="cr-btn danger" onClick={() => setDeletingAlbum(openAlbum)}><Trash2 size={14} /> Excluir</button>
          </div>
          {openAlbum.pieceIds.length === 0 && <p className="cr-empty">Este álbum ainda está vazio. Toque em Adicionar peças.</p>}
          <div className="cr-ward-grid">
            {openAlbum.pieceIds.map((id) => pieces.find((p) => p.id === id)).filter(Boolean).map((piece) => (
              <div key={piece.id} style={{ position: "relative" }}>
                <PieceCard piece={piece} photos={photos} onOpen={() => setViewingId(piece.id)} />
                <button type="button" className="cr-ward-fav" aria-label={`Tirar ${pieceTitle(piece)} do álbum`} title="Tirar do álbum"
                  onClick={() => save({ albums: albums.map((a) => (a.id === openAlbum.id ? { ...a, pieceIds: a.pieceIds.filter((x) => x !== piece.id) } : a)) })}><X size={15} /></button>
              </div>
            ))}
          </div>
          {albumPicking && <PiecePickerModal pieces={pieces} photos={photos} initial={openAlbum.pieceIds} onClose={() => setAlbumPicking(false)}
            elsewhereOf={(pieceId) => albumsWithPiece(albums, pieceId, openAlbum.id).map((a) => a.name)}
            onDone={(ids) => { save({ albums: albums.map((a) => (a.id === openAlbum.id ? { ...a, pieceIds: ids } : a)) }); setAlbumPicking(false); }} />}
          {renamingAlbum !== null && (
            <Modal size="small" title="Renomear álbum" onClose={() => setRenamingAlbum(null)}>
              <input className="cr-input" autoFocus aria-label="Nome do álbum" value={renamingAlbum} onChange={(e) => setRenamingAlbum(e.target.value)} />
              <div className="cr-row" style={{ justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
                <button type="button" className="cr-btn" onClick={() => setRenamingAlbum(null)}>Cancelar</button>
                <button type="button" className="cr-btn primary" disabled={!renamingAlbum.trim()}
                  onClick={() => { save({ albums: albums.map((a) => (a.id === openAlbum.id ? { ...a, name: renamingAlbum.trim() } : a)) }); setRenamingAlbum(null); }}>Salvar</button>
              </div>
            </Modal>
          )}
          {deletingAlbum && <ConfirmModal title="Excluir álbum" message={`Excluir o álbum "${deletingAlbum.name}"? As peças continuam no armário.`}
            onCancel={() => setDeletingAlbum(null)} onConfirm={() => { save({ albums: albums.filter((a) => a.id !== deletingAlbum.id) }); setDeletingAlbum(null); setOpenAlbumId(null); }} />}
        </Modal>
      )}
      {building && (
        <LookBuilderModal look={building === "new" ? null : building} pieces={pieces} photos={photos} onSave={saveLook} onClose={() => setBuilding(null)}
          onDelete={() => { setWardrobe(removeLook(wardrobe, building.id)); setBuilding(null); notify("Look excluído."); }} />
      )}
      {dayOpen && <DayModal key={dayOpen} date={dayOpen} entry={days[dayOpen]} looks={looks} pieces={pieces} photos={photos}
        onSave={(lookIds, pics) => saveDay(dayOpen, lookIds, pics)} onClose={() => setDayOpen(null)} />}
    </div>
  );
}

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "search", label: "Buscar", icon: SearchCheck },
  { id: "tasks", label: "Planejamento e Rotinas", icon: CalendarDays },
  { id: "habits", label: "Hábitos", icon: Repeat },
  { id: "finance", label: "Finanças", icon: Wallet },
  { id: "personaldev", label: "Desenvolvimento Pessoal", icon: Compass },
  { id: "study", label: "Estudos", icon: GraduationCap },
  { id: "beauty", label: "Procedimentos Estéticos", icon: Sparkles },
  { id: "selfcare", label: "Self-Care & Bem-estar", icon: Flame },
  { id: "wardrobe", label: "Armário digital", icon: Shirt },
  { id: "shopping", label: "Wishlist", icon: Wallet },
  { id: "hobbies", label: "Hobbies", icon: Sparkle },
  { id: "goals", label: "Metas", icon: Target },
  { id: "career", label: "Carreira", icon: Briefcase },
  { id: "vision", label: "Vision Board", icon: ImageIcon },
  { id: "apps", label: "Meus Apps", icon: Link2 },
  { id: "notes", label: "Notas", icon: NotebookPen },
  { id: "settings", label: "Configurações", icon: SettingsIcon },
];
const NAV_ORDER_VERSION = 1;

const TAB_ROUTES = {
  dashboard: "dashboard", search: "buscar", tasks: "planejamento", goals: "metas",
  habits: "habitos", finance: "financas", study: "estudos", career: "carreira",
  beauty: "procedimentos", selfcare: "bem-estar", hobbies: "hobbies",
  personaldev: "desenvolvimento-pessoal", shopping: "wishlist", notes: "notas",
  vision: "vision-board", apps: "apps", settings: "configuracoes",
  routines: "rotinas", house: "casa", journal: "diario", wardrobe: "armario",
};
const ROUTE_TABS = Object.fromEntries(Object.entries(TAB_ROUTES).map(([tab, route]) => [route, tab]));

function tabFromHash(hash) {
  let route = hash.replace(/^#\/?/, "");
  try { route = decodeURIComponent(route); } catch { /* Use the literal route if it is malformed. */ }
  if (route.startsWith("pagina-")) return `page:${route.slice("pagina-".length)}`;
  const careerLink = careerDeepLink(route);
  if (careerLink) {
    // Link direto (ex.: #/carreira/playbook/comunicacao): guarda a subaba que a Carreira deve abrir.
    try {
      localStorage.setItem("central:career-tab", careerLink.section);
      if (careerLink.playbookTab) localStorage.setItem("central:playbook-tab", careerLink.playbookTab);
    } catch { /* sem armazenamento local */ }
    return "career";
  }
  return ROUTE_TABS[route] || route || "dashboard";
}

function hashForTab(tab) {
  if (tab.startsWith("page:")) return `#/pagina-${encodeURIComponent(tab.slice(5))}`;
  return `#/${TAB_ROUTES[tab] || tab}`;
}

export default function App({ onSignOut }) {
  const [tab, setTabState] = useState(() => tabFromHash(window.location.hash));
  const setTab = useCallback((nextTab) => {
    setTabState(nextTab);
    const nextHash = hashForTab(nextTab);
    if (window.location.hash !== nextHash) window.history.pushState(null, "", nextHash);
  }, []);
  const [originTarget, setOriginTarget] = useState(null);
  const [careerLinkKey, setCareerLinkKey] = useState(0);
  // Atalho do Dashboard para Planejamento > Rotina > Treino semanal
  const [routinesView, setRoutinesView] = useState("");
  const openTraining = useCallback(() => { setRoutinesView("treino"); setTab("routines"); }, [setTab]);
  useEffect(() => { if (tab !== "routines" && routinesView) setRoutinesView(""); }, [tab, routinesView]);
  const clearOriginTarget = useCallback(() => setOriginTarget(null), []);
  const navigateToOrigin = useCallback((sourceRef) => {
    const sourceTabs = { shopping: "shopping", beauty: "beauty", hobbies: "hobbies", receiptSchedule: "finance", financeEdit: "finance" };
    const destination = sourceTabs[sourceRef.type];
    if (!destination) return;
    setOriginTarget(sourceRef);
    setTab(destination);
  }, [setTab]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [tasks, setTasksState] = useState([]);
  const [goals, setGoalsState] = useState([]);
  const [habits, setHabitsState] = useState([]);
  const [finance, setFinanceState] = useState([]);
  const [notes, setNotesState] = useState([]);
  const [areas, setAreasState] = useState([]);
  const [apps, setAppsState] = useState([]);
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [study, setStudyState] = useState([]);
  const [career, setCareerState] = useState([]);
  const [routines, setRoutinesState] = useState([]);
  const [beauty, setBeautyState] = useState([]);
  const [vision, setVisionState] = useState([]);
  const [journal, setJournalState] = useState([]);
  const [shopping, setShoppingState] = useState([]);
  const [house, setHouseState] = useState([]);
  const [hobbies, setHobbiesState] = useState([]);
  const [personaldev, setPersonaldevState] = useState([]);
  const [selfcare, setSelfcareState] = useState([]);
  const [accounts, setAccountsState] = useState([]);
  const [cards, setCardsState] = useState([]);
  const [pages, setPagesState] = useState([]);
  const [places, setPlacesState] = useState([]);
  const [investments, setInvestmentsState] = useState([]);
  const [studyAreas, setStudyAreasState] = useState([]);
  const [gcal, setGcalState] = useState({ calendars: [], updatedAt: "" });
  const [fitness, setFitnessState] = useState(() => normalizeFitness(null));
  const [fitnessMedia, setFitnessMediaState] = useState(() => normalizeFitnessMedia(null));
  const fitnessRef = useRef(fitness);
  const fitnessMediaRef = useRef(fitnessMedia);
  const [wardrobe, setWardrobeState] = useState(null);
  const [careerHub, setCareerHubState] = useState(null);
  const wardrobeRef = useRef(null);
  const [wardrobePhotos, setWardrobePhotosState] = useState({});
  const wardrobePhotosRef = useRef({});
  const [manager, setManager] = useState(null);
  const [navEdit, setNavEdit] = useState(false);
  const [pageModal, setPageModal] = useState(null);
  const [confirmPage, setConfirmPage] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMore, setMobileMore] = useState(false);

  const loadAllData = useCallback(async () => {
    setLoadError("");
    try {
      const withTimeout = (promise, _fallback, ms = 15000) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("A leitura dos dados demorou demais. Verifique sua conexão e tente novamente.")), ms);
        Promise.resolve(promise).then(
          (value) => { clearTimeout(timer); resolve(value); },
          (error) => { clearTimeout(timer); reject(error); }
        );
      });

      await reloadUserData();
      const [tk, gl, hb, fn, nt, ar, ap, st, sd, cr, rt, bt, vs, jr, sh, hs, hby, scr, acc, crd, pdv, structureFlag, procWishlistFlag, personaldevFlag, dashLayoutV2Flag, beautyObjFlag, beautyProdFlag, beautyHistFlag, pgs, plc, inv, sar, notesGoneFlag, gcalSaved, fitnessSaved, fitnessMediaSaved, wardrobeSaved, careerHubSaved, agendaFlag, shoppingListFlag, giftsFlag, fitnessGoalsFlag] = await Promise.all([
        withTimeout(storageGet(KEYS.tasks, DEFAULT_TASKS), DEFAULT_TASKS),
        withTimeout(storageGet(KEYS.goals, DEFAULT_GOALS), DEFAULT_GOALS),
        withTimeout(storageGet(KEYS.habits, DEFAULT_HABITS), DEFAULT_HABITS),
        withTimeout(storageGet(KEYS.finance, DEFAULT_FINANCE), DEFAULT_FINANCE),
        withTimeout(storageGet(KEYS.notes, DEFAULT_NOTES), DEFAULT_NOTES),
        withTimeout(storageGet(KEYS.areas, DEFAULT_AREAS), DEFAULT_AREAS),
        withTimeout(storageGet(KEYS.apps, DEFAULT_APPS), DEFAULT_APPS),
        withTimeout(storageGet(KEYS.settings, DEFAULT_SETTINGS), DEFAULT_SETTINGS),
        withTimeout(storageGet(KEYS.study, DEFAULT_STUDY), DEFAULT_STUDY),
        withTimeout(storageGet(KEYS.career, DEFAULT_CAREER), DEFAULT_CAREER),
        withTimeout(storageGet(KEYS.routines, DEFAULT_ROUTINES), DEFAULT_ROUTINES),
        withTimeout(storageGet(KEYS.beauty, DEFAULT_BEAUTY), DEFAULT_BEAUTY),
        withTimeout(storageGet(KEYS.vision, DEFAULT_VISION), DEFAULT_VISION),
        withTimeout(storageGet(KEYS.journal, DEFAULT_JOURNAL), DEFAULT_JOURNAL),
        withTimeout(storageGet(KEYS.shopping, DEFAULT_SHOPPING), DEFAULT_SHOPPING),
        withTimeout(storageGet(KEYS.house, DEFAULT_HOUSE), DEFAULT_HOUSE),
        withTimeout(storageGet(KEYS.hobbies, DEFAULT_HOBBIES), DEFAULT_HOBBIES),
        withTimeout(storageGet(KEYS.selfcare, DEFAULT_SELFCARE), DEFAULT_SELFCARE),
        withTimeout(storageGet(KEYS.accounts, DEFAULT_ACCOUNTS), DEFAULT_ACCOUNTS),
        withTimeout(storageGet(KEYS.cards, DEFAULT_CARDS), DEFAULT_CARDS),
        withTimeout(storageGet(KEYS.personaldev, DEFAULT_PERSONALDEV), DEFAULT_PERSONALDEV),
        withTimeout(storageGet(STRUCTURE_MIGRATION_FLAG_KEY, false), false),
        withTimeout(storageGet(PROC_WISHLIST_MIGRATION_FLAG_KEY, false), false),
        withTimeout(storageGet(PERSONALDEV_MIGRATION_FLAG_KEY, false), false),
        withTimeout(storageGet(DASHBOARD_LAYOUT_V2_FLAG_KEY, false), false),
        withTimeout(storageGet(BEAUTY_OBJECTIVES_MIGRATION_FLAG_KEY, false), false),
        withTimeout(storageGet(BEAUTY_PRODUCTS_MIGRATION_FLAG_KEY, false), false),
        withTimeout(storageGet(BEAUTY_HISTORY_FORMAT_FLAG_KEY, false), false),
        withTimeout(storageGet(KEYS.pages, []), []),
        withTimeout(storageGet(KEYS.places, []), []),
        withTimeout(storageGet(KEYS.investments, []), []),
        withTimeout(storageGet(KEYS.studyareas, []), []),
        withTimeout(storageGet(NOTES_PAGE_REMOVED_FLAG_KEY, false), false),
        withTimeout(storageGet(KEYS.gcal, null), null),
        withTimeout(storageGet(KEYS.fitness, null), null),
        withTimeout(storageGet(KEYS.fitnessMedia, null), null),
        withTimeout(storageGet(KEYS.wardrobe, null), null),
        withTimeout(storageGet(KEYS.careerHub, null), null),
        withTimeout(storageGet(AGENDA_IMPORT_FLAG_KEY, false), false),
        withTimeout(storageGet(SHOPPING_LIST_FLAG_KEY, false), false),
        withTimeout(storageGet(GIFTS_SEED_FLAG_KEY, false), false),
        withTimeout(storageGet(FITNESS_GOALS_FLAG_KEY, false), false),
      ]);
      let finalTasks = tk, finalGoals = gl, finalRoutines = rt, finalStudy = sd, finalShopping = sh, finalVision = vs;
      let finalHabits = hb, finalBeauty = bt, finalNotes = nt, finalApps = ap;
      let finalHobbies = hby, finalSelfcare = scr, finalPersonaldev = pdv;

      // A partir daqui, qualquer gravação de fundo é "dispara e esquece":
      // nunca bloqueia a tela, mesmo se o armazenamento estiver lento.
      const bg = (p) => { Promise.resolve(p).catch((error) => console.error("Falha ao salvar dados de inicialização", error)); };

      // Reorganização estrutural: tira Hobbies / Análise facial-corporal / Atividades relaxantes de Notas
      if (!structureFlag) {
        const migrated = runStructureMigration(finalNotes, finalHobbies, finalSelfcare);
        finalNotes = migrated.notes; finalHobbies = migrated.hobbies; finalSelfcare = migrated.selfcare;
        bg(storageSet(KEYS.notes, finalNotes)); bg(storageSet(KEYS.hobbies, finalHobbies)); bg(storageSet(KEYS.selfcare, finalSelfcare));
        bg(storageSet(STRUCTURE_MIGRATION_FLAG_KEY, true));
      }
      // Move produtos/rotina de Procedimentos Estéticos para a Wishlist
      if (!procWishlistFlag) {
        const movedProc = migrateBeautyToWishlist(finalBeauty, finalShopping);
        finalBeauty = movedProc.beauty; finalShopping = movedProc.shopping;
        bg(storageSet(KEYS.beauty, finalBeauty)); bg(storageSet(KEYS.shopping, finalShopping));
        bg(storageSet(PROC_WISHLIST_MIGRATION_FLAG_KEY, true));
      }
      // Move a Roda da Vida (autoavaliação) de Metas para a nova aba Desenvolvimento Pessoal
      if (!personaldevFlag) {
        const movedDev = migrateWheelOfLifeToPersonalDev(finalGoals, finalPersonaldev);
        finalGoals = movedDev.goals; finalPersonaldev = movedDev.personaldev;
        bg(storageSet(KEYS.goals, finalGoals)); bg(storageSet(KEYS.personaldev, finalPersonaldev));
        bg(storageSet(PERSONALDEV_MIGRATION_FLAG_KEY, true));
      }
      // Garante que widgets novos do dashboard (ex: Roda da Vida, Gráfico de Finanças)
      // apareçam também pra quem já tinha uma lista de widgets salva antes deles existirem.
      let finalSettings = st;
      let reconciled = reconcileWidgets(st.dashboardWidgets);
      // Ajuste pedido: some Hábitos/Distribuição do dashboard por padrão (continuam
      // disponíveis pra ligar de novo em Configurações, só não vêm mais visíveis).
      if (!dashLayoutV2Flag) {
        reconciled = reconciled.map((w) => (w.id === "habits" || w.id === "distribution") ? { ...w, visible: false } : w);
        bg(storageSet(DASHBOARD_LAYOUT_V2_FLAG_KEY, true));
      }
      if (!st.dashboardOrderV7) {
        reconciled = applyDashboardOrderV7(reconciled);
      }
      if (reconciled !== st.dashboardWidgets || !st.dashboardOrderV7) {
        finalSettings = { ...st, dashboardWidgets: reconciled, dashboardOrderV7: true };
        bg(storageSet(KEYS.settings, finalSettings));
      }
      // Atualiza pro novo tema de cores (vermelho/preto/off-white), só pra quem
      // ainda estava com algum tema padrão anterior — não sobrescreve quem já personalizou.
      const OLD_DEFAULT_THEMES = [
        { clay: "#C9A57E", rose: "#D9A79A", sage: "#97A587" }, // tema original (dourado/rosa/sálvia)
        { clay: "#810100", rose: "#630000", sage: "#480001" }, // primeira tentativa vermelha
      ];
      const currentTheme = finalSettings.theme || {};
      const stillOnOldDefault = OLD_DEFAULT_THEMES.some((t) =>
        currentTheme.clay === t.clay && currentTheme.rose === t.rose && currentTheme.sage === t.sage);
      if (!currentTheme.clay || stillOnOldDefault) {
        finalSettings = { ...finalSettings, theme: DEFAULT_SETTINGS.theme };
        bg(storageSet(KEYS.settings, finalSettings));
      }
      // Tira os "objetivos" de Procedimentos Estéticos e coloca em Self-Care & Bem-estar
      if (!beautyObjFlag) {
        const movedObj = migrateBeautyObjectivesToSelfcare(finalBeauty, finalSelfcare);
        finalBeauty = movedObj.beauty; finalSelfcare = movedObj.selfcare;
        bg(storageSet(KEYS.beauty, finalBeauty)); bg(storageSet(KEYS.selfcare, finalSelfcare));
        bg(storageSet(BEAUTY_OBJECTIVES_MIGRATION_FLAG_KEY, true));
      }
      // Tira produtos (creme, blush, protetor solar etc.) de Procedimentos Estéticos,
      // manda pra Wishlist — Procedimentos Estéticos passa a ter só procedimento de verdade.
      if (!beautyProdFlag) {
        const movedProd = migrateNamedProductsToWishlist(finalBeauty, finalShopping);
        finalBeauty = movedProd.beauty; finalShopping = movedProd.shopping;
        bg(storageSet(KEYS.beauty, finalBeauty)); bg(storageSet(KEYS.shopping, finalShopping));
        bg(storageSet(BEAUTY_PRODUCTS_MIGRATION_FLAG_KEY, true));
      }
      // Converte procedimentos pro novo formato com histórico de realizações e frequência em dias
      if (!beautyHistFlag) {
        finalBeauty = migrateBeautyToHistoryFormat(finalBeauty);
        bg(storageSet(KEYS.beauty, finalBeauty));
        bg(storageSet(BEAUTY_HISTORY_FORMAT_FLAG_KEY, true));
      }
      // Autolimpeza: produtos e objetivos que voltarem para Procedimentos Estéticos
      // (por exemplo, numa reimportação do Notion) vão para Wishlist e Self-Care.
      {
        const rr = rerouteBeautyItems(finalBeauty, finalShopping, finalSelfcare);
        const formatted = migrateBeautyToHistoryFormat(rr.beauty);
        const formatChanged = formatted.some((b, i) => b !== rr.beauty[i]);
        if (rr.changed || formatChanged) {
          finalBeauty = formatted; finalShopping = rr.shopping; finalSelfcare = rr.selfcare;
          bg(storageSet(KEYS.beauty, finalBeauty)); bg(storageSet(KEYS.shopping, finalShopping)); bg(storageSet(KEYS.selfcare, finalSelfcare));
        }
      }
      // Procedimentos: "Recorrentes" virou o botão de recorrência
      finalBeauty = (() => { const n = normalizeProcedureStatuses(finalBeauty); if (n !== finalBeauty) bg(storageSet(KEYS.beauty, n)); return n; })();
      // Exemplos de demonstração não existem mais: tira o que sobrou e nunca recria
      let finalFinance = fn, finalCareer = cr, finalJournal = jr, finalHouse = hs;
      {
        const dropDemo = (arr, key) => { const out = (arr || []).filter((x) => !x.demo); if (out.length !== (arr || []).length) bg(storageSet(key, out)); return out; };
        finalTasks = dropDemo(finalTasks, KEYS.tasks); finalGoals = dropDemo(finalGoals, KEYS.goals); finalHabits = dropDemo(finalHabits, KEYS.habits);
        finalFinance = dropDemo(finalFinance, KEYS.finance); finalNotes = dropDemo(finalNotes, KEYS.notes); finalStudy = dropDemo(finalStudy, KEYS.study);
        finalCareer = dropDemo(finalCareer, KEYS.career); finalRoutines = dropDemo(finalRoutines, KEYS.routines); finalBeauty = dropDemo(finalBeauty, KEYS.beauty);
        finalVision = dropDemo(finalVision, KEYS.vision); finalJournal = dropDemo(finalJournal, KEYS.journal); finalShopping = dropDemo(finalShopping, KEYS.shopping);
        finalHouse = dropDemo(finalHouse, KEYS.house);
      }
      // Agenda completa da semana (v3: segundo cérebro 1h nos dias úteis, leitura só no fim de semana):
      // troca uma vez as rotinas da agenda em Planejamento > Rotinas, sem mexer nas outras
      if (!agendaFlag) {
        const ag = updateAgendaRoutines(finalRoutines);
        if (ag.changed) { finalRoutines = ag.routines; bg(storageSet(KEYS.routines, finalRoutines)); }
        bg(storageSet(AGENDA_IMPORT_FLAG_KEY, true));
      }
      // Lista de compras (dez/2026): entra uma vez na Wishlist, sem repetir nomes que já existem
      if (!shoppingListFlag) {
        const sl = addShoppingList(finalShopping);
        if (sl.added) { finalShopping = sl.shopping; bg(storageSet(KEYS.shopping, finalShopping)); }
        bg(storageSet(SHOPPING_LIST_FLAG_KEY, true));
      }
      // Estudos: cada assunto vira uma área e os cursos ficam dentro dela
      let finalStudyAreas = sar || [];
      { const ms = migrateStudyToAreas(finalStudy, finalStudyAreas);
        if (ms.changed) { finalStudy = ms.study; finalStudyAreas = ms.areas; bg(storageSet(KEYS.study, finalStudy)); bg(storageSet(KEYS.studyareas, finalStudyAreas)); } }
      { const ns = migrateSelfcareContent(normalizeSelfcareStatus(finalSelfcare));
        if (ns !== finalSelfcare) { finalSelfcare = ns; bg(storageSet(KEYS.selfcare, finalSelfcare)); } }
      // A página Notas foi excluída a pedido (os dados ficam guardados e podem voltar em Configurações)
      if (!notesGoneFlag) {
        finalSettings = { ...finalSettings, deletedPages: Array.from(new Set([...(finalSettings.deletedPages || []), "notes"])) };
        bg(storageSet(KEYS.settings, finalSettings)); bg(storageSet(NOTES_PAGE_REMOVED_FLAG_KEY, true));
      }
      // Opções repetidas nas listas (ex.: dois "Previsto"): une em uma só e move os itens para a principal.
      // Em Status dos lançamentos, um status criado à mão com o nome de um do sistema passa a ser o do sistema.
      {
        const colls = { goals: finalGoals, beauty: finalBeauty, selfcare: finalSelfcare, hobbies: finalHobbies, career: finalCareer,
          study: finalStudy, tasks: finalTasks, shopping: finalShopping, habits: finalHabits, finance: finalFinance };
        const dirty = new Set();
        const savedLists = { ...(finalSettings.lists || {}) };
        const report = [];
        let listsChanged = false;
        Object.keys(LIST_REGISTRY).forEach((key) => {
          const reg = LIST_REGISTRY[key];
          if (reg.kind === "strings" || !Array.isArray(savedLists[key])) return;
          const unified = unifyListOptions(savedLists[key], reg.defaults || [], { alignSystem: key === "financeStatus" });
          if (unified.options === savedLists[key]) return;
          savedLists[key] = unified.options;
          listsChanged = true;
          unified.merged.forEach((group) => {
            const map = Object.fromEntries(group.from.map((id) => [id, group.to]));
            let moved = 0;
            (reg.usedBy || []).forEach(([coll, field, pred]) => {
              const r = remapField(colls[coll], field, map, pred);
              if (r.moved) { colls[coll] = r.items; dirty.add(coll); moved += r.moved; }
            });
            if (key === "financeStatus") {
              // status escolhido na ficha financeira dos procedimentos
              const r = remapField(colls.beauty, "financeSettings.status", map);
              if (r.moved) { colls.beauty = r.items; dirty.add("beauty"); moved += r.moved; }
            }
            report.push({ list: reg.label, name: group.name, removed: group.from.length, moved });
          });
        });
        if (listsChanged) {
          ({ goals: finalGoals, beauty: finalBeauty, selfcare: finalSelfcare, hobbies: finalHobbies, career: finalCareer,
            study: finalStudy, tasks: finalTasks, shopping: finalShopping, habits: finalHabits, finance: finalFinance } = colls);
          dirty.forEach((coll) => bg(storageSet(KEYS[coll], colls[coll])));
          finalSettings = { ...finalSettings, lists: savedLists,
            ...(report.length ? { listUnifyReport: { items: [...((finalSettings.listUnifyReport || {}).items || []), ...report], at: todayStr(), dismissed: false } } : {}) };
          bg(storageSet(KEYS.settings, finalSettings));
        }
      }
      // Valores que já existem nos dados entram nas listas editáveis, assim nada some da tela
      { const rs = reconcileLists(finalSettings, { goals: finalGoals, beauty: finalBeauty, selfcare: finalSelfcare, hobbies: finalHobbies, career: finalCareer, study: finalStudy, tasks: finalTasks, shopping: finalShopping, habits: finalHabits });
        if (rs !== finalSettings) { finalSettings = rs; bg(storageSet(KEYS.settings, finalSettings)); } }
      // Categorias sugeridas para os procedimentos: entram uma vez só, sem apagar as que já existem
      if (!finalSettings.procCategorySeedV1) {
        const current = Array.isArray(finalSettings.procCategories) ? finalSettings.procCategories : LIST_REGISTRY.procCategory.defaults.map((item) => item.name);
        const add = ["Rosto", "Corpo", "Cabelo", "Mãos e pés", "Outros"].filter((name) => !current.some((item) => String(item).toLowerCase() === name.toLowerCase()));
        finalSettings = { ...finalSettings, procCategories: [...current, ...add], procCategorySeedV1: true };
        bg(storageSet(KEYS.settings, finalSettings));
      }
      // Revisão dos alertas de procedimentos: lista os cards que mostravam alerta mesmo com sessão marcada
      // (ou com status "nunca mais"/pausado). Roda uma vez; nada nos cards é alterado, só a regra do alerta.
      if (!finalSettings.procAlertReviewV1Done) {
        const fixed = (finalBeauty || []).filter((b) => !b.archived && procedureHadImproperAlert(b))
          .map((b) => ({ name: b.name || "Procedimento", reason: procedureHasFutureSession(b, todayStr()) ? "já tinha sessão marcada" : "status nunca mais/pausado" }));
        finalSettings = { ...finalSettings, procAlertReviewV1Done: true,
          procAlertReview: { fixed, relinked: [], at: todayStr(), dismissed: fixed.length === 0 } };
        bg(storageSet(KEYS.settings, finalSettings));
      }
      // Dá um status editável às tarefas antigas sem alterar seu estado de conclusão.
      { const statuses = Array.isArray(finalSettings.lists?.taskStatus) ? finalSettings.lists.taskStatus : LIST_REGISTRY.taskStatus.defaults;
        let changed = false;
        finalTasks = finalTasks.map((task) => {
          if (typeof task.status === "string") return task;
          const status = statuses.find((item) => !!item.closed === !!task.done) || statuses[0];
          if (!status) return task;
          changed = true;
          return { ...task, status: status.id };
        });
        if (changed) bg(storageSet(KEYS.tasks, finalTasks)); }
      // Google Agenda: converte o formato antigo (uma agenda) para a lista de agendas
      setGcalState(normalizeGcal(gcalSaved));
      // Objetivos do Treino semanal (dez/2026): entram uma vez, sem repetir os que já existem
      let finalFitness = normalizeFitness(fitnessSaved);
      if (!fitnessGoalsFlag) {
        const fg = addFitnessGoals(finalFitness.goals);
        if (fg.added) { finalFitness = { ...finalFitness, goals: fg.goals }; bg(storageSet(KEYS.fitness, finalFitness)); }
        bg(storageSet(FITNESS_GOALS_FLAG_KEY, true));
      }
      setFitnessState(finalFitness); fitnessRef.current = finalFitness;
      setFitnessMediaState(normalizeFitnessMedia(fitnessMediaSaved)); fitnessMediaRef.current = normalizeFitnessMedia(fitnessMediaSaved);
      { let w = normalizeWardrobe(wardrobeSaved);
        let wardrobeValue = wardrobeSaved;
        // Peças vindas do Whering: tira (uma vez) a segunda foto, que veio com fundo preto; só apaga depois de salvar.
        // e tira dos comentários as linhas de ocasiões/estilo que a importação escreveu.
        if ((!w.wheringOriginalsRemoved || !w.wheringNotesCleaned) && w.pieces.some((p) => String(p.sourceId || "").startsWith("whering:"))) {
          const cleaned = dropWheringOriginals(w);
          cleaned.data = cleanWheringNotes(cleaned.data);
          if (await storageSet(KEYS.wardrobe, cleaned.data) !== false) {
            w = cleaned.data; wardrobeValue = cleaned.data;
            cleaned.photoIds.forEach((id) => { Promise.resolve(storageDelete(WARDROBE_PHOTO_KEY(id))).catch((error) => console.error("Falha ao apagar foto do armário", error)); });
          }
        }
        const ids = Array.from(new Set(referencedPhotoIds(w)));
        const srcs = await Promise.all(ids.map((id) => withTimeout(storageGet(WARDROBE_PHOTO_KEY(id), null), null)));
        const map = {}; ids.forEach((id, i) => { if (srcs[i]) map[id] = srcs[i]; });
        wardrobeRef.current = wardrobeValue; setWardrobeState(wardrobeValue);
        wardrobePhotosRef.current = map; setWardrobePhotosState(map); }
      setStudyAreasState(finalStudyAreas);
      let finalPages = pgs || [];
      // Presentes (dez/2026): entram uma vez na seção "Ele" da Wishlist; a página "Ele" criada por engano sai
      if (!giftsFlag) {
        const gm = moveGiftsToWishlist({ pages: finalPages, shopping: finalShopping, settings: finalSettings, sections: wishlistSectionsAll(finalSettings), newSectionId: uid() });
        if (gm.changedPages) { finalPages = gm.pages; bg(storageSet(KEYS.pages, finalPages)); }
        if (gm.changedShopping) { finalShopping = gm.shopping; bg(storageSet(KEYS.shopping, finalShopping)); }
        if (gm.changedSettings) { finalSettings = gm.settings; bg(storageSet(KEYS.settings, finalSettings)); }
        bg(storageSet(GIFTS_SEED_FLAG_KEY, true));
      }
      setPagesState(finalPages); setPlacesState(plc || []); setInvestmentsState(inv || []);
      setTasksState(finalTasks); setGoalsState(finalGoals); setHabitsState(finalHabits); setFinanceState(finalFinance);
      setNotesState(finalNotes); setAreasState(ar); setAppsState(finalApps); setSettingsState(finalSettings);
      setStudyState(finalStudy); setCareerState(finalCareer); setCareerHubState(careerHubSaved); setRoutinesState(finalRoutines); setBeautyState(finalBeauty);
      setVisionState(finalVision); setJournalState(finalJournal); setShoppingState(finalShopping); setHouseState(finalHouse);
      setHobbiesState(finalHobbies); setSelfcareState(finalSelfcare);
      setAccountsState(acc); setCardsState(crd);
      setPersonaldevState(finalPersonaldev);
      } catch (e) {
        console.error("Erro ao carregar dados do Supabase.", e);
        const errorMessage = e && typeof e === "object" && typeof e.message === "string"
          ? [e.message, e.code && `Código: ${e.code}`, e.details, e.hint].filter(Boolean).join(" ")
          : e instanceof Error ? e.message : "Não foi possível carregar seus dados.";
        setLoadError(errorMessage);
      } finally {
        setLoaded(true);
      }
  }, []);

  useEffect(() => { loadAllData(); }, [loadAllData]);

  useEffect(() => {
    const onHashChange = () => {
      setTabState(tabFromHash(window.location.hash));
      if (/^#\/?carreira\/./.test(window.location.hash)) setCareerLinkKey((k) => k + 1);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const deleted = settings.deletedPages || [];
    const builtinPageExists = NAV.some((item) => item.id === tab && !deleted.includes(tab));
    const customPageExists = tab.startsWith("page:")
      && pages.some((page) => `page:${page.id}` === tab);
    if (!builtinPageExists && !customPageExists && !["routines", "house", "journal"].includes(tab)) {
      setTab("dashboard");
    }
  }, [loaded, pages, settings.deletedPages, setTab, tab]);

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  }, [loadAllData]);

  const setTasks = useCallback((v) => { setTasksState(v); return storageSet(KEYS.tasks, v); }, []);
  const setGoals = useCallback((v) => { setGoalsState(v); return storageSet(KEYS.goals, v); }, []);
  const setHabits = useCallback((v) => { setHabitsState(v); return storageSet(KEYS.habits, v); }, []);
  const setFinance = useCallback((v) => { setFinanceState(v); return storageSet(KEYS.finance, v); }, []);
  const setNotes = useCallback((v) => { setNotesState(v); return storageSet(KEYS.notes, v); }, []);
  const setAreas = useCallback((v) => { setAreasState(v); return storageSet(KEYS.areas, v); }, []);
  const setApps = useCallback((v) => { setAppsState(v); return storageSet(KEYS.apps, v); }, []);
  const setSettings = useCallback((v) => { settingsRef.current = v; setSettingsState(v); return storageSet(KEYS.settings, v); }, []);
  useEffect(() => {
    if (!loaded || settings.navigationOrderVersion === NAV_ORDER_VERSION) return;
    const orderedPages = NAV.filter((item) => item.id !== "settings" && !(settings.deletedPages || []).includes(item.id)).map((item) => item.id);
    orderedPages.push(...pages.map((page) => `page:${page.id}`));
    setSettings({ ...settings, pageOrder: orderedPages, navigationOrderVersion: NAV_ORDER_VERSION, wardrobeNavPlaced: true });
  }, [loaded, pages, settings, setSettings]);
  // Uma vez: Armário digital logo abaixo de Self-Care, e Wishlist logo abaixo do Armário (o resto da sua ordem fica igual).
  useEffect(() => {
    if (!loaded || settings.navigationOrderVersion !== NAV_ORDER_VERSION || settings.wardrobeNavPlaced) return;
    const order = settings.pageOrder || [];
    const deleted = settings.deletedPages || [];
    const ids = ["wardrobe", "shopping"].filter((id) => !deleted.includes(id));
    setSettings({ ...settings, pageOrder: placeAfter(order, "selfcare", ids), wardrobeNavPlaced: true });
  }, [loaded, settings, setSettings]);
  const setStudy = useCallback((v) => { setStudyState(v); return storageSet(KEYS.study, v); }, []);
  const setCareerHub = useCallback((v) => { setCareerHubState(v); return v === null ? storageDelete(KEYS.careerHub) : storageSet(KEYS.careerHub, v); }, []);
  const setCareer = useCallback((v) => { setCareerState(v); return storageSet(KEYS.career, v); }, []);
  const setRoutines = useCallback((v) => { setRoutinesState(v); return storageSet(KEYS.routines, v); }, []);
  const setBeauty = useCallback((v) => { setBeautyState(v); return storageSet(KEYS.beauty, v); }, []);
  const setVision = useCallback((v) => { setVisionState(v); return storageSet(KEYS.vision, v); }, []);
  const setJournal = useCallback((v) => { setJournalState(v); return storageSet(KEYS.journal, v); }, []);
  const setShopping = useCallback((v) => { setShoppingState(v); return storageSet(KEYS.shopping, v); }, []);
  const setHouse = useCallback((v) => { setHouseState(v); return storageSet(KEYS.house, v); }, []);
  const setHobbies = useCallback((v) => { setHobbiesState(v); return storageSet(KEYS.hobbies, v); }, []);
  const setPersonaldev = useCallback((v) => { setPersonaldevState(v); return storageSet(KEYS.personaldev, v); }, []);
  const setSelfcare = useCallback((v) => { setSelfcareState(v); return storageSet(KEYS.selfcare, v); }, []);
  const setAccounts = useCallback((v) => { setAccountsState(v); return storageSet(KEYS.accounts, v); }, []);
  const setCards = useCallback((v) => { setCardsState(v); return storageSet(KEYS.cards, v); }, []);
  const setGcal = useCallback((v) => { setGcalState(v); return storageSet(KEYS.gcal, v); }, []);
  // Treino semanal: aceita valor ou função (várias mudanças seguidas não se perdem)
  const setFitness = useCallback((v) => {
    const next = typeof v === "function" ? v(fitnessRef.current) : v;
    fitnessRef.current = next; setFitnessState(next); return storageSet(KEYS.fitness, next);
  }, []);
  const setWardrobe = useCallback((v) => {
    const next = typeof v === "function" ? v(wardrobeRef.current) : v;
    wardrobeRef.current = next; setWardrobeState(next); return storageSet(KEYS.wardrobe, next);
  }, []);
  // Guarda fotos novas (uma por registro) e devolve os ids; null se alguma não salvou (nada fica pela metade na peça).
  const saveWardrobePhotos = useCallback(async (srcs) => {
    const entries = srcs.map((src) => [uid() + uid(), src]);
    const results = await Promise.all(entries.map(([id, src]) => storageSet(WARDROBE_PHOTO_KEY(id), src)));
    if (results.some((ok) => ok === false)) { notify("Não consegui salvar uma das fotos. Tente de novo."); return null; }
    const next = { ...wardrobePhotosRef.current };
    entries.forEach(([id, src]) => { next[id] = src; });
    wardrobePhotosRef.current = next; setWardrobePhotosState(next);
    return entries.map(([id]) => id);
  }, []);
  const deleteWardrobePhotos = useCallback((ids) => {
    if (!ids.length) return;
    const next = { ...wardrobePhotosRef.current };
    ids.forEach((id) => { delete next[id]; Promise.resolve(storageDelete(WARDROBE_PHOTO_KEY(id))).catch((error) => console.error("Falha ao apagar foto do armário", error)); });
    wardrobePhotosRef.current = next; setWardrobePhotosState(next);
  }, []);
  const setFitnessMedia = useCallback((v) => {
    const next = typeof v === "function" ? v(fitnessMediaRef.current) : v;
    fitnessMediaRef.current = next; setFitnessMediaState(next); return storageSet(KEYS.fitnessMedia, next);
  }, []);
  // Atualiza as agendas ao abrir, ao voltar para o app e a cada 5 minutos com o app aberto
  // (eventos criados por fora — integrações, agentes, outro aparelho — aparecem sem recarregar).
  const gcalRef = useRef(gcal);
  gcalRef.current = gcal;
  const calendarRefreshState = useRef({ lastAt: 0, running: false, notified: false });
  const hasRefreshableCalendar = gcal.calendars.some(canRefreshCalendar);
  useEffect(() => {
    if (!loaded || !hasRefreshableCalendar) return undefined;
    const state = calendarRefreshState.current;
    const refresh = async () => {
      if (state.running || !calendarRefreshDue(state.lastAt, Date.now())) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      state.running = true; state.lastAt = Date.now();
      try {
        const before = gcalRef.current;
        const next = await refreshAllCalendars(before);
        // agenda adicionada/removida enquanto buscava: mantém o que a pessoa fez e só troca os eventos
        const current = gcalRef.current;
        const byId = new Map(next.calendars.map((c) => [c.id, c]));
        const merged = current === before ? next : { ...current, calendars: current.calendars.map((c) => byId.get(c.id) || c), updatedAt: next.updatedAt };
        const saved = await setGcal(merged);
        if (saved === false) throw new Error("As agendas foram atualizadas, mas não foi possível salvar a cópia. Confira a conexão.");
        const failed = merged.calendars.filter((c) => c.lastError).length;
        if (failed && !state.notified) { state.notified = true; notify(`${failed} agenda(s) não atualizaram. Abra "Gerenciar agendas" para ver o motivo.`); }
        if (!failed) state.notified = false;
      } catch (error) {
        if (!state.notified) { state.notified = true; notify(error instanceof Error ? error.message : "Não foi possível atualizar as agendas."); }
      } finally {
        state.running = false;
      }
    };
    void refresh();
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    const timer = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, CALENDAR_REFRESH_EVERY_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
      clearInterval(timer);
    };
  }, [loaded, hasRefreshableCalendar, setGcal]);
  // Google Agenda → Procedimentos estéticos: eventos "Self care" viram sessões agendadas nos cards.
  useEffect(() => {
    if (!loaded) return;
    const relinked = [];
    const next = syncSelfCareSessions(beauty, gcalMergedEvents(gcal), { newId: uid, relinked });
    if (next !== beauty) setBeauty(next);
    // sessão que tinha ido para um card criado pela agenda voltou para o seu card: entra no aviso de revisão
    if (relinked.length) {
      const current = settingsRef.current;
      const review = current.procAlertReview || { fixed: [] };
      setSettings({ ...current, procAlertReview: { ...review, relinked: [...(review.relinked || []), ...relinked], at: todayStr(), dismissed: false } });
    }
  }, [loaded, gcal, beauty, setBeauty, setSettings]);
  // Procedimentos agendados com valor → gastos previstos em Finanças (idempotente; não duplica).
  // A primeira vez que mudar algo (ou encontrar procedimentos sem valor), guarda o relatório para o aviso.
  // A conversão dos já vinculados (agendado → previsto) roda só no primeiro carregamento; a criação de previstos
  // para procedimentos novos é contínua. O relatório fica guardado dessa primeira execução.
  useEffect(() => {
    if (!loaded) return;
    const firstRun = !settings.plannedReprocessV8Done;
    // 9ª rodada: procedimentos gravados como "desmarcado" sem escolha sua também ganham o previsto (uma vez, com relatório)
    const firstRunV9 = !firstRun && !settings.plannedReprocessV9Done;
    const result = reprocessProcedurePlanned(beauty, finance, { today: todayStr(), newId: uid, creditCards: cards, convertExisting: firstRun, reportMissingDate: firstRunV9 });
    if (result.changed) { setFinance(result.finance); setBeauty(result.beauty); }
    if (firstRun) {
      const { converted, created, skipped } = result.report;
      const hasReport = converted.length || created.length || skipped.length;
      setSettings({ ...settings, plannedReprocessV8Done: true,
        ...(hasReport ? { plannedReportV8: { converted, created, skipped, at: todayStr(), dismissed: false } } : {}) });
    } else if (firstRunV9) {
      const { created, skipped, linked } = result.report;
      setSettings({ ...settings, plannedReprocessV9Done: true,
        plannedReportV9: { created, skipped, linked, at: todayStr(), dismissed: false } });
    }
  }, [loaded, beauty, finance, cards, settings]);
  const setStudyAreas = useCallback((v) => { setStudyAreasState(v); return storageSet(KEYS.studyareas, v); }, []);
  const setPages = useCallback((v) => { setPagesState(v); return storageSet(KEYS.pages, v); }, []);
  const setPlaces = useCallback((v) => { setPlacesState(v); return storageSet(KEYS.places, v); }, []);
  const setInvestments = useCallback((v) => { setInvestmentsState(v); return storageSet(KEYS.investments, v); }, []);
  const integratedFinance = useMemo(
    () => buildIntegratedFinance({ finance, shopping, beauty, hobbies, today: todayStr() }),
    [finance, shopping, beauty, hobbies],
  );

  const restoreBackup = async (backup) => {
    if (!backup || typeof backup !== "object" || Array.isArray(backup)) {
      throw new Error("O arquivo não contém um backup válido da Central.");
    }
    const writes = [];
    if (backup.tasks) writes.push(setTasks(backup.tasks));
    if (backup.goals) writes.push(setGoals(backup.goals));
    if (backup.habits) writes.push(setHabits(backup.habits));
    if (backup.finance) writes.push(setFinance(backup.finance));
    if (backup.notes) writes.push(setNotes(backup.notes));
    if (backup.areas) writes.push(setAreas(backup.areas));
    if (backup.apps) writes.push(setApps(backup.apps));
    if (backup.settings) writes.push(setSettings(backup.settings));
    if (backup.study) writes.push(setStudy(backup.study));
    if (backup.career) writes.push(setCareer(backup.career));
    if (backup.routines) writes.push(setRoutines(backup.routines));
    if (backup.beauty) writes.push(setBeauty(backup.beauty));
    if (backup.vision) writes.push(setVision(backup.vision));
    if (backup.journal) writes.push(setJournal(backup.journal));
    if (backup.shopping) writes.push(setShopping(backup.shopping));
    if (backup.house) writes.push(setHouse(backup.house));
    if (backup.hobbies) writes.push(setHobbies(backup.hobbies));
    if (backup.selfcare) writes.push(setSelfcare(backup.selfcare));
    if (backup.accounts) writes.push(setAccounts(backup.accounts));
    if (backup.cards) writes.push(setCards(backup.cards));
    if (backup.personaldev) writes.push(setPersonaldev(backup.personaldev));
    if (backup.pages) writes.push(setPages(backup.pages));
    if (backup.places) writes.push(setPlaces(backup.places));
    if (backup.investments) writes.push(setInvestments(backup.investments));
    if (backup.studyAreas) writes.push(setStudyAreas(backup.studyAreas));
    if (backup.gcal) writes.push(setGcal(normalizeGcal(backup.gcal)));
    if (backup.fitness) writes.push(setFitness(normalizeFitness(backup.fitness)));
    if (backup.fitnessMedia) writes.push(setFitnessMedia(normalizeFitnessMedia(backup.fitnessMedia)));
    if (writes.length === 0) {
      throw new Error("O arquivo não contém dados reconhecidos da Central.");
    }
    const results = await Promise.all(writes);
    if (results.some((saved) => !saved)) {
      throw new Error("Uma ou mais partes do backup não foram salvas. Verifique a conexão e tente importar novamente.");
    }
  };

  const allData = { tasks, goals, habits, finance, notes, areas, apps, settings, study, career, routines, beauty, vision, journal, shopping, house, hobbies, selfcare, accounts, cards, personaldev, pages, places, investments, studyAreas, gcal, fitness, fitnessMedia };

  // se a página aberta foi excluída, vai para a primeira que sobrou
  useEffect(() => {
    const gone = (settings.deletedPages || []);
    if (loaded && gone.includes(tab)) {
      const first = NAV.find((n) => !gone.includes(n.id));
      setTab(first ? first.id : "settings");
    }
  }, [loaded, settings, tab]);

  if (!loaded) {
    return (
      <div className="central-root" style={{ alignItems: "center", justifyContent: "center" }}>
        <GlobalStyle />
        <p className="cr-sub">Carregando sua central…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="central-root" style={{ alignItems: "center", justifyContent: "center", padding: 24 }}>
        <GlobalStyle />
        <div className="cr-card" role="alert" style={{ maxWidth: 520 }}>
          <h1 className="cr-serif">Não foi possível carregar seus dados</h1>
          <p className="cr-sub">{loadError}</p>
          <button className="cr-btn primary" onClick={handleRefresh} disabled={refreshing}>
            {refreshing ? "Tentando novamente…" : "Tentar novamente"}
          </button>
        </div>
      </div>
    );
  }

  setActiveSettings(settings);
  const theme = settings.theme || DEFAULT_SETTINGS.theme;
  const pageNames = settings.pageNames || {};
  const deletedPages = settings.deletedPages || [];
  const labelOf = (n) => pageNames[n.id] || n.label;
  const builtin = NAV.filter((n) => n.id !== "settings" && !deletedPages.includes(n.id)).map((n) => ({ ...n, label: labelOf(n) }));
  const settingsNav = NAV.filter((n) => n.id === "settings").map((n) => ({ ...n, label: labelOf(n) }));
  const customNav = pages.map((pg) => ({ id: "page:" + pg.id, pageId: pg.id, label: pg.name || "Sem nome", icon: FileText, custom: true }));
  const pageOrder = settings.pageOrder || [];
  const middle = [...builtin, ...customNav].sort((x, y) => {
    const ix = pageOrder.indexOf(x.id), iy = pageOrder.indexOf(y.id);
    return (ix < 0 ? 9999 : ix) - (iy < 0 ? 9999 : iy);
  });
  const navItems = [...middle, ...settingsNav];
  const movePage = (id, dir) => {
    const ids = middle.map((x) => x.id);
    const i = ids.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setSettings({ ...settings, pageOrder: ids });
  };
  const currentPage = tab.startsWith("page:") ? pages.find((pg) => "page:" + pg.id === tab) : null;
  const savePageName = (data) => {
    if (data.builtin) { setSettings({ ...settings, pageNames: { ...pageNames, [data.id]: data.name } }); return; }
    if (pages.some((pg) => pg.id === data.id)) setPages(pages.map((pg) => pg.id === data.id ? { ...pg, name: data.name } : pg));
    else { setPages([...pages, { id: data.id, name: data.name, notes: "", checklist: [], links: [] }]); setTab("page:" + data.id); }
  };
  const firstVisible = () => (middle[0] ? middle[0].id : "settings");
  const wipePageData = (id) => {
    const map = { notes: () => setNotes([]), goals: () => setGoals([]), habits: () => setHabits([]), finance: () => { setFinance([]); setInvestments([]); },
      study: () => { setStudy([]); setStudyAreas([]); }, career: () => { setCareer([]); setCareerHub(null); }, beauty: () => { setBeauty([]); setPlaces([]); }, selfcare: () => setSelfcare([]),
      hobbies: () => setHobbies([]), personaldev: () => setPersonaldev([]), shopping: () => setShopping([]), vision: () => setVision([]), apps: () => setApps([]),
      tasks: () => { setTasks([]); setRoutines([]); },
      wardrobe: () => { deleteWardrobePhotos(Object.keys(wardrobePhotosRef.current)); setWardrobe(emptyWardrobe()); } };
    if (map[id]) map[id]();
  };
  const deletePage = (target, wipe) => {
    if (target.custom) setPages(pages.filter((pg) => pg.id !== target.pageId));
    else {
      setSettings({ ...settings, deletedPages: Array.from(new Set([...deletedPages, target.id])) });
      if (wipe) wipePageData(target.id);
    }
    if (tab === target.id) setTab(firstVisible());
    setConfirmPage(null);
  };
  const restorePage = (id) => setSettings({ ...settings, deletedPages: deletedPages.filter((x) => x !== id) });
  const pageOf = (id) => (NAV.find((n) => n.id === id) || {}).label || id;
  // páginas excluídas também somem da busca
  const hiddenKeys = { notes: ["notes"], goals: ["goals"], habits: ["habits"], finance: ["finance"], study: ["study"], career: ["career"], beauty: ["beauty"], selfcare: ["selfcare"], hobbies: ["hobbies"], personaldev: ["personaldev"], shopping: ["shopping"], vision: ["vision"], apps: ["apps"], tasks: ["tasks", "routines"] };
  const searchData = { ...allData };
  deletedPages.forEach((id) => (hiddenKeys[id] || []).forEach((k) => { searchData[k] = []; }));

  const collectionsMap = { vision: [vision, setVision], apps: [apps, setApps], notes: [notes, setNotes], accounts: [accounts, setAccounts], personaldev: [personaldev, setPersonaldev], tasks: [tasks, setTasks], shopping: [shopping, setShopping], habits: [habits, setHabits], goals: [goals, setGoals], beauty: [beauty, setBeauty], selfcare: [selfcare, setSelfcare], hobbies: [hobbies, setHobbies], career: [career, setCareer], study: [study, setStudy], finance: [finance, setFinance] };
  const listsCtx = { openManager: (key, target) => setManager({ kind: "list", key, target }), openAreas: () => setManager({ kind: "areas" }), openPrices: () => setManager({ kind: "prices" }),
    openCardFields: (tabKey) => setManager({ kind: "cardFields", key: tabKey }) };
  const renderManager = () => {
    if (!manager) return null;
    if (manager.kind === "cardFields") return <TabCardFieldsModal tab={manager.key} settings={settings} setSettings={setSettings} onClose={() => setManager(null)} />;
    if (manager.kind === "prices") return <PriceBandsManager bands={getPriceBands()} setBands={(arr) => setSettings({ ...settings, priceBands: arr })} onClose={() => setManager(null)} />;
    if (manager.kind === "areas") {
      const usage = (id) => [tasks, goals, habits, notes].reduce((n, arr) => n + arr.filter((x) => x.area === id).length, 0);
      return <AreaManagerModal areas={areas} setAreas={setAreas} usageCount={usage} onClose={() => setManager(null)} />;
    }
    const key = manager.key; const reg = LIST_REGISTRY[key];
    const setItems = (arr) => {
      if (reg.kind === "strings") setSettings({ ...settings, [reg.settingsKey]: arr.map((x) => x.name) });
      else setSettings({ ...settings, lists: { ...(settings.lists || {}), [key]: arr } });
    };
    if (key === "procStatus") {
      return <ProcedureSectionsManager key={key} items={getList(key)} beauty={beauty} setBeauty={setBeauty}
        setItems={setItems} initialTarget={manager.target} onClose={() => setManager(null)} />;
    }
    if (key === "wishStatus") {
      return <WishlistStatusManager key={key} items={getList(key)} shopping={shopping} setShopping={setShopping}
        setItems={setItems} onClose={() => setManager(null)} />;
    }
    const usage = (id) => (reg.usedBy || []).reduce((n, [coll, field, pred]) => n + ((collectionsMap[coll] || [[]])[0]).filter((it) => it[field] === id && (!pred || pred(it))).length, 0);
    const onDeleteItem = (id) => {
      if (reg.kind === "strings") return;
      (reg.usedBy || []).forEach(([coll, field, pred]) => { const [arr, setter] = collectionsMap[coll]; if (arr.some((it) => it[field] === id && (!pred || pred(it)))) setter(arr.map((it) => it[field] === id && (!pred || pred(it)) ? { ...it, [field]: "" } : it)); });
    };
    const onRename = (oldName, newName) => {
      (reg.usedBy || []).forEach(([coll, field, pred]) => { const [arr, setter] = collectionsMap[coll]; if (arr.some((it) => it[field] === oldName && (!pred || pred(it)))) setter(arr.map((it) => it[field] === oldName && (!pred || pred(it)) ? { ...it, [field]: newName } : it)); });
    };
    return <ListManagerModal key={key} listKey={key} items={getList(key)} setItems={setItems} usageCount={usage} onDeleteItem={onDeleteItem} onRename={onRename} onClose={() => setManager(null)} />;
  };
  const renderNavItem = (n) => {
    const Icon = n.icon;
    return (
      <div className="cr-navrow" key={n.id}>
        <button className={`cr-navitem ${tab === n.id ? "active" : ""}`} aria-current={tab === n.id ? "page" : undefined}
          onClick={() => { setTab(n.id); setMobileMore(false); }}>
          <Icon size={16} /> {n.label}
        </button>
        {navEdit && n.id !== "settings" && (
          <>
            <button className="cr-btn ghost" style={{ padding: "4px 5px" }} title="Subir" onClick={() => movePage(n.id, -1)}>↑</button>
            <button className="cr-btn ghost" style={{ padding: "4px 5px" }} title="Descer" onClick={() => movePage(n.id, 1)}>↓</button>
          </>
        )}
        {navEdit && (
          <button className="cr-btn ghost" style={{ padding: "4px 6px" }} title="Renomear"
            onClick={() => setPageModal({ id: n.custom ? n.pageId : n.id, name: n.label, builtin: !n.custom })}><Pencil size={12} /></button>
        )}
        {navEdit && n.id !== "settings" && (
          <button className="cr-btn ghost danger" style={{ padding: "4px 6px" }} title="Excluir página"
            onClick={() => setConfirmPage(n)}><Trash2 size={12} /></button>
        )}
      </div>
    );
  };
  const mobileShortcutIds = ["dashboard", "tasks", "finance", "search"];
  const mobileShortcuts = mobileShortcutIds.map((id) => navItems.find((item) => item.id === id)).filter(Boolean);
  return (
    <ListsContext.Provider value={listsCtx}>
    <div className="central-root" style={{ "--clay": theme.clay, "--rose": theme.rose, "--sage": theme.sage }}>
      <GlobalStyle />
      <div className="cr-sidebar">
        <button className="cr-brand cr-serif" title="Ir para o Dashboard" onClick={() => setTab(navItems.some((n) => n.id === "dashboard") ? "dashboard" : firstVisible())}
          style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", textAlign: "left", width: "100%" }}>MyWorld</button>
        <div className="cr-navtools">
          <button className="cr-btn ghost" onClick={() => setPageModal("new")} title="Criar uma nova página"><Plus size={13} /> Página</button>
          <button className="cr-btn ghost" onClick={() => setNavEdit(!navEdit)} title="Renomear ou excluir páginas"><Pencil size={12} /> {navEdit ? "Pronto" : "Editar"}</button>
        </div>
        {navItems.map(renderNavItem)}
        <button className="cr-navitem" style={{ marginTop: "auto", fontSize: 12 }} onClick={handleRefresh} disabled={refreshing}>
          <Download size={14} /> {refreshing ? "Atualizando…" : "Atualizar dados"}
        </button>
        {onSignOut && <button className="cr-navitem" style={{ fontSize: 12 }} onClick={onSignOut}>Sair da conta Google</button>}
        <p className="cr-sub" style={{ margin: "4px 10px 0", fontSize: 11, opacity: 0.8 }}>MyWorld, {APP_BUILD}</p>
      </div>
      <nav className="cr-mobile-nav" aria-label="Navegação principal">
        {mobileShortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" className={`cr-mobile-tab ${tab === item.id ? "active" : ""}`}
              aria-current={tab === item.id ? "page" : undefined} onClick={() => setTab(item.id)}>
              <Icon size={19} /><span>{item.id === "tasks" ? "Planejamento" : item.label}</span>
            </button>
          );
        })}
        <button type="button" className={`cr-mobile-tab ${mobileMore || !mobileShortcutIds.includes(tab) ? "active" : ""}`}
          aria-expanded={mobileMore} onClick={() => setMobileMore((open) => !open)}>
          <ListChecks size={19} /><span>Mais</span>
        </button>
      </nav>
      {mobileMore && (
        <div className="cr-mobile-drawer-backdrop" onClick={() => setMobileMore(false)}>
          <section className="cr-mobile-drawer" role="dialog" aria-modal="true" aria-label="Mais páginas"
            onClick={(event) => event.stopPropagation()}>
            <div className="cr-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
              <h2 className="cr-serif" style={{ margin: 0, fontSize: 20 }}>MyWorld</h2>
              <button className="cr-btn ghost" type="button" onClick={() => setMobileMore(false)} aria-label="Fechar menu"><X size={18} /></button>
            </div>
            <div className="cr-mobile-drawer-actions">
              <button className="cr-btn ghost" type="button" onClick={() => { setPageModal("new"); setMobileMore(false); }}><Plus size={14} /> Página</button>
              <button className="cr-btn ghost" type="button" onClick={() => setNavEdit((edit) => !edit)}><Pencil size={14} /> {navEdit ? "Concluir edição" : "Editar páginas"}</button>
            </div>
            {navItems.map(renderNavItem)}
            <button className="cr-navitem" type="button" onClick={handleRefresh} disabled={refreshing}>
              <Download size={14} /> {refreshing ? "Atualizando…" : "Atualizar dados"}
            </button>
            {onSignOut && <button className="cr-navitem" type="button" onClick={onSignOut}>Sair da conta Google</button>}
          </section>
        </div>
      )}
      <div className="cr-main">
        {tab === "dashboard" && <Dashboard tasks={tasks} goals={goals} habits={habits} finance={integratedFinance} investments={investments} areas={areas} settings={settings} personaldev={personaldev} gcal={gcal} setGcal={setGcal} setTasks={setTasks} setHabits={setHabits} setSettings={setSettings} goTo={setTab}
          onOrigin={navigateToOrigin} accounts={accounts} cards={cards}
          routines={routines} setRoutines={setRoutines} fitness={fitness} setFitness={setFitness} onOpenTraining={openTraining} />}
        {tab === "search" && <GlobalSearchView query={searchQuery} setQuery={setSearchQuery} all={searchData} goTo={setTab} />}
        {tab === "tasks" && <PlanningHub tasks={tasks} setTasks={setTasks} routines={routines} setRoutines={setRoutines} areas={areas} initial="tarefas" gcal={gcal} setGcal={setGcal} fitness={fitness} setFitness={setFitness} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia} />}
        {tab === "routines" && <PlanningHub key={`routines:${routinesView}`} routinesView={routinesView} tasks={tasks} setTasks={setTasks} routines={routines} setRoutines={setRoutines} areas={areas} initial="rotinas" gcal={gcal} setGcal={setGcal} fitness={fitness} setFitness={setFitness} fitnessMedia={fitnessMedia} setFitnessMedia={setFitnessMedia} />}
        {currentPage && <CustomPageView key={currentPage.id} page={currentPage} setPage={(updated) => setPages(pages.map((pg) => pg.id === updated.id ? updated : pg))} />}
        {tab === "goals" && <GoalsView goals={goals} setGoals={setGoals} areas={areas} />}
        {tab === "habits" && <HabitsView habits={habits} setHabits={setHabits} areas={areas} />}
        {tab === "finance" && <FinanceView finance={finance} setFinance={setFinance} shopping={shopping} setShopping={setShopping} beauty={beauty} setBeauty={setBeauty} hobbies={hobbies} setHobbies={setHobbies} accounts={accounts} setAccounts={setAccounts} cards={cards} setCards={setCards} settings={settings} setSettings={setSettings} investments={investments} setInvestments={setInvestments} goTo={setTab} onOrigin={navigateToOrigin} originTarget={originTarget} clearOriginTarget={clearOriginTarget} />}
        {tab === "study" && <StudyView study={study} setStudy={setStudy} studyAreas={studyAreas} setStudyAreas={setStudyAreas} />}
        {tab === "career" && <CareerView key={careerLinkKey} career={career} setCareer={setCareer} careerHub={careerHub} setCareerHub={setCareerHub} />}
        {tab === "beauty" && <BeautyView beauty={beauty} setBeauty={setBeauty} finance={finance} setFinance={setFinance} cards={cards} setCards={setCards} accounts={accounts}
          onOpenFinanceEntry={(entry) => navigateToOrigin({ type: "financeEdit", sourceId: entry.id })} places={places} setPlaces={setPlaces} settings={settings} setSettings={setSettings} originTarget={originTarget} clearOriginTarget={clearOriginTarget} />}
        {tab === "selfcare" && <SelfCareView selfcare={selfcare} setSelfcare={setSelfcare} />}
        {tab === "hobbies" && <HobbiesView hobbies={hobbies} setHobbies={setHobbies} originTarget={originTarget} clearOriginTarget={clearOriginTarget} />}
        {tab === "personaldev" && <PersonalDevView personaldev={personaldev} setPersonaldev={setPersonaldev} settings={settings} setSettings={setSettings} />}
        {tab === "house" && <HouseView house={house} setHouse={setHouse} />}
        {tab === "wardrobe" && <WardrobeView wardrobe={wardrobe} setWardrobe={setWardrobe} photos={wardrobePhotos} savePhotos={saveWardrobePhotos} deletePhotos={deleteWardrobePhotos} />}
        {tab === "shopping" && <ShoppingView shopping={shopping} setShopping={setShopping} settings={settings} setSettings={setSettings} originTarget={originTarget} clearOriginTarget={clearOriginTarget} />}
        {tab === "notes" && <NotesView notes={notes} setNotes={setNotes} areas={areas} />}
        {tab === "journal" && <JournalView journal={journal} setJournal={setJournal} />}
        {tab === "vision" && <VisionView vision={vision} setVision={setVision} />}
        {tab === "apps" && <AppsView apps={apps} setApps={setApps} />}
        {tab === "settings" && <SettingsView areas={areas} setAreas={setAreas} settings={settings} setSettings={setSettings} allData={allData} restoreBackup={restoreBackup} deletedPages={deletedPages} pageOf={pageOf} onRestorePage={restorePage} onRefresh={handleRefresh} refreshing={refreshing} />}
      </div>
      {pageModal && <PageNameModal item={pageModal === "new" ? null : pageModal} onSave={savePageName} onClose={() => setPageModal(null)} />}
      {confirmPage && <PageDeleteModal name={confirmPage.label} builtin={!confirmPage.custom} onConfirm={(wipe) => deletePage(confirmPage, wipe)} onCancel={() => setConfirmPage(null)} />}
      {renderManager()}
      {loaded && <ReceiptAlert settings={settings} finance={finance} setFinance={setFinance}
        onOpenPlanning={(id) => navigateToOrigin({ type: "receiptSchedule", sourceId: id })} />}
      {loaded && <ProcedureBookingAlert beauty={beauty} settings={settings} onOpenProcedures={() => setTab("beauty")} />}
      {loaded && <TrainingAlert routines={routines} setRoutines={setRoutines} onOpenTraining={openTraining}
        blocked={pendingReceipts(settings?.financePlan, finance, todayStr()).length > 0 && (() => { try { return localStorage.getItem(`central:receipt-alert-later:${todayStr()}`) !== "1"; } catch { return false; } })()} />}
    </div>
    </ListsContext.Provider>
  );
}
