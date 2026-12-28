// Nothing here is secret. The two secrets live only in the hosting settings, see docs/SITE-SPEC.md section 9.
export const config = {
  // The one address with a server part. Sign-in starts and ends here, never on an address taken from a request.
  origin: 'https://devdigest-marketplace.vercel.app',
  repository: 'MarinaKam/dev-digest-ai-marketplace',
  ownerId: 13665069,
  // Public id of the GitHub App. While it is empty the page says that it is not set up.
  clientId: 'Iv23lioq37n1iU2f86BQ',
  counter: 'https://marie-kam.goatcounter.com',
  // Visits before this day are our own checks.
  countedFrom: '2026-12-28',
  // That day begins in Los Angeles, the time zone of the counter's account. The counter keeps countries by whole days of that zone, so every visit number starts here.
  countedStart: '2026-12-28T08:00:00Z',
  // Our own checks and releases cannot be told apart from downloads on this day.
  releaseDays: ['2026-12-23'],
  // How many copies of the repository one run of each workflow downloads.
  checkouts: { '.github/workflows/validate.yml': 2, '.github/workflows/pages.yml': 1 },
};
