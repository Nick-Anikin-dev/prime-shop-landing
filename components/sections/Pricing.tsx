"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { Sparkles, Check, Minus, Plus, Lightbulb } from "lucide-react";
import { SectionReveal, StaggerGroup, StaggerItem } from "@/components/ui/SectionReveal";
import { Button } from "@/components/ui/Button";
import { CRM_SIGN_UP } from "@/lib/paths";
import { LEGAL } from "@/lib/legal";
import {
  EMPLOYEES_PER_EXTRA_STORE,
  EXTRA_EMPLOYEE_PRICE,
  EXTRA_STORE_PRICE,
  MAX_QUANTITY,
  PERIODS,
  PLAN_PRICING,
  clampQuantity,
  quote,
  signUpQuery,
  type BillingPeriod,
  type PlanCode,
} from "@/lib/pricing";

const STORAGE_KEY = "prime-shop:pricing";

interface Selection {
  plan: PlanCode;
  stores: number;
  employees: number;
  period: BillingPeriod;
}

const DEFAULT_SELECTION: Selection = { plan: "basic", stores: 1, employees: 3, period: "month" };

const PERIOD_OPTIONS: { value: BillingPeriod; label: string }[] = [
  { value: "month", label: "Месяц" },
  { value: "quarter", label: "Квартал" },
  { value: "year", label: "Год" },
];

const PERIOD_GENITIVE: Record<BillingPeriod, string> = {
  month: "месяц",
  quarter: "квартал",
  year: "год",
};

const COMMON_FEATS = [
  "Касса, смены и шаблоны чеков",
  "Товары, остатки и складские документы",
  "Клиенты (CRM) и поставщики",
  "Отчёты, аналитика, экспорт в Excel",
  "Роли и приглашения сотрудников",
  "Интеграция с CloudShop",
  "Telegram-бот с отчётами о продажах",
];

const PLAN_CARDS: Record<
  PlanCode,
  { tag: string; featsHead: string; feats: { text: string; off?: boolean }[] }
> = {
  basic: {
    tag: "Для одной точки и небольшой команды",
    featsHead: "Входит",
    feats: [
      ...COMMON_FEATS.map((text) => ({ text })),
      { text: "Интеграция с 1С", off: true },
      { text: "Telegram mini app", off: true },
    ],
  },
  maximum: {
    tag: "Для сети магазинов",
    featsHead: "Всё из «Базового», плюс",
    feats: [
      { text: "10 магазинов и 30 сотрудников уже в цене" },
      { text: "Интеграция с 1С:Бухгалтерия" },
      {
        text: "Telegram mini app — мини-версия магазина в Telegram: отчёты, аналитика, остатки, смены",
      },
    ],
  },
};

function money(n: number) {
  return n.toLocaleString("ru-RU", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function isPlan(v: unknown): v is PlanCode {
  return v === "basic" || v === "maximum";
}

function isPeriod(v: unknown): v is BillingPeriod {
  return v === "month" || v === "quarter" || v === "year";
}

function readSelection(): Selection | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Selection>;
    if (!isPlan(v.plan) || !isPeriod(v.period)) return null;

    return {
      plan: v.plan,
      period: v.period,
      stores: clampQuantity(Number(v.stores), 1),
      employees: clampQuantity(Number(v.employees), 0),
    };
  } catch {
    return null;
  }
}

interface StepperProps {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  sliderMax: number;
  onChange: (v: number) => void;
}

function Stepper({ id, label, hint, value, min, sliderMax, onChange }: StepperProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const set = (v: number) => onChange(clampQuantity(v, min));

  return (
    <div className="calc-field">
      <div className="calc-field-head">
        <label htmlFor={id}>{label}</label>
        <span className="calc-hint">{hint}</span>
      </div>
      <div className="calc-stepper">
        <button
          type="button"
          aria-label={`${label}: меньше`}
          onClick={() => set(value - 1)}
          disabled={value <= min}
        >
          <Minus />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={MAX_QUANTITY}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (e.target.value !== "") set(e.target.valueAsNumber);
          }}
          onBlur={() => setDraft(String(value))}
        />
        <button
          type="button"
          aria-label={`${label}: больше`}
          onClick={() => set(value + 1)}
          disabled={value >= MAX_QUANTITY}
        >
          <Plus />
        </button>
      </div>
      <input
        className="calc-range"
        type="range"
        aria-label={label}
        min={min}
        max={sliderMax}
        value={Math.min(value, sliderMax)}
        onChange={(e) => set(e.target.valueAsNumber)}
        style={{ ["--fill" as string]: `${((Math.min(value, sliderMax) - min) / (sliderMax - min)) * 100}%` }}
      />
    </div>
  );
}

