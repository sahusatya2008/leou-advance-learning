/**
 * Post-deploy check for the student Simmulations pages.
 *
 * Mints one temporary student session, reads the two server-rendered pages from
 * the running app, checks the exact nav label and lab content, then revokes the
 * session. It writes no product data.
 *
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/check-simmulations-pages.ts
 */
import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, createSession, revokeSession } from "@/lib/auth";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3001";
const USERNAME = process.argv[2] ?? "rolex";

async function main() {
  const user = await prisma.user.findUnique({ where: { username: USERNAME }, select: { id: true } });
  if (!user) throw new Error(`no user named ${USERNAME}`);

  const session = await createSession({ id: user.id, role: "STUDENT" }, { userAgent: "simmulations-page-check" });
  let failures = 0;
  try {
    const headers = { Cookie: `${SESSION_COOKIE}=${session.token}` };
    const pages = [
      {
        path: "/dashboard",
        needles: ["Simmulations", "Logic Gates"],
      },
      {
        path: "/dashboard/simmulations",
        needles: ["Simmulations", "Logic Gates", "Open to all", "Learn by building"],
      },
      {
        path: "/dashboard/simmulations/logic-gates",
        needles: [
          "Simmulations",
          "Logic Gates Lab",
          "How your circuit is being run",
          "3D signal map",
          "Truth table",
          "Know your bits",
          "All gates",
          "The bit and the wire",
          "Explore logic gates on your own",
        ],
      },
      {
        path: "/dashboard/simmulations/logic-gates/workbooks",
        needles: [
          "Simmulations",
          "My Workbooks",
          "Your logic workbooks",
          "Create a new workbook",
          "Earlier workbooks",
        ],
      },
      {
        path: "/dashboard/simmulations/logic-gates/workbooks/wb-page-check",
        needles: ["Simmulations", "Opening workbook"],
      },
    ];

    for (const page of pages) {
      const res = await fetch(`${BASE}${page.path}`, { headers, redirect: "manual" });
      const html = await res.text();
      console.log(`${USERNAME}: GET ${page.path} -> ${res.status} (${html.length} bytes)`);
      if (res.status !== 200) failures++;
      for (const needle of page.needles) {
        const found = html.includes(needle);
        console.log(`  ${found ? "found  " : "absent "} ${JSON.stringify(needle)}`);
        if (!found) failures++;
      }
    }

    const anon = await fetch(`${BASE}/dashboard/simmulations`, { redirect: "manual" });
    const location = anon.headers.get("location") ?? "";
    console.log(`anonymous: GET /dashboard/simmulations -> ${anon.status} ${location}`);
    if (anon.status < 300 || anon.status > 399 || !location.includes("/login")) failures++;

    const anonWorkbooks = await fetch(`${BASE}/dashboard/simmulations/logic-gates/workbooks`, {
      redirect: "manual",
    });
    const workbooksLocation = anonWorkbooks.headers.get("location") ?? "";
    console.log(
      `anonymous: GET /dashboard/simmulations/logic-gates/workbooks -> ${anonWorkbooks.status} ${workbooksLocation}`,
    );
    if (
      anonWorkbooks.status < 300 ||
      anonWorkbooks.status > 399 ||
      !workbooksLocation.includes("/login")
    ) {
      failures++;
    }

    console.log(failures === 0 ? "\nAll Simmulations page checks passed" : `\n${failures} checks failed`);
    if (failures > 0) process.exitCode = 1;
  } finally {
    await revokeSession(session.sid);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
