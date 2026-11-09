import { FormEvent, useEffect, useMemo, useState } from "react";

type Page = "overview" | "expenses" | "budgets" | "summaries" | "profile";
type Expense = { id: number; date: string; note: string; category: string; amount: number };
type Account = { username: string; password: string; name: string; email: string };
type ExpenseDraft = Omit<Expense, "id">;

const categories = [
  "Food & drinks",
  "Transport",
  "Study",
  "Entertainment",
  "Personal",
  "Housing",
  "Other",
];
const categoryLimits: Record<string, number> = {
  Housing: 300,
  "Food & drinks": 120,
  Transport: 50,
  Study: 50,
  Entertainment: 35,
  Personal: 30,
  Other: 15,
};
const initialExpenses: Expense[] = [
  { id: 1, date: "2026-11-06", note: "Campus lunch", category: "Food & drinks", amount: 12 },
  { id: 2, date: "2026-11-06", note: "Weekly groceries", category: "Food & drinks", amount: 28 },
  { id: 3, date: "2026-11-06", note: "Bus pass top-up", category: "Transport", amount: 15 },
  { id: 4, date: "2026-11-05", note: "Statistics textbook", category: "Study", amount: 40 },
  { id: 5, date: "2026-11-05", note: "Movie night", category: "Entertainment", amount: 25 },
  { id: 6, date: "2026-11-04", note: "Pantry restock", category: "Food & drinks", amount: 65 },
  { id: 7, date: "2026-11-04", note: "Toiletries", category: "Personal", amount: 25 },
  { id: 8, date: "2026-11-03", note: "Train ticket", category: "Transport", amount: 30 },
  { id: 9, date: "2026-11-01", note: "November rent", category: "Housing", amount: 300 },
];
const icons: Record<Page | "logout", string> = {
  overview: "/assets/33061.svg",
  expenses: "/assets/d7c5b.svg",
  budgets: "/assets/aca12.svg",
  summaries: "/assets/76a6c.svg",
  profile: "/assets/9d17c.svg",
  logout: "/assets/decfb.svg",
};

const money = (value: number) => `$${value.toFixed(2)}`;
const prettyDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const load = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