export function Pricing() {
  const [sel, setSel] = useState<Selection>(DEFAULT_SELECTION);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = readSelection();
    if (saved) setSel(saved);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sel));
    } catch {
      // localStorage недоступен (приватный режим) — просто не сохраняем
    }
  }, [sel, loaded]);

  const update = (patch: Partial<Selection>) => setSel((s) => ({ ...s, ...patch }));

  const quotes = {
    basic: quote("basic", sel.stores, sel.employees, sel.period),
    maximum: quote("maximum", sel.stores, sel.employees, sel.period),
  };
  const q = quotes[sel.plan];
  const maximumCheaper = sel.plan === "basic" && quotes.maximum.total <= quotes.basic.total;
  const plan = PLAN_PRICING[sel.plan];
  const signUpHref = `${CRM_SIGN_UP}?${signUpQuery(q)}`;

  const onCardKey = (code: PlanCode) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      update({ plan: code });
    }
  };

  return (
    <section className="section bg-gray" id="pricing" data-screen-label="Pricing">
      <div className="wrap">
        <SectionReveal className="head-center">
          <h2 className="h2">Тарифы</h2>
          <p className="lead">
            Платите только за нужное число магазинов и сотрудников. Первые{" "}
            {LEGAL.trialDays} дней — «Максимум» бесплатно
          </p>
        </SectionReveal>

        <SectionReveal delay={0.05}>
          <div className="calc-panel">
            <Stepper
              id="calc-stores"
              label="Магазины"
              hint={`каждый доп. магазин +${EXTRA_STORE_PRICE} BYN/мес и +${EMPLOYEES_PER_EXTRA_STORE} сотрудник бесплатно`}
              value={sel.stores}
              min={1}
              sliderMax={30}
              onChange={(stores) => update({ stores })}
            />
            <Stepper
              id="calc-employees"
              label="Сотрудники"
              hint={`без владельца · бесплатно ${q.freeEmployees} · сверх +${EXTRA_EMPLOYEE_PRICE} BYN/мес`}
              value={sel.employees}
              min={0}
              sliderMax={100}
              onChange={(employees) => update({ employees })}
            />
            <div className="calc-field">
              <div className="calc-field-head">
                <span className="calc-label">Период оплаты</span>
              </div>
              <div className="bill-toggle calc-period" role="tablist" aria-label="Период оплаты">
                {PERIOD_OPTIONS.map((opt) => {
                  const on = sel.period === opt.value;
                  const discount = PERIODS[opt.value].discountPercent;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      className={`bill-opt${on ? " on" : ""}`}
                      onClick={() => update({ period: opt.value })}
                    >
                      {on && (
                        <motion.span
                          layoutId="billPill"
                          className="bill-pill"
                          style={{ inset: 0 }}
                          transition={{ type: "spring", stiffness: 400, damping: 34 }}
                        />
                      )}
                      <span className="bill-opt-in">
                        {opt.label}
                        {discount > 0 && <span className="bill-save">−{discount}%</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </SectionReveal>

        <StaggerGroup className="plans" stagger={0.1}>
          {(["basic", "maximum"] as const).map((code) => {
            const card = PLAN_CARDS[code];
            const pq = quotes[code];
            const selected = sel.plan === code;

            return (
              <StaggerItem key={code}>
                <motion.div
                  className={`plan plan-select${selected ? " is-selected" : ""}`}
                  role="radio"
                  aria-checked={selected}
                  tabIndex={0}
                  onClick={() => update({ plan: code })}
                  onKeyDown={onCardKey(code)}
                  whileHover={{ y: -6, boxShadow: "var(--sh-lg)", transition: { duration: 0.25 } }}
                >
                  {code === "maximum" && (
                    <div className="plan-badge">
                      <Sparkles /> {LEGAL.trialDays} дней бесплатно
                    </div>
                  )}
                  <div className="plan-name">{PLAN_PRICING[code].name}</div>
                  <div className="plan-tag">{card.tag}</div>
                  <div className="plan-price">
                    <span className="cur">BYN</span>
                    <motion.span
                      key={pq.perMonth}
                      className="amt"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      {money(pq.perMonth)}
                    </motion.span>
                    <span className="per">/мес</span>
                  </div>
                  <div className="plan-year-note">
                    {pq.stores} маг. · {pq.employees} сотр.
                    {pq.discountPercent > 0 && ` · скидка ${pq.discountPercent}%`}
                  </div>
                  <div className="plan-base-note">
                    от {PLAN_PRICING[code].basePrice} BYN/мес, включено {PLAN_PRICING[code].includedLabel}
                  </div>
                  <span className={`btn btn-block ${selected ? "btn-primary" : "btn-soft"}`}>
                    {selected ? (
                      <>
                        <Check /> Выбран
                      </>
                    ) : (
                      "Выбрать"
                    )}
                  </span>
                  <ul className="plan-feats">
                    <li className="ft-h">{card.featsHead}</li>
                    {card.feats.map((f) => (
                      <li key={f.text} className={f.off ? "off" : ""}>
                        {f.off ? <Minus /> : <Check className="ok" />}
                        {f.text}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </StaggerItem>
            );
          })}

          <StaggerItem>
            <div className="plan calc-summary" aria-live="polite">
              <div className="plan-name">Ваш расчёт</div>
              <div className="plan-tag">
                «{plan.name}», оплата за {PERIOD_GENITIVE[sel.period]}
              </div>
              <dl className="calc-lines">
                <div>
                  <dt>Тариф «{plan.name}»</dt>
                  <dd>{money(q.basePrice)} BYN/мес</dd>
                </div>
                <div>
                  <dt>
                    Доп. магазины{q.extraStores > 0 && ` × ${q.extraStores}`}
                  </dt>
                  <dd>{money(q.extraStoresAmount)} BYN/мес</dd>
                </div>
                <div>
                  <dt>
                    Сотрудники: {q.employees}
                    {q.extraEmployees > 0
                      ? `, бесплатно ${q.freeEmployees}, доплата ${q.extraEmployees} × ${EXTRA_EMPLOYEE_PRICE} BYN`
                      : ", все бесплатно"}
                  </dt>
                  <dd>{money(q.extraEmployeesAmount)} BYN/мес</dd>
                </div>
                <div className="calc-sub">
                  <dt>
                    Итого в месяц{q.months > 1 && ` × ${q.months}`}
                  </dt>
                  <dd>{money(q.subtotal)} BYN</dd>
                </div>
                {q.discountPercent > 0 && (
                  <div className="calc-discount">
                    <dt>Скидка {q.discountPercent}%</dt>
                    <dd>−{money(q.discountAmount)} BYN</dd>
                  </div>
                )}
              </dl>
              <div className="calc-total">
                <span>К оплате за {PERIOD_GENITIVE[sel.period]}</span>
                <motion.strong
                  key={q.total}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {money(q.total)} BYN
                </motion.strong>
                {q.months > 1 && <em>{money(q.perMonth)} BYN в месяц</em>}
              </div>

              {maximumCheaper && (
                <div className="calc-tip">
                  <Lightbulb />
                  <p>
                    «Максимум» выйдет{" "}
                    {quotes.maximum.total === quotes.basic.total
                      ? "по той же цене"
                      : `дешевле на ${money(Math.round((quotes.basic.total - quotes.maximum.total) * 100) / 100)} BYN`}{" "}
                    — и в нём есть 1С и Telegram mini app.{" "}
                    <button type="button" onClick={() => update({ plan: "maximum" })}>
                      Выбрать «Максимум»
                    </button>
                  </p>
                </div>
              )}

              <Button variant="primary" block href={signUpHref}>
                Попробовать {LEGAL.trialDays} дней бесплатно
              </Button>
              <p className="calc-foot">
                Первые {LEGAL.trialDays} дней — «Максимум» без оплаты: до 10 магазинов и 30
                сотрудников, карта не нужна. Затем оплачиваете выбранный тариф; без оплаты данные
                остаются доступны только для просмотра.
              </p>
            </div>
          </StaggerItem>
        </StaggerGroup>
      </div>
    </section>
  );
}
