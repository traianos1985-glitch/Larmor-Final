// Run: node --experimental-strip-types scripts/verify-precision.mts (Node >= 22.6)
// Checks Larmor precision, generator limits, band error, and decimal display.
import {
  MATERIALS,
  BANDS,
  larmorHz,
  findNearestHarmonic,
  findOptimalCombo,
  generatorError,
  generatorCanSet,
  fmtHzOnly,
} from "../lib/physics.ts"

let fail = 0
const check = (ok: boolean, message: string) => {
  if (!ok) {
    fail++
    console.log("FAIL:", message)
  }
}
const odd = (n: number) => n % 2 === 1

for (const material of MATERIALS) {
  for (const field of [25.3, 47, 48.1234567891, 65.9]) {
    const f0 = larmorHz(material.gamma, field)
    check(f0 === material.gamma * field, `larmorHz ${material.id} B=${field}`)

    for (const band of BANDS) {
      if (band.target == null) continue
      for (const allowed of [() => true, odd]) {
        const result = findNearestHarmonic(f0, band.target, band.criterion, allowed)
        check(allowed(result.n), `harmonic not allowed ${material.id} ${band.label}`)
        check(result.f <= 8e9, `above 8 GHz ${material.id} ${band.label}`)
        check(generatorError(result.f, band.criterion) <= 0.5, `generator error > 0.5 Hz ${material.id} ${band.label}`)
      }
    }

    for (const [soil, thickness] of [[0.01, 5], [0.001, 20], [0.1, 2]] as const) {
      const result = findOptimalCombo(f0, soil, material, thickness, 10)
      check(!!result && generatorCanSet(result.f) && result.f <= 8e9, `optimal not settable ${material.id} soil=${soil} t=${thickness}`)
    }
  }
}

check(fmtHzOnly(0.7378670245778789 * 47) === "34,679750155160306 Hz", "full-precision display")
check(generatorCanSet(999999999.6) && !generatorCanSet(1000000004.9) && !generatorCanSet(8.0000001e9), "generatorCanSet edge cases")
console.log(fail === 0 ? "ALL CHECKS PASSED" : `${fail} CHECK(S) FAILED`)
process.exit(fail === 0 ? 0 : 1)
