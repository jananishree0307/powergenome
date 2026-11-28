# PowerGenome — Residential Energy Consumption Intelligence System

**Understand Your Energy. Predict Your Bills. Save Smarter.**

PowerGenome is a frontend-only React + Vite + Tailwind CSS application designed to help households estimate next month's electricity bill in Indian Rupees (₹), understand estimated appliance-level consumption (kWh), simulate savings scenarios, track usage history, and identify straightforward ways to reduce electricity costs.

---

## Features Implemented

1. **Dashboard**
   - Empty state prior to user input (no fake or preloaded history).
   - Summary KPIs: Predicted Next Month Bill (`₹`), Previous Month Bill (`₹`), Current Consumption (`kWh`), Bill Change (`%` & `₹`), Estimated Monthly Savings (`₹`), and a project-defined Energy Efficiency Score (`0–100`, explicitly labelled as not an official certification).
   - Charts for Monthly Consumption (`kWh`), Previous vs Predicted Bill (`₹`), and Estimated Appliance-Wise Consumption (`kWh/month`), plus top alerts.

2. **Household Information Form**
   - Collects billing month, family size, house area (sq. ft.), average temperature (°C), rooftop solar availability, units consumed (`kWh`), previous month's bill (`₹`), and 9 household appliance categories with quantity, daily hours, and optional wattage (using sensible defaults if left blank).
   - Full client-side validation, inline errors, loading state, and `localStorage` persistence.

3. **Bill Prediction**
   - Displays next month's estimated bill (`₹`), expected consumption (`kWh`), difference vs previous month (`₹` & `%`), and a transparent slab-by-slab breakdown.
   - Clearly labelled **"Demo / Baseline estimate"** until an ML model is connected.
   - Uncertainty ranges are rendered **only** if provided by a connected model.
   - Includes a printable **"Download Report"** view (`window.print()`).

4. **Appliance Intelligence**
   - Clearly separates **Estimated Appliance Usage** (`watts × hours × 30 / 1000`, labelled **Estimated**) from **Model Feature Importance**.
   - Highlights highest-consuming appliances, unusually long daily usage hours, and actionable reduction tips.
   - Reads precomputed SHAP values from `public/model/feature_importance.json` when available; otherwise hides SHAP charts and displays **"ML model not connected yet"**.

5. **Smart Recommendations**
   - Generates recommendations strictly from the user's entered appliance data (no generic fake entries), showing reason, suggested action, estimated monthly savings (`₹`), and priority (`High` / `Medium` / `Low`).
   - Tracks completed recommendations in `localStorage` with an adoption progress bar and total savings achieved.

6. **Smart Alerts**
   - Evaluates Bill Spike, Excessive AC Usage, Energy Wastage, Seasonal Alert, and Savings Opportunity alerts with `High` / `Medium` / `Low` severity filters, dismissal support, sidebar badge counter, and clear trigger explanations.

7. **Energy Savings Simulator**
   - Interactive daily-hour sliders starting from entered appliance hours with live kWh reduction, monthly ₹ savings, and updated bill calculations, all labelled **"Simulation"**.
   - Saves and compares up to 3 scenarios side by side in a table and bar chart.

8. **Usage History**
   - User-entered monthly records (`month`, `year`, `units kWh`, `bill ₹`) persisted in `localStorage` with add, edit, delete, CSV export, trend charts, previous vs current comparison, and seasonal patterns unlocked at 6+ months.

9. **Energy Efficiency Score**
   - Circular gauge (`0–100`) computed transparently in `src/utils/efficiencyScore.js` from units per person, units per sq. ft., AC & water heater hours, high-load appliances, and solar availability, with factor breakdown, improvement tips, and historical progression when 2+ months are logged.

---

## Project Structure

```text
├── public/
│   └── model/
│       └── feature_importance.example.json   # Schema template for precomputed SHAP values
├── src/
│   ├── components/                           # Shared layout, DataTag, EmptyState
│   ├── config/
│   │   └── tariff.js                         # Editable sample slab rates (verify before real use)
│   ├── context/
│   │   └── EnergyContext.tsx                 # Shared state + localStorage sync
│   ├── pages/                                # Dashboard, HouseholdForm, BillPrediction, ApplianceIntelligence, ComingSoonPage
│   ├── services/
│   │   └── predictionService.js              # All prediction, tariff, and feature-importance loading logic
│   ├── types/
│   │   └── energy.ts                         # TypeScript types
│   ├── utils/                                # Appliance defaults, efficiencyScore.js, formatters, sessionManager.js
└── package.json
```

---

## Session & History Architecture (`src/utils/sessionManager.js`)

PowerGenome keeps active session state and permanent history strictly separated in `localStorage`:

- **`powergenome_current`** (active session): Created only when you click **Calculate My Next Bill** (holding your form inputs, appliance inputs, latest prediction, recommendation progress, simulator scenarios, and dismissed alerts). Re-calculating in the same session replaces `powergenome_current` cleanly without duplicating history.
- **`powergenome_history`** (permanent archive): Never cleared automatically. Stores both archived session predictions (`Predicted (baseline)`) and manually logged monthly bills (`Actual (user-entered)`).

### Lifecycle Rules
1. **On app open / refresh (`initSession()`)**: Runs once before the first render. If `powergenome_current` holds a completed prediction, it archives ONE duplicate-safe record into `powergenome_history` and shows a toast (`"Your previous session was saved to Usage History."`). Partial uncalculated inputs are discarded. `powergenome_current` is deleted so every visit starts blank.
2. **Reset Form (`resetCurrentSession()`)**: Prompts for confirmation, archives any completed prediction to `powergenome_history` first, clears `powergenome_current`, resets all active pages, and returns to a blank Household Information form.

---

## Running & Building Locally

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Type-check
npm run lint

# Build production bundle
npm run build
```

---

## Customizing Tariff Rates

Edit `src/config/tariff.js` to adjust the domestic consumption slabs (`ratePerKwh`), `fixedMonthlyCharge`, `electricityDutyPercent`, or solar offset settings. All rates included in the repository are **sample rates — verify before real use**.

---

## Connecting Your Trained ML Model Later

All prediction logic is isolated inside `src/services/predictionService.js` so you do not need to modify UI components:

1. **Connect Prediction API**:
   Update `predictElectricityBill(householdInput)` in `src/services/predictionService.js` to send `householdInput` to your backend endpoint (e.g. FastAPI / Flask serving a scikit-learn or XGBoost regressor) and return:
   - `predictedBill`, `expectedKwh`, `differenceAmount`, `differencePercent`
   - `isBaselineDemo: false` and `modelBadge: 'ML Model Prediction'`
   - `uncertaintyRange: [lowerInr, upperInr]` (if your model outputs prediction intervals — the Bill Prediction page automatically renders it when non-null).

2. **Enable "What Influences Your Bill" SHAP Chart**:
   Export your model's precomputed feature-importance / SHAP values to `public/model/feature_importance.json` following the schema in `public/model/feature_importance.example.json`:
   ```json
   {
     "modelName": "XGBoost Residential Bill Regressor",
     "generatedAt": "2026-03-01",
     "features": [
       {
         "feature": "unitsConsumed",
         "label": "Previous Monthly Units (kWh)",
         "importance": 0.42,
         "direction": "increases"
       }
     ]
   }
   ```
   Once `public/model/feature_importance.json` is present, the Appliance Intelligence page automatically loads it and renders the **"What influences your bill"** chart.
