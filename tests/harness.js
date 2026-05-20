// tests/harness.js
// Mini framework de testing sin dependencias. Corre en Node (ESM) y se apoya
// sólo en el núcleo puro del proyecto (sin DOM ni localStorage).

const tests = [];

export function test(name, fn) {
  tests.push({ name, fn });
}

export function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

export function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(`${msg || 'assertEqual'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export function assertThrows(fn, msg) {
  let threw = false;
  try {
    fn();
  } catch (_e) {
    threw = true;
  }
  if (!threw) throw new Error(msg || 'expected function to throw');
}

export async function runAll() {
  let pass = 0;
  let fail = 0;
  const failures = [];
  for (const t of tests) {
    try {
      await t.fn();
      pass++;
      console.log(`  ✓ ${t.name}`);
    } catch (e) {
      fail++;
      failures.push({ name: t.name, error: e });
      console.log(`  ✗ ${t.name}`);
      console.log(`      ${e.message}`);
    }
  }
  console.log(`\n${pass} passed, ${fail} failed, ${tests.length} total`);
  return { pass, fail, failures };
}