export default function App() {
  const [account, setAccount] = useState<Account>(() =>
    load("bb-account", {
      username: "alex.lee",
      password: "student123",
      name: "Alex Lee",
      email: "alex.lee@college.edu",
    }),
  );
  const [loggedIn, setLoggedIn] = useState(() => load("bb-session", false));
  const [creating, setCreating] = useState(false);
  const [authError, setAuthError] = useState("");
  const [page, setPage] = useState<Page>("overview");
  const [expenses, setExpenses] = useState<Expense[]>(() => load("bb-expenses", initialExpenses));
  const [monthlyBudget, setMonthlyBudget] = useState(() => load("bb-monthly-budget", 700));
  const [weeklyBudget, setWeeklyBudget] = useState(() => load("bb-weekly-budget", 375));
  const [period, setPeriod] = useState<"monthly" | "weekly">("monthly");
  const [expenseModal, setExpenseModal] = useState<"add" | "edit" | null>(null);
  const [selected, setSelected] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [budgetModal, setBudgetModal] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => localStorage.setItem("bb-account", JSON.stringify(account)), [account]);
  useEffect(() => localStorage.setItem("bb-expenses", JSON.stringify(expenses)), [expenses]);
  useEffect(
    () => localStorage.setItem("bb-monthly-budget", JSON.stringify(monthlyBudget)),
    [monthlyBudget],
  );
  useEffect(
    () => localStorage.setItem("bb-weekly-budget", JSON.stringify(weeklyBudget)),
    [weeklyBudget],
  );
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const spent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const weeklySpent = expenses
    .filter((expense) => expense.date >= "2026-11-02")
    .reduce((sum, expense) => sum + expense.amount, 0);
  const totals = useMemo(
    () =>
      categories
        .map((category) => ({
          category,
          amount: expenses
            .filter((expense) => expense.category === category)
            .reduce((sum, expense) => sum + expense.amount, 0),
        }))
        .sort((a, b) => b.amount - a.amount),
    [expenses],
  );
  const notify = (message: string) => setToast(message);
  const openAdd = () => {
    setSelected(null);
    setExpenseModal("add");
  };

  if (!loggedIn) {
    return (
      <Auth
        creating={creating}
        account={account}
        error={authError}
        onSwitch={() => {
          setCreating((value) => !value);
          setAuthError("");
        }}
        onCreate={(next) => {
          setAccount(next);
          setCreating(false);
          setAuthError("");
          notify("Account created. You can now sign in.");
        }}
        onSignIn={(username, password) => {
          if (username !== account.username) return setAuthError("username");
          if (password !== account.password) return setAuthError("password");
          setAuthError("");
          setLoggedIn(true);
          localStorage.setItem("bb-session", "true");
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <TitleBar />
      <div className="workspace">
        <Sidebar
          account={account}
          page={page}
          onNavigate={setPage}
          onSignOut={() => {
            setLoggedIn(false);
            localStorage.setItem("bb-session", "false");
          }}
        />
        <main className="page">
          {page === "overview" && (
            <Overview
              expenses={expenses}
              budget={monthlyBudget}
              spent={spent}
              totals={totals}
              onAdd={openAdd}
              onNavigate={setPage}
            />
          )}
          {page === "expenses" && (
            <Expenses
              expenses={expenses}
              onAdd={openAdd}
              onEdit={(expense) => {
                setSelected(expense);
                setExpenseModal("edit");
              }}
              onDelete={setDeleteTarget}
            />
          )}
          {page === "budgets" && (
            <Budgets
              period={period}
              setPeriod={setPeriod}
              monthlyBudget={monthlyBudget}
              weeklyBudget={weeklyBudget}
              spent={spent}
              weeklySpent={weeklySpent}
              totals={totals}
              onEdit={() => setBudgetModal(true)}
            />
          )}
          {page === "summaries" && <Summaries expenses={expenses} totals={totals} spent={spent} />}
          {page === "profile" && (
            <Profile
              account={account}
              onSave={(next) => {
                setAccount(next);
                notify("Profile changes saved.");
              }}
            />
          )}
        </main>
      </div>
      {expenseModal && (
        <ExpenseDialog
          expense={selected}
          onClose={() => setExpenseModal(null)}
          onSave={(draft) => {
            if (selected) {
              setExpenses((items) =>
                items.map((item) =>
                  item.id === selected.id ? { ...draft, id: selected.id } : item,
                ),
              );
              notify("Expense updated.");
            } else {
              setExpenses((items) => [{ ...draft, id: Date.now() }, ...items]);
              notify("Expense added.");
            }
            setExpenseModal(null);
          }}
        />
      )}
      {deleteTarget && (
        <DeleteDialog
          expense={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDelete={() => {
            setExpenses((items) => items.filter((item) => item.id !== deleteTarget.id));
            setDeleteTarget(null);
            notify("Expense deleted.");
          }}
        />
      )}
      {budgetModal && (
        <BudgetDialog
          monthly={monthlyBudget}
          weekly={weeklyBudget}
          onClose={() => setBudgetModal(false)}
          onSave={(monthly, weekly) => {
            setMonthlyBudget(monthly);
            setWeeklyBudget(weekly);
            setBudgetModal(false);
            notify("Budget limits updated.");
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function TitleBar() {
  return (
    <div className="titlebar">
      <span>BudgetBuddy · Student Expense Tracker</span>
      <div className="window-controls" aria-hidden="true">
        <span>−</span>
        <span>□</span>
        <span>×</span>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <img src="/assets/20b51.svg" alt="" />
      </span>
      <strong>BudgetBuddy</strong>
    </div>
  );
}

function Auth({
  creating,
  account,
  error,
  onSwitch,
  onCreate,
  onSignIn,
}: {
  creating: boolean;
  account: Account;
  error: string;
  onSwitch: () => void;
  onCreate: (account: Account) => void;
  onSignIn: (username: string, password: string) => void;
}) {
  const [username, setUsername] = useState(creating ? "" : account.username);
  const [password, setPassword] = useState(creating ? "" : account.password);
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    setUsername(creating ? "" : account.username);
    setPassword(creating ? "" : account.password);
    setConfirm("");
    setFormError("");
  }, [creating, account]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (creating) {
      if (!/^[\w.]{3,20}$/.test(username))
        return setFormError("Use 3–20 letters, numbers, dots or underscores.");
      if (password.length < 8) return setFormError("Password must be at least 8 characters.");
      if (password !== confirm) return setFormError("Passwords do not match.");
      onCreate({
        username,
        password,
        name: username.split(".")[0].replace(/^./, (c) => c.toUpperCase()),
        email: "",
      });
    } else onSignIn(username, password);
  };

  return (
    <div className="auth-screen">
      <TitleBar />
      <div className="auth-body">
        <aside className="welcome-panel">
          <Brand />
          <div className="welcome-copy">
            <span className="welcome-icon">
              <img src="/assets/987a1.svg" alt="" />
            </span>
            <h1>A little clarity for your everyday spending.</h1>
            <p>Keep track of the small things, plan your budget, and know what’s left.</p>
            <div className="green-rule" />
            <small>Made for student life. One expense at a time.</small>
          </div>
        </aside>
        <section className="auth-form-region">
          <form className="auth-form" onSubmit={submit}>
            <header>
              <h2>{creating ? "Create your account" : "Welcome back"}</h2>
              <p>
                {creating
                  ? "Start keeping your spending in one place."
                  : "Sign in to your BudgetBuddy account."}
              </p>
            </header>
            {!creating && error && (
              <div className="error-box">
                <strong>
                  {error === "username"
                    ? "We couldn’t find that username."
                    : "That password is incorrect."}
                </strong>
                <span>
                  {error === "username"
                    ? "Check your username, or create an account below."
                    : "Try entering your password again."}
                </span>
              </div>
            )}
            {formError && (
              <div className="error-box">
                <strong>Please check your details.</strong>
                <span>{formError}</span>
              </div>
            )}
            <Field
              label="Username"
              hint={creating ? "Use 3–20 letters, numbers, dots or underscores." : undefined}
            >
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Choose a username"
                required
                autoFocus
              />
            </Field>
            <Field
              label="Password"
              hint={
                creating ? "Use at least 8 characters." : "Use the eye icon to show your password."
              }
            >
              <div className="password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Create a password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <img src="/assets/785e4.svg" alt="" />
                </button>
              </div>
            </Field>
            {creating && (
              <Field label="Confirm password">
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  placeholder="Enter your password again"
                  required
                />
              </Field>
            )}
            <button className="primary" type="submit">
              {creating ? "Create account" : "Sign in"}
            </button>
            <p className="account-switch">
              {creating ? "Already have an account?" : "New to BudgetBuddy?"}
              <button type="button" onClick={onSwitch}>
                {creating ? "Sign in" : "Create account"}
              </button>
            </p>
          </form>
          <small>BudgetBuddy · Student Expense Tracker</small>
        </section>
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <strong>{label}</strong>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

function Sidebar({
  account,
  page,
  onNavigate,
  onSignOut,
}: {
  account: Account;
  page: Page;
  onNavigate: (page: Page) => void;
  onSignOut: () => void;
}) {
  const items: { id: Page; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "expenses", label: "Expenses" },
    { id: "budgets", label: "Budgets" },
    { id: "summaries", label: "Spending summaries" },
    { id: "profile", label: "Profile" },
  ];
  return (
    <aside className="sidebar">
      <Brand />
      <nav>
        {items.map((item) => (
          <button
            key={item.id}
            className={page === item.id ? "active" : ""}
            onClick={() => onNavigate(item.id)}
          >
            <img src={icons[item.id]} alt="" />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="user-chip" onClick={() => onNavigate("profile")}>
          <span className="avatar">{account.name.slice(0, 2).toUpperCase()}</span>
          <span>
            <strong>{account.username}</strong>
            <small>Student account</small>
          </span>
        </button>
        <button className="signout" onClick={onSignOut}>
          <img src={icons.logout} alt="" /> Sign out
        </button>
      </div>
    </aside>
  );
}

function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </header>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="primary" onClick={onClick}>
      <span className="plus">＋</span> Add expense
    </button>
  );
}

function Overview({
  expenses,
  budget,
  spent,
  totals,
  onAdd,
  onNavigate,
}: {
  expenses: Expense[];
  budget: number;
  spent: number;
  totals: { category: string; amount: number }[];
  onAdd: () => void;
  onNavigate: (page: Page) => void;
}) {
  const remaining = budget - spent;
  const usage = budget ? (spent / budget) * 100 : 0;
  return (
    <>
      <PageHeading
        title="Overview"
        subtitle="Good afternoon, Alex. Here’s where your money stands."
        action={<AddButton onClick={onAdd} />}
      />
      <div className="period-line">
        <strong>November 2026</strong>
        <span>As of 06 Nov · All amounts in USD</span>
      </div>
      <div className="metric-grid">
        <Metric
          label="Spent this month"
          value={money(spent)}
          foot={`${expenses.length} recorded expenses`}
        />
        <Metric label="Monthly budget" value={money(budget)} foot="01–30 Nov 2026" />
        <Metric
          label="Remaining"
          value={money(remaining)}
          foot={`${Math.max(0, 100 - usage).toFixed(1)}% of your budget left`}
          positive={remaining >= 0}
        />
      </div>
      {usage >= 80 && (
        <Alert
          title={
            remaining >= 0
              ? "You’re close to your monthly limit"
              : "You’ve exceeded your monthly budget"
          }
        >
          You’ve used {usage.toFixed(1)}% of your {money(budget)} budget.{" "}
          {remaining >= 0
            ? `You have ${money(remaining)} left`
            : `You are ${money(Math.abs(remaining))} over`}{" "}
          for November.
        </Alert>
      )}
      <div className="dashboard-grid">
        <CategoryChart totals={totals} />
        <section className="panel recent">
          <h2>Recent expenses</h2>
          <div className="list-heading">
            <span>Expense</span>
            <span>Amount</span>
          </div>
          {expenses.slice(0, 4).map((expense) => (
            <div className="recent-row" key={expense.id}>
              <span>
                <strong>{expense.note || expense.category}</strong>
                <small>
                  {prettyDate(expense.date)} · {expense.category}
                </small>
              </span>
              <strong>{money(expense.amount)}</strong>
            </div>
          ))}
          <button className="text-button" onClick={() => onNavigate("expenses")}>
            View all expenses →
          </button>
        </section>
      </div>
    </>
  );
}

function Metric({
  label,
  value,
  foot,
  positive,
}: {
  label: string;
  value: string;
  foot: string;
  positive?: boolean;
}) {
  return (
    <section className="metric">
      <span>{label}</span>
      <strong className={positive ? "green" : ""}>{value}</strong>
      <small>{foot}</small>
    </section>
  );
}

function Alert({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="alert">
      <span className="alert-icon">△</span>
      <span>
        <strong>{title}</strong>
        <small>{children}</small>
      </span>
    </div>
  );
}

function CategoryChart({ totals }: { totals: { category: string; amount: number }[] }) {
  const max = Math.max(...totals.map((item) => item.amount), 1);
  return (
    <section className="panel chart-panel">
      <h2>Spending by category</h2>
      <p>01–06 Nov 2026 · USD</p>
      <div className="bar-chart">
        {totals
          .filter((item) => item.amount > 0)
          .map((item) => (
            <div className="bar-row" key={item.category}>
              <div>
                <span>{item.category}</span>
                <strong>{money(item.amount)}</strong>
              </div>
              <span className="track">
                <i style={{ width: `${(item.amount / max) * 100}%` }} />
              </span>
            </div>
          ))}
      </div>
    </section>
  );
}

function Expenses({
  expenses,
  onAdd,
  onEdit,
  onDelete,
}: {
  expenses: Expense[];
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}) {
  const [category, setCategory] = useState("All categories");
  const shown =
    category === "All categories"
      ? expenses
      : expenses.filter((expense) => expense.category === category);
  const total = shown.reduce((sum, expense) => sum + expense.amount, 0);
  return (
    <>
      <PageHeading
        title="Expenses"
        subtitle="Keep a clear record of your daily spending."
        action={<AddButton onClick={onAdd} />}
      />
      <div className="filters">
        <Field label="Date range">
          <input value="01–30 Nov 2026" readOnly />
        </Field>
        <Field label="Category">
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option>All categories</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <button className="secondary filter-reset" onClick={() => setCategory("All categories")}>
          Reset filters
        </button>
        <span className="currency">Currency: USD</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Expense / note</th>
              <th>Category</th>
              <th className="number">Amount</th>
              <th className="actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((expense) => (
              <tr key={expense.id}>
                <td className="muted">{prettyDate(expense.date)}</td>
                <td>{expense.note || "—"}</td>
                <td>{expense.category}</td>
                <td className="number">
                  <strong>{money(expense.amount)}</strong>
                </td>
                <td className="actions">
                  <button onClick={() => onEdit(expense)}>Edit</button>
                  <button className="danger-link" onClick={() => onDelete(expense)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>{shown.length} expenses · All results shown</td>
              <td colSpan={2} className="number">
                <strong>Total {money(total)}</strong>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="page-note">
        Showing November 2026 · Expenses are ordered by date, newest first.
      </p>
    </>
  );
}

function Budgets({
  period,
  setPeriod,
  monthlyBudget,
  weeklyBudget,
  spent,
  weeklySpent,
  totals,
  onEdit,
}: {
  period: "monthly" | "weekly";
  setPeriod: (period: "monthly" | "weekly") => void;
  monthlyBudget: number;
  weeklyBudget: number;
  spent: number;
  weeklySpent: number;
  totals: { category: string; amount: number }[];
  onEdit: () => void;
}) {
  const isMonthly = period === "monthly";
  const limit = isMonthly ? monthlyBudget : weeklyBudget;
  const used = isMonthly ? spent : weeklySpent;
  const remaining = limit - used;
  const percent = limit ? (used / limit) * 100 : 0;
  return (
    <>
      <PageHeading
        title="Budgets"
        subtitle="Give your spending a simple plan."
        action={
          <button className="primary" onClick={onEdit}>
            ✎&nbsp; Edit budget
          </button>
        }
      />
      <div className="budget-switch-row">
        <div className="segmented">
          <button className={!isMonthly ? "selected" : ""} onClick={() => setPeriod("weekly")}>
            Weekly
          </button>
          <button className={isMonthly ? "selected" : ""} onClick={() => setPeriod("monthly")}>
            Monthly
          </button>
        </div>
        <span>{isMonthly ? "01–30 Nov 2026" : "02–08 Nov 2026"}</span>
      </div>
      <section className="panel budget-main">
        <h2>{isMonthly ? "November budget" : "This week’s budget"}</h2>
        <div className="budget-metrics">
          <Metric label="Budget limit" value={money(limit)} foot="" />
          <Metric label="Spent" value={money(used)} foot="" />
          <Metric label="Remaining" value={money(remaining)} foot="" positive={remaining >= 0} />
        </div>
        <span className="budget-track">
          <i
            className={percent >= 80 ? "warning" : ""}
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        </span>
        <div className="progress-label">
          <span>
            {percent.toFixed(1)}% used {percent >= 80 ? "· Near limit" : ""}
          </span>
          <span>
            {money(remaining)} left this {isMonthly ? "month" : "week"}
          </span>
        </div>
      </section>
      <div className="budget-grid">
        <section className="panel allocation">
          <h2>{isMonthly ? "Monthly" : "Weekly"} category allocation</h2>
          <div className="list-heading">
            <span>Category</span>
            <span>Spent / limit</span>
          </div>
          {totals.map((item) => (
            <div key={item.category}>
              <span>{item.category}</span>
              <span>
                {money(item.amount)} / {money(categoryLimits[item.category] || 15)}
              </span>
            </div>
          ))}
        </section>
        <div className="budget-side">
          <section className="panel">
            <h2>Your {isMonthly ? "weekly" : "monthly"} budget</h2>
            <p>02–08 Nov 2026 · Mon–Sun</p>
            <strong className="side-total">{money(weeklyBudget - weeklySpent)} left</strong>
            <p>
              {money(weeklySpent)} spent of {money(weeklyBudget)}
            </p>
            <small>
              Includes this week’s expenses only. November rent falls outside this week.
            </small>
          </section>
          <Alert title={`Plan the rest of ${isMonthly ? "November" : "the week"}`}>
            You have {money(remaining)} remaining. Review your expenses before your next purchase.
          </Alert>
        </div>
      </div>
    </>
  );
}

function Summaries({
  expenses,
  totals,
  spent,
}: {
  expenses: Expense[];
  totals: { category: string; amount: number }[];
  spent: number;
}) {
  const largest = totals[0];
  const average = expenses.length ? spent / expenses.length : 0;
  const colors = ["#267451", "#5d9678", "#93b8a2", "#b88b36", "#6f8078", "#b8c9bf", "#dde3df"];
  let cursor = 0;
  const stops = totals.map((item, index) => {
    const start = cursor;
    cursor += spent ? (item.amount / spent) * 100 : 0;
    return `${colors[index]} ${start}% ${cursor}%`;
  });
  return (
    <>
      <PageHeading title="Spending summaries" subtitle="See where your money went this month." />
      <div className="period-line">
        <strong>November 2026</strong>
        <span>01–30 Nov · USD</span>
      </div>
      <div className="metric-grid">
        <Metric label="Total spent" value={money(spent)} foot={`${expenses.length} expenses`} />
        <Metric label="Average expense" value={money(average)} foot="Across all categories" />
        <Metric
          label="Largest category"
          value={largest?.category || "—"}
          foot={money(largest?.amount || 0)}
        />
      </div>
      <div className="summary-grid">
        <section className="panel donut-panel">
          <h2>Category share</h2>
          <p>Your spending at a glance</p>
          <div className="donut" style={{ background: `conic-gradient(${stops.join(",")})` }}>
            <span>
              <strong>{money(spent)}</strong>
              <small>Total spent</small>
            </span>
          </div>
        </section>
        <CategoryChart totals={totals} />
      </div>
      <section className="panel insight">
        <h2>Simple insight</h2>
        <p>
          {largest
            ? `${largest.category} is your largest spending category at ${money(largest.amount)}, making up ${((largest.amount / spent) * 100).toFixed(0)}% of your total spending.`
            : "Add an expense to see your first spending insight."}
        </p>
      </section>
    </>
  );
}

function Profile({ account, onSave }: { account: Account; onSave: (account: Account) => void }) {
  const [draft, setDraft] = useState(account);
  const initials = draft.name.slice(0, 2).toUpperCase();
  return (
    <>
      <PageHeading title="Profile" subtitle="Manage your student account details." />
      <div className="profile-grid">
        <section className="panel profile-card">
          <span className="large-avatar">{initials}</span>
          <h2>{account.name}</h2>
          <p>@{account.username}</p>
          <small>Student account</small>
        </section>
        <form
          className="panel profile-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(draft);
          }}
        >
          <h2>Personal details</h2>
          <Field label="Display name">
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              required
            />
          </Field>
          <Field label="Username">
            <input
              value={draft.username}
              onChange={(event) => setDraft({ ...draft, username: event.target.value })}
              required
            />
          </Field>
          <Field label="Email address">
            <input
              type="email"
              value={draft.email}
              onChange={(event) => setDraft({ ...draft, email: event.target.value })}
              placeholder="you@college.edu"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              value={draft.password}
              onChange={(event) => setDraft({ ...draft, password: event.target.value })}
              minLength={8}
              required
            />
          </Field>
          <div>
            <button className="primary" type="submit">
              Save changes
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="dialog" role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

function ExpenseDialog({
  expense,
  onClose,
  onSave,
}: {
  expense: Expense | null;
  onClose: () => void;
  onSave: (draft: ExpenseDraft) => void;
}) {
  const [draft, setDraft] = useState<ExpenseDraft>(
    expense || { amount: 4.5, category: "Food & drinks", date: "2026-11-06", note: "" },
  );
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave(draft);
        }}
      >
        <div className="dialog-content">
          <header>
            <h2>{expense ? "Edit expense" : "Add expense"}</h2>
            <button type="button" className="close" onClick={onClose}>
              ×
            </button>
          </header>
          <p>
            {expense
              ? "Update the details for this expense."
              : "Record a purchase. All amounts are in USD."}
          </p>
          <small>All fields are required unless marked optional.</small>
          <Field label="Amount (USD)">
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={draft.amount}
              onChange={(event) => setDraft({ ...draft, amount: Number(event.target.value) })}
              required
              autoFocus
            />
          </Field>
          <Field label="Category">
            <select
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
            >
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input
              type="date"
              value={draft.date}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })}
              required
            />
          </Field>
          <Field label="Note (optional)">
            <textarea
              value={draft.note}
              onChange={(event) => setDraft({ ...draft, note: event.target.value })}
              placeholder="What was this expense for?"
            />
          </Field>
        </div>
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" type="submit">
            {expense ? "Save changes" : "Save expense"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteDialog({
  expense,
  onClose,
  onDelete,
}: {
  expense: Expense;
  onClose: () => void;
  onDelete: () => void;
}) {
  return (
    <Modal onClose={onClose}>
      <div className="dialog-content">
        <header>
          <h2>Delete this expense?</h2>
          <button className="close" onClick={onClose}>
            ×
          </button>
        </header>
        <p>
          This will permanently remove the expense from your records and update your spending
          totals.
        </p>
        <div className="delete-preview">
          <div>
            <strong>{expense.note || expense.category}</strong>
            <strong>{money(expense.amount)}</strong>
          </div>
          <span>
            {expense.category} · {prettyDate(expense.date)}
          </span>
        </div>
        <p>This action can’t be undone.</p>
      </div>
      <div className="dialog-actions">
        <button className="secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="danger" onClick={onDelete}>
          Delete expense
        </button>
      </div>
    </Modal>
  );
}

function BudgetDialog({
  monthly,
  weekly,
  onClose,
  onSave,
}: {
  monthly: number;
  weekly: number;
  onClose: () => void;
  onSave: (monthly: number, weekly: number) => void;
}) {
  const [monthlyValue, setMonthlyValue] = useState(monthly);
  const [weeklyValue, setWeeklyValue] = useState(weekly);
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave(monthlyValue, weeklyValue);
        }}
      >
        <div className="dialog-content">
          <header>
            <h2>Edit budget limits</h2>
            <button type="button" className="close" onClick={onClose}>
              ×
            </button>
          </header>
          <p>Choose limits that feel realistic for your student spending.</p>
          <Field label="Monthly budget (USD)">
            <input
              type="number"
              min="1"
              step="1"
              value={monthlyValue}
              onChange={(event) => setMonthlyValue(Number(event.target.value))}
              required
            />
          </Field>
          <Field label="Weekly budget (USD)">
            <input
              type="number"
              min="1"
              step="1"
              value={weeklyValue}
              onChange={(event) => setWeeklyValue(Number(event.target.value))}
              required
            />
          </Field>
        </div>
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" type="submit">
            Save budget
          </button>
        </div>
      </form>
    </Modal>
  );
}
