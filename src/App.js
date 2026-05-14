/**
 * NutriAI — AI-Powered Personalized Nutrition Planning System
 * Built with React.js + Anthropic Claude API
 * Author: <Your Name>
 * College: Presidency University, Bengaluru
 * Department: Bachelor of Computer Applications
 * Academic Year: 2025-26
 */

import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

// ─── COLOR PALETTE ───────────────────────────────────────────────────────────
const C = {
  forest: "#1A3C2A", green: "#2E7D52", lime: "#6EC17E", cream: "#F7F9F3",
  coral: "#D95F3B", gold: "#E8A935", soft: "#EBF5EE", muted: "#6B8A78",
  border: "#D4E8DB", text: "#1A2A1E", light: "#A8C4B2", purple: "#7C5CBF"
};

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

// Activity level options with multipliers for TDEE calculation
const ACTIVITY = [
  { v: "sedentary", l: "Sedentary", d: "Little to no exercise" },
  { v: "light", l: "Lightly Active", d: "Exercise 1–3 days/week" },
  { v: "moderate", l: "Moderately Active", d: "Exercise 3–5 days/week" },
  { v: "active", l: "Very Active", d: "Exercise 6–7 days/week" },
  { v: "extreme", l: "Athlete / Physical Job", d: "Intense daily training" },
];

// Activity multipliers for TDEE (Total Daily Energy Expenditure)
const MULT = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, extreme: 1.9 };

// Medical conditions supported by the system
const CONDITIONS = [
  "None", "Diabetes Type 1", "Diabetes Type 2", "Hypertension",
  "PCOS/PCOD", "Hypothyroidism", "Hyperthyroidism", "High Cholesterol",
  "IBS/IBD", "Heart Disease", "Kidney Disease", "Fatty Liver", "Anemia", "Obesity"
];

// Food allergy options
const ALLERGIES = [
  "None", "Peanuts", "Tree Nuts", "Dairy / Lactose", "Eggs",
  "Gluten / Wheat", "Soy", "Shellfish", "Fish", "Sesame", "Corn"
];

// Dietary preference options
const DIETS = [
  "Non-Vegetarian", "Vegetarian", "Vegan", "Eggetarian",
  "Pescatarian", "Jain", "Keto", "Diabetic-Friendly"
];

// Cuisine preference options
const CUISINES = [
  "Indian", "South Indian", "North Indian", "Punjabi",
  "Bengali", "Mediterranean", "Continental", "East Asian", "Mixed"
];

// Fitness goal options
const GOALS = [
  { v: "lose", e: "🔥", l: "Lose Weight", d: "Caloric deficit, fat loss focus" },
  { v: "gain", e: "💪", l: "Gain Muscle", d: "Caloric surplus, protein-rich" },
  { v: "maintain", e: "⚖️", l: "Maintain Weight", d: "Balanced, sustainable nutrition" },
  { v: "health", e: "🩺", l: "Manage Health Condition", d: "Medical-aware recommendations" },
  { v: "energy", e: "⚡", l: "Boost Energy & Performance", d: "Optimize stamina and focus" },
];

// Days of the week for meal plan display
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Meal metadata for display
const MEAL_META = {
  breakfast:    { icon: "🌅", label: "Breakfast" },
  mid_morning:  { icon: "🍎", label: "Mid Morning Snack" },
  lunch:        { icon: "☀️", label: "Lunch" },
  evening:      { icon: "🌤️", label: "Evening Snack" },
  dinner:       { icon: "🌙", label: "Dinner" },
};

// Food category colors for recommendation cards
const CAT_COLORS = {
  Protein: "#1A3C2A", Grain: "#8B6914", Vegetable: "#2E6B2E",
  Fruit: "#C05A0C", Dairy: "#1565C0", "Healthy Fat": "#5E35B1", Beverage: "#00838F"
};

// Severity colors for foods to avoid
const SEV = { High: "#C62828", Medium: "#E65100", Low: "#2E7D32" };

// Loading messages shown while AI generates the plan
const LOAD_MSGS = [
  "Analyzing your health profile…",
  "Calculating your nutritional needs…",
  "Building your personalized meal plan…",
  "Curating your custom food list…",
  "Finalizing your NutriReport…"
];

// ─── SHARED STYLES ────────────────────────────────────────────────────────────
const inp = {
  width: "100%", padding: "11px 14px", borderRadius: 10,
  border: `1.5px solid ${C.border}`, fontSize: 14, fontFamily: "inherit",
  boxSizing: "border-box", outline: "none", background: "#fff", color: C.text
};
const lbl = {
  display: "block", fontSize: 12, fontWeight: 700, color: C.forest,
  marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5
};

