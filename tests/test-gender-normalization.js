// Test file untuk memverifikasi logika normalisasi jenis kelamin
// Jalankan: node tests/test-gender-normalization.js

function normalizeGender(jkRaw) {
  if (jkRaw == null || jkRaw === "") return null;
  const jkStr = String(jkRaw).trim();
  const jkLower = jkStr.toLowerCase();
  if (
    jkStr === "1" ||
    jkLower === "l" ||
    jkLower === "laki" ||
    jkLower === "laki-laki" ||
    jkLower === "male" ||
    jkLower === "pria" ||
    jkLower === "cowok"
  ) {
    return "L";
  } else if (
    jkStr === "2" ||
    jkLower === "f" ||
    jkLower === "p" ||
    jkLower === "perempuan" ||
    jkLower === "female" ||
    jkLower === "wanita"
  ) {
    return "F";
  }
  return null;
}

const testCases = [
  // Valid cases - Laki-laki
  { input: "1", expected: "L", description: "Angka 1" },
  { input: "L", expected: "L", description: "Huruf L besar" },
  { input: "l", expected: "L", description: "Huruf l kecil" },
  { input: "Laki", expected: "L", description: "Kata Laki" },
  { input: "laki", expected: "L", description: "Kata laki (lowercase)" },
  { input: "Laki-laki", expected: "L", description: "Kata Laki-laki" },
  { input: "laki-laki", expected: "L", description: "Kata laki-laki (lowercase)" },
  { input: "Male", expected: "L", description: "Kata Male" },
  { input: "male", expected: "L", description: "Kata male (lowercase)" },
  { input: "Pria", expected: "L", description: "Kata Pria" },
  { input: "pria", expected: "L", description: "Kata pria (lowercase)" },
  { input: "Cowok", expected: "L", description: "Kata Cowok" },
  { input: "cowok", expected: "L", description: "Kata cowok (lowercase)" },
  { input: "  L  ", expected: "L", description: "Huruf L dengan spasi" },

  // Valid cases - Perempuan
  { input: "2", expected: "F", description: "Angka 2" },
  { input: "F", expected: "F", description: "Huruf F besar" },
  { input: "f", expected: "F", description: "Huruf f kecil" },
  { input: "P", expected: "F", description: "Huruf P besar" },
  { input: "p", expected: "F", description: "Huruf p kecil" },
  { input: "Perempuan", expected: "F", description: "Kata Perempuan" },
  { input: "perempuan", expected: "F", description: "Kata perempuan (lowercase)" },
  { input: "Female", expected: "F", description: "Kata Female" },
  { input: "female", expected: "F", description: "Kata female (lowercase)" },
  { input: "Wanita", expected: "F", description: "Kata Wanita" },
  { input: "wanita", expected: "F", description: "Kata wanita (lowercase)" },
  { input: "  F  ", expected: "F", description: "Huruf F dengan spasi" },

  // Invalid cases
  { input: "", expected: null, description: "String kosong" },
  { input: null, expected: null, description: "null" },
  { input: undefined, expected: null, description: "undefined" },
  { input: "M", expected: null, description: "Huruf M (tidak valid)" },
  { input: "male/female", expected: null, description: "Format tidak valid" },
  { input: "Pria/Wanita", expected: null, description: "Format tidak valid" },
  { input: "X", expected: null, description: "Huruf X (tidak valid)" },
  { input: "3", expected: null, description: "Angka 3 (tidak valid)" },
  { input: "Transgender", expected: null, description: "Format tidak didukung" },
];

let passed = 0;
let failed = 0;

console.log("🧪 TEST NORMALISASI JENIS KELAMIN\n");
console.log("=" + "=".repeat(80));

testCases.forEach((test, index) => {
  const result = normalizeGender(test.input);
  const isPass = result === test.expected;

  if (isPass) {
    passed++;
    console.log(`✅ Test ${index + 1}: ${test.description}`);
  } else {
    failed++;
    console.log(
      `❌ Test ${index + 1}: ${test.description}` +
      `\n   Input: ${JSON.stringify(test.input)}` +
      `\n   Expected: ${JSON.stringify(test.expected)}` +
      `\n   Got: ${JSON.stringify(result)}`
    );
  }
});

console.log("=" + "=".repeat(80));
console.log(
  `\n📊 HASIL: ${passed} passed, ${failed} failed dari ${testCases.length} tests`
);

if (failed === 0) {
  console.log("✅ SEMUA TEST PASSED!");
  process.exit(0);
} else {
  console.log("❌ ADA TEST YANG GAGAL");
  process.exit(1);
}
