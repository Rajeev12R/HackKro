const mongoose = require("mongoose");
const crypto = require("crypto");
require("dotenv").config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/hackkro_dev";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

async function runSeed() {
  console.log("Connecting to MongoDB:", MONGODB_URI);
  await mongoose.connect(MONGODB_URI);
  console.log("Connected successfully!");

  const db = mongoose.connection.db;
  const ambassadorsColl = db.collection("ambassadors");
  const tasksColl = db.collection("ambassadortasks");
  const taskSubsColl = db.collection("ambassadortasksubmissions");
  const referralsColl = db.collection("referrals");
  const ledgerColl = db.collection("pointsledgers");

  // Clear previous test ambassador data for clean idempotent seed
  await ambassadorsColl.deleteMany({
    email: {
      $in: [
        "ambassador@hackkro.com",
        "priya.ca@vit.ac.in",
        "rohan.ca@dtu.ac.in",
        "pending.ca@campus.edu",
      ],
    },
  });

  // 1. Seed Ambassadors
  const now = new Date();
  const approvedMain = {
    name: "Aarav Sharma",
    email: "ambassador@hackkro.com",
    passwordHash: hashPassword("ambassador123"),
    role: "ambassador",
    college: "Meerut Institute of Technology",
    branch: "B.Tech CSE",
    graduationYear: "2027",
    phone: "+91 98765 43210",
    city: "Meerut",
    linkedinUrl: "https://linkedin.com/in/aarav-sharma-hackkro",
    bio: "Lead Campus Ambassador driving hackathons and coding sprints at MIT.",
    referralCode: "HK-CA-AARAV-2026",
    applicationStatus: "approved",
    approvedAt: now,
    approvedBy: "Admin",
    createdAt: now,
    updatedAt: now,
  };

  const approvedPeer = {
    name: "Priya Nair",
    email: "priya.ca@vit.ac.in",
    passwordHash: hashPassword("ambassador123"),
    role: "ambassador",
    college: "Vellore Institute of Technology",
    branch: "B.Tech AI & Data Science",
    graduationYear: "2026",
    city: "Vellore",
    referralCode: "HK-CA-PRIYA-2026",
    applicationStatus: "approved",
    approvedAt: now,
    approvedBy: "Admin",
    createdAt: now,
    updatedAt: now,
  };

  const approvedZero = {
    name: "Rohan Verma",
    email: "rohan.ca@dtu.ac.in",
    passwordHash: hashPassword("ambassador123"),
    role: "ambassador",
    college: "Delhi Technological University",
    branch: "Software Engineering",
    graduationYear: "2027",
    city: "New Delhi",
    referralCode: "HK-CA-ROHAN-2026",
    applicationStatus: "approved",
    approvedAt: now,
    approvedBy: "Admin",
    createdAt: now,
    updatedAt: now,
  };

  const pendingUser = {
    name: "Neha Kapoor",
    email: "pending.ca@campus.edu",
    passwordHash: hashPassword("campus123"),
    role: "ambassador",
    college: "SRM Institute of Science & Technology",
    branch: "BCA",
    graduationYear: "2027",
    city: "Chennai",
    referralCode: "HK-CA-NEHA-2026",
    applicationStatus: "pending",
    createdAt: now,
    updatedAt: now,
  };

  const insMain = await ambassadorsColl.insertOne(approvedMain);
  const insPeer = await ambassadorsColl.insertOne(approvedPeer);
  await ambassadorsColl.insertOne(approvedZero);
  await ambassadorsColl.insertOne(pendingUser);

  const mainId = insMain.insertedId;
  const peerId = insPeer.insertedId;

  // Clean old referrals, tasks, submissions, ledger for seeded ambassadors
  await referralsColl.deleteMany({ ambassadorId: { $in: [mainId, peerId] } });
  await ledgerColl.deleteMany({ ambassadorId: { $in: [mainId, peerId] } });
  await tasksColl.deleteMany({ title: { $regex: /^\[CA Task\]/ } });

  // 2. Seed Tasks
  const future7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const future14Days = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const past2Days = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

  const task1 = {
    title: "[CA Task] Share AI Innovation Sprint 2026 on LinkedIn",
    description: "Publish a LinkedIn post announcing AI Innovation Sprint 2026 with your referral link and tag @HackKro.",
    instructions: "Include at least 3 relevant hashtags (#HackKro #AIHackathon #StudentDevelopers) and submit the public post URL.",
    category: "social",
    points: 100,
    deadline: future7Days,
    allowedProofFormats: ["url", "file"],
    maxFileSizeMB: 5,
    targetScope: "all",
    assignedTo: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const task2 = {
    title: "[CA Task] Host Campus Info Session / Poster Drive",
    description: "Organize a 20-minute orientation or share posters in your college WhatsApp/Discord developer groups.",
    instructions: "Upload a screenshot or photo of the session / group announcement (PNG/JPG/PDF) or a Google Drive link.",
    category: "campus_event",
    points: 150,
    deadline: future14Days,
    allowedProofFormats: ["url", "file"],
    maxFileSizeMB: 5,
    targetScope: "all",
    assignedTo: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const task3 = {
    title: "[CA Task] Closed Orientation Onboarding Check-in",
    description: "Initial Week-1 ambassador orientation check-in form.",
    instructions: "Submit your onboarding confirmation link before deadline.",
    category: "community",
    points: 50,
    deadline: past2Days,
    allowedProofFormats: ["url"],
    maxFileSizeMB: 5,
    targetScope: "all",
    assignedTo: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const insT1 = await tasksColl.insertOne(task1);
  await tasksColl.insertOne(task2);
  await tasksColl.insertOne(task3);

  // Clean old submissions for these tasks
  await taskSubsColl.deleteMany({ ambassadorId: { $in: [mainId, peerId] } });

  // Approved submission for Task 1 by main ambassador
  const sub1 = await taskSubsColl.insertOne({
    taskId: insT1.insertedId,
    ambassadorId: mainId,
    proofType: "url",
    proofUrl: "https://www.linkedin.com/posts/aarav-sharma-hackkro-ai-sprint-2026",
    notes: "Shared with 400+ connections and college coding club.",
    status: "approved",
    reviewerNotes: "Great engagement and clear referral link!",
    reviewedBy: "HackKro Team",
    reviewedAt: now,
    pointsAwarded: 100,
    submittedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    resubmissionCount: 0,
    createdAt: now,
    updatedAt: now,
  });

  // 3. Seed Verified Referrals
  const ref1 = {
    ambassadorId: mainId,
    referralCode: "HK-CA-AARAV-2026",
    referredName: "Kabir Malhotra",
    referredEmail: "kabir.malhotra@mit.edu",
    eventId: "ai-innovation-sprint-2026",
    eventTitle: "AI INNOVATION SPRINT 2026",
    status: "verified",
    pointsAwarded: 50,
    attributedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    createdAt: now,
    updatedAt: now,
  };

  const ref2 = {
    ambassadorId: mainId,
    referralCode: "HK-CA-AARAV-2026",
    referredName: "Simran Kaur",
    referredEmail: "simran.kaur@mit.edu",
    eventId: "ai-innovation-sprint-2026",
    eventTitle: "AI INNOVATION SPRINT 2026",
    status: "verified",
    pointsAwarded: 50,
    attributedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    createdAt: now,
    updatedAt: now,
  };

  const refPeer = {
    ambassadorId: peerId,
    referralCode: "HK-CA-PRIYA-2026",
    referredName: "Vikram Joshi",
    referredEmail: "vikram.joshi@vit.ac.in",
    eventId: "ai-innovation-sprint-2026",
    eventTitle: "AI INNOVATION SPRINT 2026",
    status: "verified",
    pointsAwarded: 50,
    attributedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    createdAt: now,
    updatedAt: now,
  };

  await referralsColl.deleteMany({
    referredEmail: { $in: [ref1.referredEmail, ref2.referredEmail, refPeer.referredEmail] },
  });

  const insRef1 = await referralsColl.insertOne(ref1);
  const insRef2 = await referralsColl.insertOne(ref2);
  const insRefPeer = await referralsColl.insertOne(refPeer);

  // 4. Seed Points Ledger
  await ledgerColl.insertMany([
    {
      ambassadorId: mainId,
      sourceType: "referral",
      sourceId: insRef1.insertedId.toString(),
      description: "Verified referral for AI INNOVATION SPRINT 2026 (ka***@mit.edu)",
      points: 50,
      awardedBy: "system",
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updatedAt: now,
    },
    {
      ambassadorId: mainId,
      sourceType: "referral",
      sourceId: insRef2.insertedId.toString(),
      description: "Verified referral for AI INNOVATION SPRINT 2026 (si***@mit.edu)",
      points: 50,
      awardedBy: "system",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      updatedAt: now,
    },
    {
      ambassadorId: mainId,
      sourceType: "task",
      sourceId: sub1.insertedId.toString(),
      description: "Approved task: Share AI Innovation Sprint 2026 on LinkedIn",
      points: 100,
      awardedBy: "HackKro Team",
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      updatedAt: now,
    },
    {
      ambassadorId: peerId,
      sourceType: "referral",
      sourceId: insRefPeer.insertedId.toString(),
      description: "Verified referral for AI INNOVATION SPRINT 2026 (vi***@vit.ac.in)",
      points: 50,
      awardedBy: "system",
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      updatedAt: now,
    },
  ]);

  console.log("✅ Campus Ambassador Seed Complete!");
  console.log("=================================================");
  console.log("Approved Ambassador: ambassador@hackkro.com / ambassador123 (Code: HK-CA-AARAV-2026)");
  console.log("Peer Ambassador:     priya.ca@vit.ac.in / ambassador123 (Code: HK-CA-PRIYA-2026)");
  console.log("Zero-Pts Ambassador: rohan.ca@dtu.ac.in / ambassador123 (Code: HK-CA-ROHAN-2026)");
  console.log("Pending Ambassador:  pending.ca@campus.edu / campus123 (Code: HK-CA-NEHA-2026)");
  console.log("=================================================");

  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
