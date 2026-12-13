// Limited to site usage measurement. Unknown or malformed regions require an explicit choice.
const optOutRegions = new Set(['US', 'HK', 'JP', 'AU', 'NZ']);

// Revert India to opt-in before the May 2027 DPDP commencement window.
export function defaultsOn(country: string) {
  return optOutRegions.has(country) ||
    (country === 'IN' && Date.now() < Date.UTC(2027, 4, 1));
}