// ─── MAIN APP COMPONENT ───────────────────────────────────────────────────────
export default function NutriAI() {

  // ── Screen State ──────────────────────────────────────────────────────────
  // Controls which screen is shown: landing | form | loading | results
  const [screen, setScreen] = useState("landing");

  // ── Form State ────────────────────────────────────────────────────────────
  // Tracks current step in the multi-step form (1–5)
  const [step, setStep] = useState(1);

  // All form field values stored in a single state object
  const [form, setForm] = useState({
    name: "", age: "", gender: "male",
    height: "", weight: "", activity: "moderate",
    goal: "maintain", conditions: ["None"], diet: "Non-Vegetarian",
    allergies: ["None"], cuisine: "Indian", meals: "3"
  });

  // ── Results State ─────────────────────────────────────────────────────────
  const [res, setRes] = useState(null);       // Stores Claude API response
  const [day, setDay] = useState("Monday");   // Selected day in meal plan
  const [tab, setTab] = useState("eat");      // eat | avoid tab in food section
  const [loadIdx, setLoadIdx] = useState(0);  // Loading message index
  const [err, setErr] = useState(null);       // Error message if API fails

  // ── Load Google Fonts ─────────────────────────────────────────────────────
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Fraunces:wght@400;600;700&family=DM+Sans:wght@400;500;600&display=swap";
    document.head.appendChild(link);
    return () => { try { document.head.removeChild(link); } catch (e) {} };
  }, []);

  // ── Cycle Loading Messages ────────────────────────────────────────────────
  useEffect(() => {
    let t;
    if (screen === "loading")
      t = setInterval(() => setLoadIdx(i => (i + 1) % LOAD_MSGS.length), 1800);
    return () => clearInterval(t);
  }, [screen]);

  // ─── HELPER FUNCTIONS ──────────────────────────────────────────────────────

  // Update a single form field
  const up = (f, v) => setForm(p => ({ ...p, [f]: v }));

  // Toggle multi-select options (conditions, allergies)
  const tog = (field, val) => setForm(p => {
    const cur = p[field];
    if (val === "None") return { ...p, [field]: ["None"] };
    const without = cur.filter(x => x !== "None");
    if (without.includes(val)) {
      const next = without.filter(x => x !== val);
      return { ...p, [field]: next.length ? next : ["None"] };
    }
    return { ...p, [field]: [...without, val] };
  });

  // ─── HEALTH CALCULATIONS ──────────────────────────────────────────────────

  // BMI = weight(kg) / height(m)²
  const hm = parseFloat(form.height) / 100;
  const wk = parseFloat(form.weight);
  const ag = parseFloat(form.age);
  const bmi = (hm && wk) ? (wk / (hm * hm)).toFixed(1) : null;

  // BMI category and color
  const bmiCat = !bmi ? "" : bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy Weight" : bmi < 30 ? "Overweight" : "Obese";
  const bmiClr = !bmi ? C.muted : bmi < 18.5 ? "#1565C0" : bmi < 25 ? "#2E7D32" : bmi < 30 ? "#E65100" : "#C62828";

  // BMR using Mifflin-St Jeor Equation
  // Male:   BMR = 10W + 6.25H - 5A + 5
  // Female: BMR = 10W + 6.25H - 5A - 161
  const bmr = (hm && wk && ag)
    ? (form.gender === "male"
      ? 10 * wk + 6.25 * (hm * 100) - 5 * ag + 5
      : 10 * wk + 6.25 * (hm * 100) - 5 * ag - 161)
    : 0;

  // TDEE = BMR × Activity Multiplier
  const tdee = Math.round(bmr * (MULT[form.activity] || 1.55));

  // Goal Calories based on fitness goal
  const goalCal = form.goal === "lose" ? tdee - 500
    : form.goal === "gain" ? tdee + 300 : tdee;

  // Daily water intake recommendation (litres)
  const water = wk
    ? (wk * 0.033 + (["active", "extreme"].includes(form.activity) ? 0.5 : 0)).toFixed(1)
    : "—";

  // ─── FORM VALIDATION ──────────────────────────────────────────────────────
  const canNext = () => {
    if (step === 1) return form.name && form.age && form.gender;
    if (step === 2) return form.height && form.weight && form.activity;
    if (step === 3) return form.goal;
    if (step === 4) return form.conditions.length && form.diet;
    if (step === 5) return form.allergies.length && form.cuisine;
    return true;
  };

  // ─── CLAUDE API CALL ──────────────────────────────────────────────────────
  const callAI = async () => {
    setErr(null);
    setScreen("loading");

    // Build health profile string from form data
    const profile = `Name: ${form.name} | Age: ${form.age} | Gender: ${form.gender}
Height: ${form.height}cm | Weight: ${form.weight}kg | BMI: ${bmi} (${bmiCat})
Activity: ${form.activity} | Goal: ${form.goal}
Medical Conditions: ${form.conditions.join(", ")}
Diet: ${form.diet} | Allergies: ${form.allergies.join(", ")}
Cuisine: ${form.cuisine} | Meals/day: ${form.meals}
Calorie Target: ${goalCal} kcal | Water: ${water}L`;

    try {
      // Send POST request to Claude API
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.REACT_APP_CLAUDE_API_KEY, // Store key in .env file
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4096,
          // System prompt instructs Claude to act as a nutritionist and return JSON only
          system: "You are an expert clinical nutritionist. Return ONLY raw valid JSON — no markdown, no backticks, no extra text.",
          messages: [{
            role: "user",
            content: `Health profile:\n\n${profile}\n\nReturn ONLY this raw JSON structure:
{"health_insights":"2-3 sentence personalized health assessment",
"macro_split":{"protein_g":number,"carbs_g":number,"fat_g":number},
"foods_to_eat":[{"name":"string","category":"Protein|Grain|Vegetable|Fruit|Dairy|Healthy Fat|Beverage","benefit":"string","serving":"string"}],
"foods_to_avoid":[{"name":"string","category":"string","reason":"string","severity":"High|Medium|Low"}],
"meal_plan":{"Monday":{"breakfast":"string","mid_morning":"string","lunch":"string","evening":"string","dinner":"string"},
"Tuesday":{"breakfast":"string","mid_morning":"string","lunch":"string","evening":"string","dinner":"string"},
"Wednesday":{"breakfast":"string","mid_morning":"string","lunch":"string","evening":"string","dinner":"string"},
"Thursday":{"breakfast":"string","mid_morning":"string","lunch":"string","evening":"string","dinner":"string"},
"Friday":{"breakfast":"string","mid_morning":"string","lunch":"string","evening":"string","dinner":"string"},
"Saturday":{"breakfast":"string","mid_morning":"string","lunch":"string","evening":"string","dinner":"string"},
"Sunday":{"breakfast":"string","mid_morning":"string","lunch":"string","evening":"string","dinner":"string"}},
"nutrition_tips":[{"title":"string","description":"string","emoji":"emoji"}],
"supplements":[{"name":"string","benefit":"string","dose":"string"}]}
Requirements: foods_to_eat=14 items, foods_to_avoid=10, nutrition_tips=6, supplements=4.
Respect: diet=${form.diet}, allergies=${form.allergies.join(",")}, conditions=${form.conditions.join(",")}, cuisine=${form.cuisine}.`
          }]
        })
      });

      const data = await r.json();

      // Strip any accidental markdown backticks and parse JSON
      let txt = data.content[0].text.trim().replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      setRes(JSON.parse(txt));
      setScreen("results");

    } catch (e) {
      console.error("API Error:", e);
      setErr("Something went wrong. Please check your API key and try again.");
      setScreen("form");
    }
  };

  // ─── FONT STYLE SHORTHANDS ────────────────────────────────────────────────
  const fs = { fontFamily: "'DM Sans',sans-serif" };
  const hs = { fontFamily: "'Fraunces',serif" };

  // ═══════════════════════════════════════════════════════════════════════════
  // SCREEN 1: LANDING PAGE
  // ═══════════════════════════════════════════════════════════════════════════
  if (screen === "landing") return (
    <div style={{ ...fs, minHeight: "100vh", background: `linear-gradient(160deg,${C.cream} 0%,#E8F5EE 60%,#D4EDDA 100%)`, display: "flex", flexDirection: "column" }}>

      {/* Navigation Bar */}
      <nav style={{ padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 24 }}>🥗</span>
          <span style={{ ...hs, fontSize: 20, fontWeight: 700, color: C.forest }}>NutriAI</span>
        </div>
        <span style={{ fontSize: 12, color: C.green, background: "#fff", padding: "5px 12px", borderRadius: 20, border: `1px solid ${C.border}`, fontWeight: 600 }}>AI-Powered</span>
      </nav>

      {/* Hero Section */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 20px", textAlign: "center" }}>
        <div style={{ width: 80, height: 80, background: `linear-gradient(135deg,${C.forest},${C.green})`, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, marginBottom: 20, boxShadow: `0 10px 28px rgba(26,60,42,0.28)` }}>🌿</div>
        <h1 style={{ ...hs, fontSize: 40, fontWeight: 700, color: C.forest, lineHeight: 1.15, marginBottom: 12, maxWidth: 520 }}>
          Your Personal<br /><span style={{ color: C.green }}>AI Nutritionist</span>
        </h1>
        <p style={{ fontSize: 16, color: C.muted, maxWidth: 440, lineHeight: 1.65, marginBottom: 36 }}>
          Get science-backed, personalized nutrition plans tailored to your body, goals, health conditions, and food preferences.
        </p>

        {/* Feature Tags */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 36 }}>
          {["🍽️ 7-Day Meal Plan", "📊 BMI & Calorie Analysis", "✅ Foods To Eat", "🚫 Foods To Avoid", "💊 Supplement Guide", "🩺 Medical-Aware", "💡 Nutrition Tips", "💧 Hydration Guide"].map(f => (
            <span key={f} style={{ background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 20, padding: "7px 13px", fontSize: 12, color: C.forest, fontWeight: 600, boxShadow: "0 2px 5px rgba(0,0,0,0.05)" }}>{f}</span>
          ))}
        </div>

        {/* CTA Button */}
        <button
          onClick={() => setScreen("form")}
          style={{ background: `linear-gradient(135deg,${C.forest},${C.green})`, color: "#fff", border: "none", borderRadius: 50, padding: "14px 44px", fontSize: 16, fontWeight: 700, cursor: "pointer", boxShadow: `0 8px 22px rgba(26,60,42,0.35)`, fontFamily: "'DM Sans',sans-serif" }}
          onMouseEnter={e => e.currentTarget.style.transform = "scale(1.04)"}
          onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
        >
          Get My Free Nutrition Plan →
        </button>
        <p style={{ marginTop: 10, fontSize: 12, color: C.light }}>Takes ~2 minutes · Fully personalized · Free</p>
      </div>

      {/* Footer */}
      <div style={{ background: C.forest, color: "#8CC4A2", textAlign: "center", padding: "12px", fontSize: 12, fontWeight: 500 }}>
        Powered by Claude AI · Evidence-based · Built for Indian & global dietary needs
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // SCREEN 2: LOADING
  // ═══════════════════════════════════════════════════════════════════════════
  if (screen === "loading") return (
    <div style={{ ...fs, minHeight: "100vh", background: `linear-gradient(135deg,${C.forest} 0%,${C.green} 100%)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff" }}>
      <style>{`@keyframes b{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}`}</style>
      <div style={{ fontSize: 60, marginBottom: 24, animation: "b 2s ease-in-out infinite" }}>🌱</div>
      <h2 style={{ ...hs, fontSize: 24, marginBottom: 8, fontWeight: 600 }}>Building Your NutriPlan</h2>
      <p style={{ fontSize: 14, opacity: 0.82, marginBottom: 32, textAlign: "center", maxWidth: 280 }}>{LOAD_MSGS[loadIdx]}</p>
      {/* Progress Dots */}
      <div style={{ display: "flex", gap: 8 }}>
        {LOAD_MSGS.map((_, i) => (
          <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: i === loadIdx ? C.lime : "rgba(255,255,255,0.3)", transition: "background 0.4s" }} />
        ))}
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // SCREEN 3: MULTI-STEP FORM
  // ═══════════════════════════════════════════════════════════════════════════
  if (screen === "form") {
    // Chip/tag selection style
    const chipSel = (active, danger) => ({
      padding: "7px 13px", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: 600,
      border: `2px solid ${active ? (danger ? C.coral : C.forest) : C.border}`,
      background: active ? (danger ? "#FFF0EC" : C.soft) : "#fff",
      color: active ? (danger ? C.coral : C.forest) : C.muted, transition: "all 0.18s"
    });

    return (
      <div style={{ ...fs, minHeight: "100vh", background: C.cream, display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 14px" }}>

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
          <span style={{ fontSize: 20 }}>🥗</span>
          <span style={{ ...hs, fontSize: 17, fontWeight: 700, color: C.forest }}>NutriAI</span>
        </div>

        {/* Progress Bar */}
        <div style={{ width: "100%", maxWidth: 520, marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.light, marginBottom: 6 }}>
            <span>Step {step} of 5</span><span>{Math.round((step / 5) * 100)}% complete</span>
          </div>
          <div style={{ background: C.border, borderRadius: 4, height: 5 }}>
            <div style={{ background: `linear-gradient(90deg,${C.forest},${C.lime})`, borderRadius: 4, height: "100%", width: `${(step / 5) * 100}%`, transition: "width 0.4s ease" }} />
          </div>
        </div>

        {/* Step Circles */}
        <div style={{ display: "flex", gap: 7, marginBottom: 18 }}>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} style={{ width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, background: i + 1 < step ? C.green : i + 1 === step ? C.forest : C.border, color: i + 1 <= step ? "#fff" : C.light, transition: "all 0.3s" }}>
              {i + 1 < step ? "✓" : i + 1}
            </div>
          ))}
        </div>

        {/* Form Card */}
        <div style={{ width: "100%", maxWidth: 520, background: "#fff", borderRadius: 20, padding: "24px 20px", boxShadow: "0 4px 18px rgba(0,0,0,0.07)" }}>

          {/* ── STEP 1: Personal Details ── */}
          {step === 1 && <>
            <h2 style={{ ...hs, fontSize: 20, color: C.forest, marginBottom: 4 }}>Tell us about yourself</h2>
            <p style={{ color: C.light, marginBottom: 20, fontSize: 13 }}>Basic info to personalize your plan</p>
            <label style={lbl}>Full Name</label>
            <input style={{ ...inp, marginBottom: 14 }} value={form.name} onChange={e => up("name", e.target.value)} placeholder="Enter your name" />
            <label style={lbl}>Age</label>
            <input style={{ ...inp, marginBottom: 14 }} type="number" value={form.age} onChange={e => up("age", e.target.value)} placeholder="e.g. 22" min="10" max="100" />
            <label style={lbl}>Gender</label>
            <div style={{ display: "flex", gap: 10 }}>
              {["male", "female", "other"].map(g => (
                <div key={g} onClick={() => up("gender", g)} style={{ flex: 1, padding: "10px", border: `2px solid ${form.gender === g ? C.forest : C.border}`, borderRadius: 12, textAlign: "center", cursor: "pointer", background: form.gender === g ? C.soft : "#fff", fontWeight: 600, fontSize: 13, color: form.gender === g ? C.forest : C.muted, transition: "all 0.2s" }}>
                  {g === "male" ? "👨 Male" : g === "female" ? "👩 Female" : "🧑 Other"}
                </div>
              ))}
            </div>
          </>}

          {/* ── STEP 2: Body Stats ── */}
          {step === 2 && <>
            <h2 style={{ ...hs, fontSize: 20, color: C.forest, marginBottom: 4 }}>Your Body Stats</h2>
            <p style={{ color: C.light, marginBottom: 20, fontSize: 13 }}>Used for BMI & calorie calculations</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
              <div><label style={lbl}>Height (cm)</label><input style={inp} type="number" value={form.height} onChange={e => up("height", e.target.value)} placeholder="e.g. 170" /></div>
              <div><label style={lbl}>Weight (kg)</label><input style={inp} type="number" value={form.weight} onChange={e => up("weight", e.target.value)} placeholder="e.g. 65" /></div>
            </div>
            {/* Real-time BMI Display */}
            {bmi && (
              <div style={{ background: C.soft, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: "11px 14px", marginBottom: 14, display: "flex", alignItems: "center", gap: 14 }}>
                <div><div style={{ fontSize: 24, fontWeight: 700, color: bmiClr, ...hs }}>{bmi}</div><div style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>BMI</div></div>
                <div style={{ width: 1, height: 32, background: C.border }} />
                <div><div style={{ fontSize: 14, fontWeight: 700, color: bmiClr }}>{bmiCat}</div><div style={{ fontSize: 11, color: C.light }}>Body Mass Index</div></div>
              </div>
            )}
            <label style={lbl}>Activity Level</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {ACTIVITY.map(al => (
                <div key={al.v} onClick={() => up("activity", al.v)} style={{ padding: "10px 13px", border: `2px solid ${form.activity === al.v ? C.forest : C.border}`, borderRadius: 12, cursor: "pointer", background: form.activity === al.v ? C.soft : "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", transition: "all 0.2s" }}>
                  <span style={{ fontWeight: 600, fontSize: 13, color: form.activity === al.v ? C.forest : C.text }}>{al.l}</span>
                  <span style={{ fontSize: 11, color: C.light }}>{al.d}</span>
                </div>
              ))}
            </div>
          </>}

          {/* ── STEP 3: Fitness Goal ── */}
          {step === 3 && <>
            <h2 style={{ ...hs, fontSize: 20, color: C.forest, marginBottom: 4 }}>What's Your Goal?</h2>
            <p style={{ color: C.light, marginBottom: 20, fontSize: 13 }}>This shapes your entire nutrition strategy</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {GOALS.map(g => (
                <div key={g.v} onClick={() => up("goal", g.v)} style={{ padding: "13px 15px", border: `2px solid ${form.goal === g.v ? C.forest : C.border}`, borderRadius: 14, cursor: "pointer", background: form.goal === g.v ? C.soft : "#fff", display: "flex", gap: 12, alignItems: "center", transition: "all 0.2s", boxShadow: form.goal === g.v ? `0 2px 9px rgba(26,60,42,0.12)` : "none" }}>
                  <span style={{ fontSize: 20, flexShrink: 0 }}>{g.e}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: form.goal === g.v ? C.forest : C.text }}>{g.l}</div>
                    <div style={{ fontSize: 12, color: C.light }}>{g.d}</div>
                  </div>
                  {form.goal === g.v && <div style={{ width: 18, height: 18, borderRadius: "50%", background: C.forest, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, flexShrink: 0 }}>✓</div>}
                </div>
              ))}
            </div>
          </>}

          {/* ── STEP 4: Health Profile ── */}
          {step === 4 && <>
            <h2 style={{ ...hs, fontSize: 20, color: C.forest, marginBottom: 4 }}>Health Profile</h2>
            <p style={{ color: C.light, marginBottom: 18, fontSize: 13 }}>For medically-aware recommendations</p>
            <label style={lbl}>Medical Conditions — select all that apply</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 18 }}>
              {CONDITIONS.map(c => <div key={c} onClick={() => tog("conditions", c)} style={chipSel(form.conditions.includes(c), false)}>{c}</div>)}
            </div>
            <label style={lbl}>Dietary Preference</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {DIETS.map(d => <div key={d} onClick={() => up("diet", d)} style={chipSel(form.diet === d, false)}>{d}</div>)}
            </div>
          </>}

          {/* ── STEP 5: Food Preferences ── */}
          {step === 5 && <>
            <h2 style={{ ...hs, fontSize: 20, color: C.forest, marginBottom: 4 }}>Food Preferences</h2>
            <p style={{ color: C.light, marginBottom: 18, fontSize: 13 }}>Almost done — what can't you eat?</p>
            <label style={lbl}>Food Allergies / Intolerances</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 18 }}>
              {ALLERGIES.map(a => <div key={a} onClick={() => tog("allergies", a)} style={chipSel(form.allergies.includes(a), true)}>{a}</div>)}
            </div>
            <label style={lbl}>Preferred Cuisine</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 18 }}>
              {CUISINES.map(c => <div key={c} onClick={() => up("cuisine", c)} style={chipSel(form.cuisine === c, false)}>{c}</div>)}
            </div>
            <label style={lbl}>Meals Per Day</label>
            <div style={{ display: "flex", gap: 10 }}>
              {["3", "4", "5"].map(m => (
                <div key={m} onClick={() => up("meals", m)} style={{ flex: 1, padding: "10px", border: `2px solid ${form.meals === m ? C.forest : C.border}`, borderRadius: 12, textAlign: "center", cursor: "pointer", background: form.meals === m ? C.soft : "#fff", fontWeight: 700, fontSize: 15, color: form.meals === m ? C.forest : C.muted, transition: "all 0.2s" }}>{m}</div>
              ))}
            </div>
          </>}

          {/* Error Message */}
          {err && <p style={{ color: C.coral, fontSize: 13, marginTop: 10, textAlign: "center" }}>{err}</p>}

          {/* Navigation Buttons */}
          <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
            <button onClick={() => step > 1 ? setStep(s => s - 1) : setScreen("landing")} style={{ flex: 1, padding: "11px", borderRadius: 12, border: `1.5px solid ${C.border}`, background: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", color: C.muted, fontFamily: "'DM Sans',sans-serif" }}>← Back</button>
            {step < 5
              ? <button onClick={() => canNext() && setStep(s => s + 1)} style={{ flex: 2, padding: "11px", borderRadius: 12, border: "none", background: canNext() ? `linear-gradient(135deg,${C.forest},${C.green})` : "#E0E0E0", color: canNext() ? "#fff" : "#aaa", fontWeight: 700, fontSize: 13, cursor: canNext() ? "pointer" : "not-allowed", fontFamily: "'DM Sans',sans-serif" }}>Continue →</button>
              : <button onClick={canNext() ? callAI : undefined} style={{ flex: 2, padding: "11px", borderRadius: 12, border: "none", background: canNext() ? `linear-gradient(135deg,${C.forest},${C.green})` : "#E0E0E0", color: canNext() ? "#fff" : "#aaa", fontWeight: 700, fontSize: 13, cursor: canNext() ? "pointer" : "not-allowed", fontFamily: "'DM Sans',sans-serif", boxShadow: canNext() ? `0 4px 14px rgba(26,60,42,0.3)` : "none" }}>🌱 Generate My Plan</button>
            }
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SCREEN 4: RESULTS DASHBOARD
  // ═══════════════════════════════════════════════════════════════════════════
  if (screen === "results" && res) {

    // Macro data for pie chart
    const macroData = [
      { name: "Protein", value: res.macro_split?.protein_g || 0, fill: C.forest },
      { name: "Carbs", value: res.macro_split?.carbs_g || 0, fill: C.lime },
      { name: "Fat", value: res.macro_split?.fat_g || 0, fill: C.gold },
    ];

    // Health stats cards data
    const stats = [
      { icon: "⚖️", label: "BMI", value: bmi, sub: bmiCat, clr: bmiClr },
      { icon: "🔥", label: "Daily Calories", value: goalCal, sub: "kcal target", clr: C.coral },
      { icon: "💧", label: "Daily Water", value: `${water}L`, sub: "hydration target", clr: "#1565C0" },
      { icon: "❤️", label: "Basal Metabolic Rate", value: Math.round(bmr), sub: "kcal at rest", clr: C.purple },
    ];

    // Reusable section wrapper
    const sec = (icon, title, children) => (
      <div style={{ background: "#fff", borderRadius: 16, padding: "18px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", marginBottom: 14 }}>
        <h3 style={{ ...hs, fontSize: 16, color: C.forest, marginBottom: 12 }}>{icon} {title}</h3>
        {children}
      </div>
    );

    return (
      <div style={{ ...fs, minHeight: "100vh", background: C.cream }}>

        {/* Results Header */}
        <div style={{ background: `linear-gradient(135deg,${C.forest} 0%,#2E6E50 60%,${C.green} 100%)`, color: "#fff", padding: "24px 18px 20px", textAlign: "center" }}>
          <div style={{ fontSize: 34, marginBottom: 6 }}>🎉</div>
          <h1 style={{ ...hs, fontSize: 23, marginBottom: 7, fontWeight: 700 }}>Your NutriPlan is Ready, {form.name}!</h1>
          <p style={{ opacity: 0.85, fontSize: 13, maxWidth: 480, margin: "0 auto", lineHeight: 1.6 }}>{res.health_insights}</p>
        </div>

        <div style={{ maxWidth: 660, margin: "0 auto", padding: "16px 12px" }}>

          {/* Stats Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
            {stats.map(s => (
              <div key={s.label} style={{ background: "#fff", borderRadius: 14, padding: "13px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)", borderTop: `4px solid ${s.clr}` }}>
                <div style={{ fontSize: 18, marginBottom: 3 }}>{s.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: s.clr, ...hs }}>{s.value}</div>
                <div style={{ fontSize: 11, color: C.light, fontWeight: 600, marginTop: 1 }}>{s.sub}</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Macronutrient Chart Section */}
          {sec("📊", "Daily Macronutrient Targets",
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 120, height: 120, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={macroData} cx="50%" cy="50%" innerRadius={34} outerRadius={52} dataKey="value" paddingAngle={4}>
                      {macroData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                    </Pie>
                    <Tooltip formatter={v => `${v}g`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ flex: 1 }}>
                {macroData.map(m => {
                  const tot = macroData.reduce((a, b) => a + b.value, 0);
                  const pct = tot ? Math.round((m.value / tot) * 100) : 0;
                  return (
                    <div key={m.name} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
                      <div style={{ width: 9, height: 9, borderRadius: 2, background: m.fill, flexShrink: 0 }} />
                      <div style={{ flex: 1, fontSize: 12, fontWeight: 600, color: C.text }}>{m.name}</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: m.fill }}>{m.value}g</div>
                      <div style={{ width: 60, background: C.border, borderRadius: 4, height: 6 }}>
                        <div style={{ width: `${pct}%`, background: m.fill, height: "100%", borderRadius: 4 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Food Recommendations Section */}
          {sec("🥗", "Food Recommendations",
            <>
              {/* Tab Toggle */}
              <div style={{ display: "flex", background: C.cream, borderRadius: 12, padding: 3, marginBottom: 16 }}>
                {[["eat", "✅ Foods to Eat"], ["avoid", "🚫 Foods to Avoid"]].map(([v, l]) => (
                  <div key={v} onClick={() => setTab(v)} style={{ flex: 1, padding: "8px", textAlign: "center", borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 12, background: tab === v ? (v === "eat" ? C.forest : "#C62828") : "transparent", color: tab === v ? "#fff" : C.muted, transition: "all 0.2s" }}>{l}</div>
                ))}
              </div>

              {/* Foods to Eat */}
              {tab === "eat" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {(res.foods_to_eat || []).map((f, i) => (
                    <div key={i} style={{ background: C.soft, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 3 }}>
                        <span style={{ fontWeight: 700, fontSize: 12, color: C.forest }}>{f.name}</span>
                        <span style={{ fontSize: 9, background: CAT_COLORS[f.category] || C.green, color: "#fff", padding: "2px 6px", borderRadius: 8, flexShrink: 0, marginLeft: 3, fontWeight: 700 }}>{f.category}</span>
                      </div>
                      <div style={{ fontSize: 11, color: C.muted, marginBottom: 3, lineHeight: 1.4 }}>{f.benefit}</div>
                      <div style={{ fontSize: 10, color: C.light, fontWeight: 600 }}>📏 {f.serving}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Foods to Avoid */}
              {tab === "avoid" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {(res.foods_to_avoid || []).map((f, i) => (
                    <div key={i} style={{ background: "#FFF5F4", border: "1.5px solid #FFCCBC", borderRadius: 12, padding: "10px", display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <div style={{ width: 7, height: 7, borderRadius: "50%", background: SEV[f.severity] || C.coral, marginTop: 4, flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                          <span style={{ fontWeight: 700, fontSize: 12, color: C.coral }}>{f.name}</span>
                          <span style={{ fontSize: 10, color: SEV[f.severity] || C.coral, fontWeight: 700 }}>{f.severity} Risk</span>
                        </div>
                        <div style={{ fontSize: 11, color: "#8B4040", lineHeight: 1.4 }}>{f.reason}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* 7-Day Meal Plan Section */}
          {sec("📅", "Your 7-Day Meal Plan",
            <>
              {/* Day Selector */}
              <div style={{ display: "flex", gap: 5, overflowX: "auto", marginBottom: 14, paddingBottom: 3 }}>
                {DAYS.map(d => (
                  <div key={d} onClick={() => setDay(d)} style={{ flexShrink: 0, padding: "6px 11px", borderRadius: 18, cursor: "pointer", fontWeight: 700, fontSize: 11, background: day === d ? C.forest : C.cream, color: day === d ? "#fff" : C.muted, border: `2px solid ${day === d ? C.forest : C.border}`, transition: "all 0.2s" }}>
                    {d.slice(0, 3)}
                  </div>
                ))}
              </div>

              {/* Meal Cards for Selected Day */}
              {res.meal_plan?.[day] && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {Object.entries(res.meal_plan[day]).map(([meal, desc]) => (
                    <div key={meal} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 12px", background: C.soft, borderRadius: 12, border: `1px solid ${C.border}` }}>
                      <span style={{ fontSize: 16, flexShrink: 0 }}>{MEAL_META[meal]?.icon || "🍴"}</span>
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: C.light, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 }}>{MEAL_META[meal]?.label || meal}</div>
                        <div style={{ fontSize: 12, color: C.text, lineHeight: 1.5 }}>{desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Nutrition Tips Section */}
          {sec("💡", "Personalized Nutrition Tips",
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
              {(res.nutrition_tips || []).map((t, i) => (
                <div key={i} style={{ background: `linear-gradient(135deg,${C.soft},#F0FFF4)`, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "12px" }}>
                  <div style={{ fontSize: 20, marginBottom: 5 }}>{t.emoji}</div>
                  <div style={{ fontWeight: 700, fontSize: 12, color: C.forest, marginBottom: 3 }}>{t.title}</div>
                  <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.5 }}>{t.description}</div>
                </div>
              ))}
            </div>
          )}

          {/* Supplements Section */}
          {sec("💊", "Recommended Supplements",
            <>
              <p style={{ fontSize: 11, color: C.light, marginBottom: 10, marginTop: -8 }}>⚠️ Consult a healthcare professional before starting any supplement.</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(res.supplements || []).map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, padding: "10px 12px", background: "#F8F4FF", border: "1.5px solid #E1D4F4", borderRadius: 12, alignItems: "center" }}>
                    <span style={{ fontSize: 18 }}>💊</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 12, color: "#4A1580" }}>{s.name}</div>
                      <div style={{ fontSize: 11, color: "#7A6A8A", lineHeight: 1.4 }}>{s.benefit}</div>
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "#7B1FA2", background: "#EDE7F6", padding: "3px 9px", borderRadius: 8, flexShrink: 0, whiteSpace: "nowrap" }}>{s.dose}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            <button
              onClick={() => {
                // Reset all state and return to landing
                setScreen("landing"); setStep(1); setRes(null);
                setForm({ name: "", age: "", gender: "male", height: "", weight: "", activity: "moderate", goal: "maintain", conditions: ["None"], diet: "Non-Vegetarian", allergies: ["None"], cuisine: "Indian", meals: "3" });
              }}
              style={{ flex: 1, padding: "11px", borderRadius: 12, border: `2px solid ${C.forest}`, background: "#fff", color: C.forest, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>
              ↺ New Plan
            </button>
            <button onClick={() => window.print()} style={{ flex: 1, padding: "11px", borderRadius: 12, border: "none", background: `linear-gradient(135deg,${C.forest},${C.green})`, color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>
              🖨️ Print / Save
            </button>
          </div>

        </div>
      </div>
    );
  }

  return null;
}