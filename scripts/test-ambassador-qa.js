const http = require("http");

function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, headers: res.headers, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });
    req.on("error", reject);
    if (body) req.write(typeof body === "string" ? body : JSON.stringify(body));
    req.end();
  });
}

function assert(cond, msg) {
  if (!cond) {
    console.error("❌ ASSERTION FAILED:", msg);
    process.exit(1);
  }
}

async function runQA() {
  console.log("==================================================");
  console.log("🚀 STARTING WEEK 2 CAMPUS AMBASSADOR QA SUITE");
  console.log("==================================================");

  // 1. Unauthenticated access must fail (401)
  console.log("\n[TEST 1] Unauthenticated access check...");
  const unauthOverview = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/ambassador/dashboard/overview",
    method: "GET",
  });
  assert(unauthOverview.status === 401, `Expected 401, got ${unauthOverview.status}`);
  console.log("✅ TEST 1 PASSED: Unauthenticated request blocked with HTTP 401.");

  // 2. Login as Approved Ambassador
  console.log("\n[TEST 2] Logging in as Approved Ambassador (ambassador@hackkro.com)...");
  const loginRes = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/ambassador/auth/login",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    { email: "ambassador@hackkro.com", password: "ambassador123" }
  );
  assert(loginRes.status === 200 && loginRes.data.success, "Approved login failed");
  const token = loginRes.data.token;
  console.log("✅ TEST 2 PASSED: Approved ambassador logged in. Code:", loginRes.data.ambassador.referralCode);

  // 3. Pending Ambassador Access Gating (403)
  console.log("\n[TEST 3] Testing Pending Ambassador gating (pending.ca@campus.edu)...");
  const pendingLogin = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/ambassador/auth/login",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    { email: "pending.ca@campus.edu", password: "campus123" }
  );
  assert(pendingLogin.status === 200, "Pending login failed");
  const pendingToken = pendingLogin.data.token;

  const pendingOverview = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/ambassador/dashboard/overview",
    method: "GET",
    headers: { Authorization: `Bearer ${pendingToken}` },
  });
  assert(pendingOverview.status === 403, `Expected 403 for pending ambassador, got ${pendingOverview.status}`);
  console.log("✅ TEST 3 PASSED: Pending ambassador blocked from overview/tools (HTTP 403).");

  // 4. Overview & Profile Validation
  console.log("\n[TEST 4] Fetching overview metrics & testing profile validation...");
  const overviewRes = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/ambassador/dashboard/overview",
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(overviewRes.status === 200 && overviewRes.data.success, "Overview failed");
  console.log("Overview stats:", overviewRes.data.overview);

  const badProfile = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/ambassador/profile",
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    },
    { linkedinUrl: "not-a-valid-url" }
  );
  assert(badProfile.status === 400, `Expected 400 for bad LinkedIn URL, got ${badProfile.status}`);
  console.log("✅ TEST 4 PASSED: Overview calculated from DB & invalid profile update rejected (HTTP 400).");

  // 5. Referral Validation (Invalid, Unapproved, Self, Duplicate, Valid)
  console.log("\n[TEST 5] Testing Referral Attribution & Security Rules...");
  const invalidRef = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/ambassador/referrals",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    { referralCode: "INVALID-CODE", referredName: "Test", referredEmail: "test1@example.com" }
  );
  assert(invalidRef.status === 404, `Expected 404 for invalid code, got ${invalidRef.status}`);

  const unapprovedRef = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/ambassador/referrals",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    { referralCode: "HK-CA-NEHA-2026", referredName: "Test", referredEmail: "test2@example.com" }
  );
  assert(unapprovedRef.status === 403, `Expected 403 for unapproved code, got ${unapprovedRef.status}`);

  const selfRef = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/ambassador/referrals",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    { referralCode: "HK-CA-AARAV-2026", referredName: "Aarav", referredEmail: "ambassador@hackkro.com" }
  );
  assert(selfRef.status === 400, `Expected 400 for self-referral, got ${selfRef.status}`);

  const dupRef = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/ambassador/referrals",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    {
      referralCode: "HK-CA-AARAV-2026",
      referredName: "Kabir",
      referredEmail: "kabir.malhotra@mit.edu",
      eventId: "ai-innovation-sprint-2026",
    }
  );
  assert(dupRef.status === 409, `Expected 409 for duplicate referral, got ${dupRef.status}`);

  const listRefs = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/ambassador/referrals",
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(listRefs.status === 200 && listRefs.data.referrals.length >= 2, "Expected >=2 referrals");
  assert(
    !JSON.stringify(listRefs.data.referrals).includes("kabir.malhotra@mit.edu"),
    "Raw participant email should be masked!"
  );
  console.log("✅ TEST 5 PASSED: Invalid, unapproved, self, and duplicate referrals blocked; emails masked.");

  // 6. Task Proof Submission & Validation
  console.log("\n[TEST 6] Testing Tasks & Proof Submission Validation...");
  const tasksRes = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/ambassador/tasks",
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(tasksRes.status === 200 && tasksRes.data.tasks.length >= 3, "Expected >=3 tasks");

  const openTask = tasksRes.data.tasks.find((t) => !t.isPastDeadline && t.submissionStatus === "not_submitted");
  const closedTask = tasksRes.data.tasks.find((t) => t.isPastDeadline);

  assert(openTask && closedTask, "Missing open or closed task in seed");

  // Past deadline must fail
  const pastSubmit = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: `/api/ambassador/tasks/${closedTask.id}/submit`,
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    },
    { proofType: "url", proofUrl: "https://example.com/proof" }
  );
  assert(pastSubmit.status === 400, `Expected 400 for past deadline, got ${pastSubmit.status}`);

  // Invalid URL must fail
  const badUrlSubmit = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: `/api/ambassador/tasks/${openTask.id}/submit`,
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    },
    { proofType: "url", proofUrl: "ftp://invalid" }
  );
  assert(badUrlSubmit.status === 400, `Expected 400 for invalid URL, got ${badUrlSubmit.status}`);

  // Valid proof submission must succeed
  const validSubmit = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: `/api/ambassador/tasks/${openTask.id}/submit`,
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    },
    {
      proofType: "url",
      proofUrl: "https://drive.google.com/file/d/campus-session-proof",
      notes: "Completed campus poster & info session.",
    }
  );
  assert(validSubmit.status === 200 && validSubmit.data.success, "Valid proof submission failed");
  console.log("✅ TEST 6 PASSED: Deadline & URL validation enforced; valid proof submitted.");

  // 7. Points Ledger & Leaderboard
  console.log("\n[TEST 7] Testing Points Ledger & Leaderboard...");
  const pointsRes = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/ambassador/points",
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(pointsRes.status === 200 && pointsRes.data.summary.totalPoints === 200, "Expected 200 points");

  const lbRes = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/ambassador/leaderboard?page=1&limit=10",
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(lbRes.status === 200 && lbRes.data.leaderboard.length >= 3, "Expected >=3 leaderboard entries");
  assert(
    !JSON.stringify(lbRes.data.leaderboard).includes("ambassador@hackkro.com"),
    "Sensitive email exposed on leaderboard!"
  );
  console.log("✅ TEST 7 PASSED: Points ledger accurate (200 pts); leaderboard ranked without PII leak.");

  console.log("\n==================================================");
  console.log("🎉 ALL WEEK 2 CAMPUS AMBASSADOR QA TESTS PASSED!");
  console.log("==================================================");
}

runQA().catch((err) => {
  console.error("QA error:", err);
  process.exit(1);
});
