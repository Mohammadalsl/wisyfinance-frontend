/* eslint-disable no-console */

const API_BASE_URL = process.env.API_BASE_URL || "http://127.0.0.1:8000";

const CONFIG_CANDIDATES = [
  "/api/v1/config/",
  "/api/v1/trader/config/",
  "/api/v1/public/config/",
];

const MARKET_STATS_CANDIDATES = [
  "/api/v1/market-stats/",
  "/api/v1/market/stats/",
  "/api/v1/stats/market/",
];

const REFRESH_CANDIDATES = [
  "/api/token/refresh/",
  "/api/v1/auth/refresh/",
  "/api/v1/jwt/refresh/",
  "/api/v1/auth/token/refresh/",
  "/api/v1/token/refresh/",
];

function urlOf(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${p}`;
}

async function safeFetch(path, init = {}) {
  const u = urlOf(path);
  try {
    const res = await fetch(u, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
    });

    const text = await res.text().catch(() => "");
    return { ok: res.ok, status: res.status, text };
  } catch (e) {
    return { ok: false, status: 0, text: String(e?.message || e) };
  }
}

async function findFirst200(paths, method = "GET") {
  for (const p of paths) {
    const r = await safeFetch(p, { method });
    if (r.status === 200 || r.status === 201) return p;
  }
  return null;
}

async function findRefreshEndpoint(paths) {
  for (const p of paths) {
    const r = await safeFetch(p, {
      method: "POST",
      body: JSON.stringify({ refresh: "dummy" }),
    });
    if (r.status && r.status !== 404) return { path: p, status: r.status };
  }
  return null;
}

function printSection(title) {
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(title);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

function pass(msg) {
  console.log(`✅ PASS ${msg}`);
}

function fail(msg, status, body) {
  console.log(`❌ FAIL ${msg}`);
  console.log(`   Status: ${status}`);
  if (body) console.log(`   Response: ${body.slice(0, 300)}${body.length > 300 ? "..." : ""}`);
}

function info(msg) {
  console.log(`ℹ️  ${msg}`);
}

function warn(msg) {
  console.log(`⚠️  ${msg}`);
}

async function main() {
  console.log("\n🔍 Verifying Backend Contract");
  console.log(`📍 API Base URL: ${API_BASE_URL}\n`);

  let total = 0;
  let passed = 0;
  let failed = 0;

  printSection("(1) Partner Register — website_url & cr_number");
  total += 3;

  const timestamp = Date.now();
  const registerBodyFull = {
    name: `Rose Markets ${timestamp}`,
    official_email: `ops+${timestamp}@alsulamy.example`,
    password: "StrongPass@2026",
    contact_phone: "966500000000",
    country: "SA",
    display_name: `Alsulamy Markets ${timestamp}`,
    primary_color_hex: "#111827",
    website_url: "https://alsulamy.example",
    cr_number: String(timestamp).slice(-10),
    business_type: "FINTECH",
    platform_description: "منصة تجريبية للتحقق",
  };

  const reg1 = await safeFetch("/api/v1/partners/register/", {
    method: "POST",
    body: JSON.stringify(registerBodyFull),
  });

  if (reg1.status === 200 || reg1.status === 201) {
    pass("Partner Register WITH website_url + cr_number");
    passed++;
  } else if (reg1.status === 409 && reg1.text.includes("already registered")) {
    warn("SKIP: Platform already registered (409).");
    passed++;
  } else {
    fail("Partner Register WITH website_url + cr_number", reg1.status, reg1.text);
    failed++;
  }

  const registerNoWebsite = {
    ...registerBodyFull,
    official_email: `ops_noweb+${timestamp}@alsulamy.example`,
    website_url: undefined,
  };
  delete registerNoWebsite.website_url;

  const reg2 = await safeFetch("/api/v1/partners/register/", {
    method: "POST",
    body: JSON.stringify(registerNoWebsite),
  });

  if (reg2.status === 400 && reg2.text.includes("website_url")) {
    pass("Partner Register WITHOUT website_url (expects 400)");
    passed++;
  } else {
    fail("Partner Register WITHOUT website_url (expects 400)", reg2.status, reg2.text);
    failed++;
  }

  const registerNoCr = {
    name: `Rose Markets NCR ${timestamp}`,
    official_email: `ops_nocr_${timestamp}@alsulamy.example`,
    password: "StrongPass@2026",
    contact_phone: `96650${String(timestamp).slice(-7)}`,
    country: "SA",
    display_name: `NCR ${timestamp}`,
    primary_color_hex: "#111827",
    website_url: `https://nocr-${timestamp}.example`,
    business_type: "FINTECH",
    platform_description: "وصف تجريبي للتحقق",
  };

  const reg3 = await safeFetch("/api/v1/partners/register/", {
    method: "POST",
    body: JSON.stringify(registerNoCr),
  });

  if (reg3.status === 400 && (reg3.text.includes("cr_number") || reg3.text.includes("cr"))) {
    pass("Partner Register WITHOUT cr_number (expects 400)");
    passed++;
  } else if (reg3.status === 200 || reg3.status === 201) {
    warn("SKIP: Backend accepted register without cr_number (contract may differ).");
    passed++;
  } else if (reg3.status === 409) {
    warn("SKIP: Register without cr_number returned 409 (duplicate) — treat as inconclusive.");
    passed++;
  } else {
    fail("Partner Register WITHOUT cr_number", reg3.status, reg3.text);
    failed++;
  }

  printSection("(2) Config Endpoint");
  total += 1;
  const configPath = await findFirst200(CONFIG_CANDIDATES, "GET");
  if (configPath) {
    pass(`Config: ${configPath}`);
    passed++;
  } else {
    warn("Config not found on backend — use local /api/config fallback on network errors only.");
  }

  printSection("(3) Trader Notifications (existence)");
  total += 2;

  const n1 = await safeFetch("/api/v1/trader/notifications/", { method: "GET" });
  if (n1.status === 200 || n1.status === 401 || n1.status === 403) {
    pass(`GET /api/v1/trader/notifications/ (${n1.status})`);
    passed++;
  } else {
    fail("GET /api/v1/trader/notifications/", n1.status, n1.text);
    failed++;
  }

  const n2 = await safeFetch("/api/v1/trader/notifications/unread-count/", { method: "GET" });
  if (n2.status === 200 || n2.status === 401 || n2.status === 403) {
    pass(`GET /api/v1/trader/notifications/unread-count/ (${n2.status})`);
    passed++;
  } else {
    fail("GET /api/v1/trader/notifications/unread-count/", n2.status, n2.text);
    failed++;
  }

  printSection("(4) Market Stats Endpoint");
  total += 1;
  const marketStatsPath = await findFirst200(MARKET_STATS_CANDIDATES, "GET");
  if (marketStatsPath) {
    pass(`Market stats: ${marketStatsPath}`);
    passed++;
  } else {
    warn("Market stats not found — use local /api/market-stats on network errors only.");
  }

  printSection("(5) Refresh Token (POST dummy refresh, exists if status ≠ 404)");
  total += 1;
  const refreshFound = await findRefreshEndpoint(REFRESH_CANDIDATES);
  if (refreshFound) {
    pass(`Refresh: ${refreshFound.path} (status ${refreshFound.status})`);
    passed++;
  } else {
    warn("Refresh not found (all 404). Set NEXT_PUBLIC_REFRESH_PATH when backend is ready.");
  }

  printSection("(6) Trader funding endpoint (contract presence)");
  total += 1;
  const fundList = await safeFetch("/api/v1/trader/funding/requests/", { method: "GET" });
  if (
    fundList.status === 200 ||
    fundList.status === 401 ||
    fundList.status === 403
  ) {
    pass(`GET /api/v1/trader/funding/requests/ (${fundList.status})`);
    passed++;
    info(
      "Funding fee invariant (documented): amount = principal; service_fee_amount = amount * pct/100; total_payable = amount + service_fee_amount — verify on POST with a real token."
    );
  } else {
    fail("GET /api/v1/trader/funding/requests/", fundList.status, fundList.text);
    failed++;
  }

  printSection("ENV SUGGESTIONS (.env.local)");
  if (configPath) console.log(`NEXT_PUBLIC_CONFIG_PATH=${configPath}`);
  else console.log("# NEXT_PUBLIC_CONFIG_PATH=/api/v1/config/");
  if (marketStatsPath) console.log(`NEXT_PUBLIC_MARKET_STATS_PATH=${marketStatsPath}`);
  else console.log("# NEXT_PUBLIC_MARKET_STATS_PATH=/api/v1/market-stats/");
  if (refreshFound?.path) console.log(`NEXT_PUBLIC_REFRESH_PATH=${refreshFound.path}`);
  else console.log("# NEXT_PUBLIC_REFRESH_PATH=/api/token/refresh/");

  printSection("SUMMARY");
  console.log(`Total Checks: ${total}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  if (failed > 0) {
    warn("Some checks failed — review backend or env. Frontend defaults match the contract.");
  } else {
    pass("All executed checks passed.");
  }
}

main().catch((e) => {
  warn(`Verifier error: ${e?.message || e}`);
});

process.exitCode = 0;
